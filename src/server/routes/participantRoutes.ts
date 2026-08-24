import { Router } from 'express';
import { getDb } from '../db/database';
import { z } from 'zod';
import { randomUUID } from 'crypto';

const router = Router();

const registrationSchema = z.object({
  full_name: z.string().trim().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  phone: z.string().trim().refine((val) => {
    const digits = val.replace(/\D/g, '');
    return digits.length >= 8;
  }, { message: 'Telefone inválido' }),
  email: z.string().trim().email('E-mail inválido'),
  city: z.string().trim().min(2, 'Cidade inválida'),
});

function generateTicketCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'EVT-';
  for (let i = 0; i < 7; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

router.post('/', async (req, res) => {
  try {
    const parseResult = registrationSchema.safeParse(req.body);
    if (!parseResult.success) {
      const issue = parseResult.error.issues[0];
      return res.status(400).json({ error: issue?.message || 'Dados de inscrição inválidos.' });
    }

    const data = parseResult.data;
    const db = await getDb();

    // Total de vagas pagas limitadas a 200
    const paidCountResult = await db.get("SELECT COUNT(*) as count FROM participants WHERE payment_status = 'PAID'");
    if (paidCountResult && paidCountResult.count >= 200) {
      return res.status(400).json({ error: 'Inscrições esgotadas' });
    }

    const id = randomUUID();

    // Cria o participante no banco local com status PENDING e sem número de ingresso definitivo até que o pagamento seja confirmado
    await db.run(
      `INSERT INTO participants (id, full_name, phone, email, city, ticket_number, ticket_code, payment_status, ticket_status)
       VALUES (?, ?, ?, ?, ?, NULL, NULL, 'PENDING', 'PENDING_PAYMENT')`,
      [id, data.full_name, data.phone, data.email, data.city]
    );

    res.status(201).json({ id, message: 'Inscrição iniciada com sucesso. Prossiga para o pagamento.' });
  } catch (error: any) {
    console.error('Erro na criação de participante:', error);
    res.status(500).json({ error: error?.message || 'Erro ao realizar inscrição' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const db = await getDb();
    const participant = await db.get(
      'SELECT id, full_name, email, phone, city, ticket_number, ticket_code, payment_status, ticket_status, created_at FROM participants WHERE id = ?',
      req.params.id
    );
    
    if (!participant) {
      return res.status(404).json({ error: 'Participante não encontrado' });
    }
    
    res.json(participant);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar participante' });
  }
});

router.get('/ticket/:code', async (req, res) => {
  try {
    const db = await getDb();
    const participant = await db.get(
      'SELECT id, full_name, email, phone, city, ticket_number, ticket_code, payment_status, ticket_status, created_at FROM participants WHERE ticket_code = ?',
      req.params.code
    );
    
    if (!participant) {
      return res.status(404).json({ error: 'Ingresso não encontrado' });
    }
    
    res.json(participant);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar ingresso' });
  }
});

export default router;
