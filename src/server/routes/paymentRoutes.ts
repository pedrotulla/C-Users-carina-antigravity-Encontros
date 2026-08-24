import { Router } from 'express';
import { PaymentService } from '../services/PaymentService';
import { getDb } from '../db/database';

const router = Router();

// Gera o PIX para o participante
router.post('/:id/pix', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDb();
    const participant = await db.get('SELECT * FROM participants WHERE id = ?', id);
    
    if (!participant) {
      return res.status(404).json({ error: 'Participante não encontrado' });
    }
    if (participant.payment_status === 'PAID') {
      return res.status(400).json({ error: 'Pagamento já realizado' });
    }

    // Valor fixo de R$ 45.00 conforme landing page
    const pixData = await PaymentService.createPixPayment(
      id,
      45.00,
      participant.email,
      participant.full_name,
      participant.phone
    );
    res.json(pixData);
  } catch (error: any) {
    console.error('Erro ao gerar pagamento PIX:', error?.message || error);
    let errMsg = error?.message || 'Erro ao gerar o pagamento.';
    if (typeof errMsg === 'string' && (errMsg.includes('<') || errMsg.includes('Cloudflare') || errMsg.includes('cf-') || errMsg.includes('<!DOCTYPE'))) {
      errMsg = 'Não foi possível conectar aos servidores do PicPay no momento. Verifique se PICPAY_CLIENT_ID e PICPAY_CLIENT_SECRET estão corretos.';
    }
    res.status(500).json({ error: errMsg });
  }
});

// Consulta status
router.get('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDb();
    const participant = await db.get('SELECT payment_status FROM participants WHERE id = ?', id);
    
    if (!participant) {
      return res.status(404).json({ error: 'Participante não encontrado' });
    }

    // Sincroniza com PicPay se ainda estiver pendente
    let currentStatus = participant.payment_status;
    if (currentStatus === 'PENDING') {
      currentStatus = await PaymentService.syncPaymentStatus(id);
    }

    res.json({ status: currentStatus });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Webhook (PicPay -> Backend)
router.post('/webhook', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'] as string | undefined;
    await PaymentService.processWebhook(req.body, authHeader);
    res.status(200).json({ status: 'OK' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DEMO CONFIRM
router.post('/demo-confirm/:id', async (req, res) => {
  // if (process.env.NODE_ENV === 'production') {
  //   return res.status(403).json({ error: 'Operação não permitida em produção' });
  // }
  try {
    await PaymentService.demoConfirmPayment(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
