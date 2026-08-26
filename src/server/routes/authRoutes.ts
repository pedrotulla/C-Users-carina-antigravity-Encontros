import { Router } from 'express';
import { AuthService } from '../services/AuthService';
import { authenticateAdmin } from '../middleware/authMiddleware';
import { z } from 'zod';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

const registerSchema = z.object({
  name: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres'),
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres'),
  role: z.enum(['ADVISOR', 'STAFF', 'SUPER_ADMIN']).optional().default('ADVISOR')
});

router.post('/login', async (req, res) => {
  try {
    const parseResult = loginSchema.safeParse(req.body);
    if (!parseResult.success) {
      const issue = parseResult.error.issues[0];
      return res.status(400).json({ error: issue?.message || 'E-mail ou senha inválidos' });
    }
    const { email, password } = parseResult.data;
    const result = await AuthService.login(email, password);
    res.json(result);
  } catch (error: any) {
    res.status(401).json({ error: error.message || 'Erro de autenticação' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const parseResult = registerSchema.safeParse(req.body);
    if (!parseResult.success) {
      const issue = parseResult.error.issues[0];
      return res.status(400).json({ error: issue?.message || 'Dados inválidos para cadastro' });
    }
    const { name, email, password, role } = parseResult.data;
    const result = await AuthService.register(name, email, password, role);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Falha ao criar conta no Supabase Auth' });
  }
});

router.get('/me', authenticateAdmin, (req, res) => {
  res.json({
    admin: (req as any).admin
  });
});

// Seed initial admin se nenhum existir
router.post('/seed', async (req, res) => {
  try {
    const { getDb } = await import('../db/database');
    const db = await getDb();
    const count = await db.get('SELECT COUNT(*) as c FROM admins');
    if (count.c === 0) {
      await AuthService.createAdmin('Admin Principal', 'admin@evento.com', 'admin123', 'SUPER_ADMIN');
      res.json({ message: 'Admin padrão criado: admin@evento.com / admin123' });
    } else {
      res.json({ message: 'Admins já existem.' });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message, stack: error.stack });
    console.error(error);
  }
});

export default router;
