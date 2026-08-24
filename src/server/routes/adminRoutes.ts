import { Router } from 'express';
import { getDb } from '../db/database';
import { authenticateAdmin } from '../middleware/authMiddleware';
import { randomUUID } from 'crypto';
import { getSupabase, SUPABASE_SCHEMA_SQL, SUPABASE_CONFIG } from '../db/supabase';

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

router.post('/checkin/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const db = await getDb();
    
    const participant = await db.get("SELECT * FROM participants WHERE ticket_code = ?", code);
    if (!participant) {
      return res.status(404).json({ error: 'Ingresso não encontrado.' });
    }
    if (participant.payment_status !== 'PAID') {
      return res.status(400).json({ error: 'Pagamento pendente. Não é possível realizar check-in.' });
    }
    if (participant.checkin_status === 'CHECKED_IN') {
      return res.status(400).json({ error: 'Check-in já realizado anteriormente!', checkin_at: participant.checkin_at });
    }

    await db.run(
      "UPDATE participants SET checkin_status = 'CHECKED_IN', checkin_at = CURRENT_TIMESTAMP WHERE ticket_code = ?",
      code
    );
    
    const logId = randomUUID();
    await db.run("INSERT INTO audit_logs (id, admin_id, action, participant_id, ticket_code) VALUES (?, ?, ?, ?, ?)",
      [logId, (req as any).admin.id, 'CHECKIN', participant.id, code]
    );

    res.json({ success: true, participant: { ...participant, checkin_status: 'CHECKED_IN' } });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
