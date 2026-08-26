import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDb } from '../db/database';
import { randomUUID } from 'crypto';
import { getSupabase } from '../db/supabase';

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key_change_in_prod';

export class AuthService {
  /**
   * Realiza login autenticando tanto pelo Supabase Auth quanto pela base local de admins/advisors.
   */
  static async login(email: string, password: string) {
    const supabase = getSupabase();

    // 1. Tenta autenticar via Supabase Auth
    try {
      const { data: sbData, error: sbError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

      if (!sbError && sbData?.user && sbData?.session) {
        const user = sbData.user;
        const metadata = user.user_metadata || {};
        const role = metadata.role || 'ADVISOR';
        const name = metadata.name || metadata.full_name || email.split('@')[0];

        // Sincroniza/atualiza no banco de dados local
        const db = await getDb();
        const existing = await db.get('SELECT id FROM admins WHERE email = ?', email);
        if (!existing) {
          const dummyHash = await bcrypt.hash(password, 10);
          await db.run(
            'INSERT INTO admins (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
            [user.id, name, email, dummyHash, role]
          );
        }

        return {
          token: sbData.session.access_token,
          supabaseAuth: true,
          admin: {
            id: user.id,
            name,
            email: user.email || email,
            role
          }
        };
      }
    } catch (e) {
      console.warn('Tentativa de login no Supabase Auth falhou, tentando banco local:', e);
    }

    // 2. Fallback: Autenticação pela tabela local de admins
    const db = await getDb();
    const admin = await db.get('SELECT * FROM admins WHERE email = ?', email);
    
    if (!admin) {
      throw new Error('Credenciais inválidas. Verifique o e-mail e a senha.');
    }

    const isValid = await bcrypt.compare(password, admin.password_hash);
    if (!isValid) {
      throw new Error('Credenciais inválidas. Verifique o e-mail e a senha.');
    }

    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: admin.role, name: admin.name },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return {
      token,
      supabaseAuth: false,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    };
  }

  /**
   * Cria um novo usuário/assessor (Advisor) no Supabase Auth e no banco local
   */
  static async register(name: string, email: string, password: string, role: string = 'ADVISOR') {
    const supabase = getSupabase();
    let supabaseUserId: string | null = null;

    // 1. Cria usuário no Supabase Auth
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            name: name.trim(),
            role: role || 'ADVISOR'
          }
        }
      });

      if (error) {
        console.warn('Aviso no Supabase Auth signUp:', error.message);
      } else if (data?.user) {
        supabaseUserId = data.user.id;
      }
    } catch (err: any) {
      console.warn('Erro ao chamar Supabase signUp:', err.message);
    }

    // 2. Salva ou atualiza no banco local
    const db = await getDb();
    const existing = await db.get('SELECT id FROM admins WHERE email = ?', email);
    if (existing) {
      throw new Error('Já existe um usuário cadastrado com este e-mail');
    }

    const hash = await bcrypt.hash(password, 10);
    const id = supabaseUserId || randomUUID();
    
    await db.run(
      'INSERT INTO admins (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [id, name.trim(), email.trim(), hash, role]
    );

    // Registra log de auditoria
    await db.run(
      'INSERT INTO audit_logs (id, admin_id, action, participant_id, ticket_code) VALUES (?, ?, ?, ?, ?)',
      [randomUUID(), id, `CREATE_USER_${role}`, null, null]
    );

    return {
      id,
      name,
      email,
      role,
      message: 'Usuário/Assessor criado com sucesso no Supabase Authentication!'
    };
  }

  static async createAdmin(name: string, email: string, password: string, role: string = 'STAFF') {
    return this.register(name, email, password, role);
  }
}
