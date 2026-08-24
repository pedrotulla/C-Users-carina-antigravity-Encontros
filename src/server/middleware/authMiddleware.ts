import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getSupabase } from '../db/supabase';

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key_change_in_prod';

export const authenticateAdmin = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'Token não fornecido' });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Formato de token inválido' });
  }

  // 1. Tenta validar via JWT local
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    (req as any).admin = decoded;
    return next();
  } catch (jwtErr) {
    // Se falhar, pode ser um token emitido diretamente pelo Supabase Auth
  }

  // 2. Tenta validar via Supabase Auth
  try {
    const supabase = getSupabase();
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (user && !error) {
      (req as any).admin = {
        id: user.id,
        email: user.email,
        name: user.user_metadata?.name || user.user_metadata?.full_name || user.email?.split('@')[0],
        role: user.user_metadata?.role || 'ADVISOR'
      };
      return next();
    }
  } catch (sbErr) {
    // Falhou em ambos
  }

  return res.status(401).json({ error: 'Token inválido ou expirado' });
};

