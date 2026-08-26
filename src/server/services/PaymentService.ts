import { getDb } from '../db/database';
import { getSupabase } from '../db/supabase';
import { PicPayService } from './picpay.service';
import crypto from 'crypto';

function generateTicketCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'EVT-';
  for (let i = 0; i < 7; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export class PaymentService {
  /**
   * Cria a cobrança PIX / Link de Pagamento para o participante.
   */
  static async createPixPayment(
    participantId: string,
    amount: number,
    email: string,
    fullName: string,
    rawPhone?: string
  ) {
    const paymentData = await PicPayService.createPaymentLink({
      participantId,
      amount,
      fullName,
      email,
      phone: rawPhone
    });

    const db = await getDb();
    await db.run(
      'UPDATE participants SET payment_id = ? WHERE id = ?',
      [paymentData.paymentId || participantId, participantId]
    );

    return paymentData;
  }

  /**
   * Confirma o pagamento, gera número de ingresso oficial e sincroniza com o Supabase.
   */
  static async confirmPayment(participantId: string, actionName: string = 'PAYMENT_CONFIRMED', metadata: any = {}) {
    const db = await getDb();
    const participant = await db.get('SELECT * FROM participants WHERE id = ?', participantId);

    if (!participant) {
      console.warn(`Participante ${participantId} não encontrado para confirmação de pagamento.`);
      return;
    }

    let ticketNumber = participant.ticket_number;
    let ticketCode = participant.ticket_code;

    // Se ainda não tem número de ingresso atribuído (só ganha número se pagar)
    if (!ticketNumber || !ticketCode) {
      const countResult = await db.get(
        "SELECT COUNT(*) as count FROM participants WHERE payment_status = 'PAID' AND ticket_number IS NOT NULL"
      );
      const paidCount = countResult?.count ? Number(countResult.count) : 0;
      ticketNumber = (paidCount + 1).toString().padStart(4, '0');

      ticketCode = generateTicketCode();
      while (await db.get('SELECT id FROM participants WHERE ticket_code = ?', ticketCode)) {
        ticketCode = generateTicketCode();
      }

      await db.run(
        `UPDATE participants 
         SET payment_status = 'PAID', ticket_status = 'ACTIVE', ticket_number = ?, ticket_code = ?, updated_at = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [ticketNumber, ticketCode, participantId]
      );
    } else {
      await db.run(
        `UPDATE participants 
         SET payment_status = 'PAID', ticket_status = 'ACTIVE', updated_at = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [participantId]
      );
    }

    // Adiciona / sincroniza no Supabase APENAS agora que o pagamento foi efetuado
    try {
      const supabase = getSupabase();
      await supabase.from('participants').upsert({
        id: participant.id,
        full_name: participant.full_name,
        phone: participant.phone,
        email: participant.email,
        city: participant.city,
        ticket_number: ticketNumber,
        ticket_code: ticketCode,
        payment_status: 'PAID',
        ticket_status: 'ACTIVE',
        checkin_status: participant.checkin_status || 'NOT_CHECKED_IN',
        payment_id: participant.payment_id || null,
        created_at: participant.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      console.log(`Participante ${participant.full_name} (${ticketCode}) adicionado ao Supabase com sucesso.`);
    } catch (sbErr: any) {
      console.warn('Aviso: Não foi possível salvar no Supabase:', sbErr?.message || sbErr);
    }

    // Registra log de auditoria
    const logId = crypto.randomUUID();
    await db.run(
      'INSERT INTO audit_logs (id, action, participant_id, metadata) VALUES (?, ?, ?, ?)',
      [logId, actionName, participantId, JSON.stringify(metadata)]
    );
  }

  /**
   * Processa o Webhook oficial do PicPay quando a notificação de pagamento é recebida.
   */
  static async processWebhook(payload: any, authHeader?: string) {
    const webhookSecret = process.env.PICPAY_WEBHOOK_SECRET;
    if (webhookSecret && authHeader && authHeader !== `Bearer ${webhookSecret}` && authHeader !== webhookSecret) {
      console.warn('Webhook PicPay recebido com cabeçalho de autenticação inválido.');
      throw new Error('Autenticação de webhook inválida');
    }

    const db = await getDb();
    const paymentLinkId = 
      payload?.payment_link_id || 
      payload?.charge_id || 
      payload?.id || 
      payload?.referenceId || 
      payload?.reference_id ||
      payload?.order_number;

    const eventStatus = (
      payload?.status || 
      payload?.event || 
      payload?.transaction?.status || 
      ''
    ).toUpperCase();

    if (!paymentLinkId && !payload?.order_number) {
      console.warn('Webhook PicPay recebido sem identificador:', payload);
      return;
    }

    const participant = await db.get(
      'SELECT id, payment_status FROM participants WHERE payment_id = ? OR id = ?',
      [paymentLinkId, paymentLinkId]
    );

    if (participant) {
      const isPaid = 
        eventStatus === 'PAID' || 
        eventStatus === 'PAYED' || 
        eventStatus === 'COMPLETED' || 
        eventStatus === 'AUTHORIZED' ||
        eventStatus.includes('PAID') ||
        eventStatus.includes('PAYED');

      if (isPaid || !eventStatus) {
        let finalStatus = isPaid ? 'PAID' : await PicPayService.getPaymentStatus(paymentLinkId);

        if (finalStatus === 'PAID') {
          await this.confirmPayment(participant.id, 'PICPAY_WEBHOOK_PAYMENT_CONFIRMED', payload);
        }
      }
    }
  }

  /**
   * Sincroniza o status do pagamento diretamente com a API do PicPay.
   */
  static async syncPaymentStatus(participantId: string): Promise<string> {
    const db = await getDb();
    const participant = await db.get(
      'SELECT id, payment_id, payment_status FROM participants WHERE id = ?',
      participantId
    );

    if (!participant || participant.payment_status === 'PAID') {
      return participant?.payment_status || 'PENDING';
    }

    const paymentId = participant.payment_id || participantId;
    const status = await PicPayService.getPaymentStatus(paymentId);

    if (status === 'PAID') {
      await this.confirmPayment(participantId, 'PICPAY_SYNC_PAYMENT_CONFIRMED', { method: 'sync', paymentId });
      return 'PAID';
    }

    return participant.payment_status;
  }

  /**
   * Confirmação manual de teste / desenvolvimento.
   */
  static async demoConfirmPayment(participantId: string) {
    await this.confirmPayment(participantId, 'DEMO_PAYMENT_CONFIRMED', { method: 'demo' });
  }
}

