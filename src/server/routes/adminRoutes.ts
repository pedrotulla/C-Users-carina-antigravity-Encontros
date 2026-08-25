import { Router } from 'express';
import { getDb } from '../db/database';
import { authenticateAdmin } from '../middleware/authMiddleware';
import { randomUUID } from 'crypto';
import { getSupabase, SUPABASE_SCHEMA_SQL, SUPABASE_CONFIG } from '../db/supabase';
import { PaymentService } from '../services/PaymentService';

const router = Router();
router.use(authenticateAdmin);

router.get('/supabase-status', async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase.from('participants').select('id').limit(1);
    
    res.json({
      configured: true,
      url: SUPABASE_CONFIG.url,
      tableParticipantsExists: !error,
      error: error ? error.message : null
    });
  } catch (err: any) {
    res.json({
      configured: true,
      url: SUPABASE_CONFIG.url,
      tableParticipantsExists: false,
      error: err.message
    });
  }
});

router.get('/supabase-schema', (req, res) => {
  res.json({
    sql: SUPABASE_SCHEMA_SQL,
    url: SUPABASE_CONFIG.url
  });
});

router.get('/stats', async (req, res) => {
  try {
    const db = await getDb();
    const total = await db.get("SELECT COUNT(*) as c FROM participants");
    const paid = await db.get("SELECT COUNT(*) as c FROM participants WHERE payment_status = 'PAID'");
    const checkedIn = await db.get("SELECT COUNT(*) as c FROM participants WHERE checkin_status = 'CHECKED_IN'");
    
    res.json({
      total: total.c,
      paid: paid.c,
      checkedIn: checkedIn.c
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/participants', async (req, res) => {
  try {
    const db = await getDb();
    const participants = await db.all("SELECT id, full_name, email, phone, ticket_number, ticket_code, payment_status, checkin_status, checkin_at, created_at FROM participants ORDER BY created_at DESC");
    res.json(participants);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

async function processCheckin(rawCode: string, adminId: string) {
  let cleanCode = (rawCode || '').trim();
  
  // Extrai código caso venha em formato de URL
  if (cleanCode.includes('?code=')) {
    cleanCode = cleanCode.split('?code=')[1].split('&')[0];
  } else if (cleanCode.includes('/ingresso/')) {
    cleanCode = cleanCode.split('/ingresso/')[1].split('?')[0];
  } else if (cleanCode.includes('/checkin/')) {
    cleanCode = cleanCode.split('/checkin/')[1].split('?')[0];
  }
  cleanCode = decodeURIComponent(cleanCode).trim();

  const db = await getDb();
  
  // Busca flexível: por ticket_code (case insensitive), por ticket_number, ou por id
  let participant = await db.get(
    "SELECT * FROM participants WHERE UPPER(ticket_code) = UPPER(?) OR ticket_number = ? OR LPAD(ticket_number, 4, '0') = LPAD(?, 4, '0') OR id = ?",
    cleanCode, cleanCode, cleanCode, cleanCode
  );

  if (!participant) {
    // Tenta busca parcial caso o código contenha prefixo
    participant = await db.get(
      "SELECT * FROM participants WHERE UPPER(ticket_code) LIKE UPPER(?)",
      `%${cleanCode}%`
    );
  }

  if (!participant) {
    return { status: 404, data: { error: `Ingresso "${cleanCode}" não encontrado no sistema.` } };
  }

  if (participant.payment_status !== 'PAID') {
    return { 
      status: 400, 
      data: { 
        error: `Pagamento pendente para ${participant.full_name}. A entrada só pode ser liberada após confirmação do pagamento.`,
        participant
      } 
    };
  }

  if (participant.checkin_status === 'CHECKED_IN') {
    return {
      status: 400,
      data: {
        error: `Check-in já realizado anteriormente para ${participant.full_name}!`,
        checkin_at: participant.checkin_at,
        participant
      }
    };
  }

  await db.run(
    "UPDATE participants SET checkin_status = 'CHECKED_IN', checkin_at = CURRENT_TIMESTAMP WHERE id = ?",
    participant.id
  );

  const updatedParticipant = await db.get("SELECT * FROM participants WHERE id = ?", participant.id);

  // Sincroniza com Supabase se disponível
  try {
    const supabase = getSupabase();
    await supabase.from('participants').update({
      checkin_status: 'CHECKED_IN',
      updated_at: new Date().toISOString()
    }).eq('id', participant.id);
  } catch (e) {
    // Falha silenciosa
  }

  const logId = randomUUID();
  await db.run(
    "INSERT INTO audit_logs (id, admin_id, action, participant_id, ticket_code) VALUES (?, ?, ?, ?, ?)",
    [logId, adminId || 'admin', 'CHECKIN', participant.id, updatedParticipant.ticket_code || cleanCode]
  );

  return { 
    status: 200, 
    data: { 
      success: true, 
      message: 'Check-in confirmado com sucesso!', 
      participant: updatedParticipant 
    } 
  };
}

router.post('/checkin', async (req, res) => {
  try {
    const code = req.body?.code || req.body?.ticket_code || req.query?.code;
    if (!code) {
      return res.status(400).json({ error: 'Código do ingresso não informado.' });
    }
    const adminId = (req as any).admin?.id || 'admin';
    const result = await processCheckin(String(code), adminId);
    return res.status(result.status).json(result.data);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Erro ao processar check-in' });
  }
});

router.post('/checkin/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const adminId = (req as any).admin?.id || 'admin';
    const result = await processCheckin(code, adminId);
    return res.status(result.status).json(result.data);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Erro ao processar check-in' });
  }
});

// Cadastrar participante pelo admin
router.post('/participants', async (req, res) => {
  try {
    const { full_name, email, phone, city, payment_status } = req.body;
    if (!full_name || !email) {
      return res.status(400).json({ error: 'Nome e e-mail são obrigatórios.' });
    }

    const db = await getDb();
    const id = randomUUID();
    const isPaid = payment_status === 'PAID';

    if (isPaid) {
      // Inserir com status PAID e depois chamar confirmPayment ou gerar dados
      await db.run(
        `INSERT INTO participants (id, full_name, phone, email, city, payment_status, ticket_status)
         VALUES (?, ?, ?, ?, ?, 'PENDING', 'PENDING_PAYMENT')`,
        [id, full_name, phone || '', email, city || '']
      );
      await PaymentService.confirmPayment(id, 'ADMIN_MANUAL_REGISTRATION');
    } else {
      await db.run(
        `INSERT INTO participants (id, full_name, phone, email, city, payment_status, ticket_status)
         VALUES (?, ?, ?, ?, ?, 'PENDING', 'PENDING_PAYMENT')`,
        [id, full_name, phone || '', email, city || '']
      );
    }

    const newParticipant = await db.get("SELECT * FROM participants WHERE id = ?", id);
    res.status(201).json(newParticipant);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Erro ao cadastrar participante' });
  }
});

// Excluir / Limpar participante
router.delete('/participants/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDb();
    const participant = await db.get("SELECT * FROM participants WHERE id = ?", id);
    if (!participant) {
      return res.status(404).json({ error: 'Participante não encontrado.' });
    }

    // Excluir do banco local
    await db.run("DELETE FROM participants WHERE id = ?", id);

    // Tentar excluir do Supabase se existir
    try {
      const supabase = getSupabase();
      await supabase.from('participants').delete().eq('id', id);
    } catch (e) {
      console.warn('Supabase delete warning:', e);
    }

    res.json({ success: true, message: 'Participante removido com sucesso.' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Erro ao excluir participante' });
  }
});

export default router;
