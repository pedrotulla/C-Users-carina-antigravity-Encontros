import path from 'path';
import fs from 'fs';
import { Pool } from 'pg';
import { getSupabase } from './supabase';

class DbWrapper {
  private sqliteDb?: any;
  private pgPool?: Pool;
  private isPg: boolean = false;

  async initConnection() {
    const dbUrl = process.env.POSTGRES_URL || process.env.DATABASE_URL;
    if (dbUrl && (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://'))) {
      this.isPg = true;
      this.pgPool = new Pool({
        connectionString: dbUrl,
        ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
        connectionTimeoutMillis: 5000,
        idleTimeoutMillis: 10000,
        query_timeout: 10000
      });
      this.pgPool.on('error', (err) => {
        console.error('Erro inesperado no pool do PostgreSQL:', err);
      });
      console.log('Conectado ao PostgreSQL/Supabase');
    } else {
      this.isPg = false;
      if (process.env.VERCEL) {
        throw new Error('Ambiente Serverless detectado. NENHUM BANCO DE DADOS CONECTADO! Vá no painel da Vercel > Storage > Create Database > Postgres. Isso injetará a variável POSTGRES_URL automaticamente e o sistema funcionará.');
      }
      try {
        const sqliteModule = await import('node:sqlite');
        const dbPath = path.join(process.cwd(), 'database.sqlite');
        
        let db: any;
        let needsRecreate = false;
        
        if (fs.existsSync(dbPath)) {
          try {
            db = new sqliteModule.DatabaseSync(dbPath);
            const check = db.prepare('PRAGMA integrity_check;').get() as any;
            if (!check || check.integrity_check !== 'ok') {
              needsRecreate = true;
            }
          } catch (err: any) {
            console.warn(`Verificação de integridade falhou (${err.message}). Restaurando banco SQLite...`);
            needsRecreate = true;
          }
        } else {
          needsRecreate = true;
        }

        if (needsRecreate) {
          try {
            if (db && typeof db.close === 'function') {
              try { db.close(); } catch (_) {}
            }
          } catch (_) {}

          try {
            if (fs.existsSync(dbPath) && fs.statSync(dbPath).size > 0) {
              const backupPath = path.join(process.cwd(), `database.sqlite.corrupt.${Date.now()}`);
              try { fs.copyFileSync(dbPath, backupPath); } catch (_) {}
            }
            fs.writeFileSync(dbPath, Buffer.alloc(0));
          } catch (writeErr) {
            console.error('Aviso ao resetar arquivo corrompido:', writeErr);
          }

          db = new sqliteModule.DatabaseSync(dbPath);
        }

        try {
          db.exec('PRAGMA journal_mode = WAL;');
          db.exec('PRAGMA synchronous = NORMAL;');
        } catch (_) {}

        this.sqliteDb = db;
        console.log('Conectado ao SQLite local (WAL mode ativo)');
      } catch (e: any) {
        console.error('Erro ao carregar node:sqlite (Requer Node 22+).', e.message);
        throw e;
      }
    }
  }

  private convertSql(sql: string) {
    if (!this.isPg) return sql;
    let i = 1;
    return sql.replace(/\?/g, () => `$${i++}`);
  }

  private unpackParams(params: any[]) {
    if (params.length === 1 && Array.isArray(params[0])) {
      return params[0];
    }
    return params;
  }

  async exec(sql: string) {
    if (this.isPg) {
      await this.pgPool!.query(sql);
    } else {
      this.sqliteDb!.exec(sql);
    }
  }

  async get(sql: string, ...params: any[]) {
    const flatParams = this.unpackParams(params);
    if (this.isPg) {
      const res = await this.pgPool!.query(this.convertSql(sql), flatParams);
      return res.rows[0];
    } else {
      const stmt = this.sqliteDb!.prepare(sql);
      return stmt.get(...flatParams);
    }
  }

  async run(sql: string, ...params: any[]) {
    const flatParams = this.unpackParams(params);
    let result: any;
    if (this.isPg) {
      const res = await this.pgPool!.query(this.convertSql(sql), flatParams);
      result = { lastInsertRowid: null, changes: res.rowCount };
    } else {
      const stmt = this.sqliteDb!.prepare(sql);
      result = stmt.run(...flatParams);
    }

    // Sincronização em background com Supabase (não-bloqueante)
    this.syncToSupabase(sql, flatParams).catch((err) => {
      // Falha silenciosa para manter robustez mesmo se tabelas ainda não foram criadas no Supabase
    });

    return result;
  }

  async all(sql: string, ...params: any[]) {
    const flatParams = this.unpackParams(params);
    if (this.isPg) {
      const res = await this.pgPool!.query(this.convertSql(sql), flatParams);
      return res.rows;
    } else {
      const stmt = this.sqliteDb!.prepare(sql);
      return stmt.all(...flatParams);
    }
  }

  /**
   * Sincroniza operações em tempo real com o Supabase
   */
  private async syncToSupabase(sql: string, params: any[]) {
    const cleanSql = sql.trim().toUpperCase();
    const supabase = getSupabase();

    try {
      if (cleanSql.startsWith('INSERT INTO PARTICIPANTS') || cleanSql.includes('UPDATE PARTICIPANTS')) {
        // Apenas sincroniza participantes cujo pagamento esteja PAID
        // O gerenciamento detalhado de inserção no Supabase é feito pelo PaymentService após a confirmação do pagamento
      } else if (cleanSql.includes('UPDATE PARTICIPANTS SET CHECKIN_STATUS')) {
        // UPDATE participants SET checkin_status = 'CHECKED_IN', checkin_at = CURRENT_TIMESTAMP WHERE ticket_code = ?
        const ticketCode = params[0];
        if (ticketCode) {
          await supabase.from('participants').update({
            checkin_status: 'CHECKED_IN',
            checkin_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }).eq('ticket_code', ticketCode);
        }
      } else if (cleanSql.startsWith('INSERT INTO AUDIT_LOGS')) {
        // [id, action, participant_id, metadata] or [id, admin_id, action, participant_id, ticket_code]
        if (params.length === 4) {
          await supabase.from('audit_logs').insert({
            id: params[0],
            action: params[1],
            participant_id: params[2],
            metadata: params[3]
          });
        } else if (params.length === 5) {
          await supabase.from('audit_logs').insert({
            id: params[0],
            admin_id: params[1],
            action: params[2],
            participant_id: params[3],
            ticket_code: params[4]
          });
        }
      } else if (cleanSql.startsWith('INSERT INTO ADMINS')) {
        // [id, name, email, hash, role]
        await supabase.from('admins').upsert({
          id: params[0],
          name: params[1],
          email: params[2],
          password_hash: params[3],
          role: params[4]
        });
      }
    } catch (e) {
      // Ignora erro se tabelas ainda não existirem no Supabase
    }
  }
}

let dbInstance: DbWrapper | null = null;

export async function getDb(): Promise<DbWrapper> {
  if (dbInstance) return dbInstance;
  
  dbInstance = new DbWrapper();
  await dbInstance.initConnection();
  await initDb(dbInstance);
  return dbInstance;
}

async function initDb(db: DbWrapper) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS participants (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      city TEXT NOT NULL,
      ticket_number TEXT,
      ticket_code TEXT,
      payment_status TEXT NOT NULL DEFAULT 'PENDING',
      ticket_status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
      checkin_status TEXT NOT NULL DEFAULT 'NOT_CHECKED_IN',
      checkin_at TIMESTAMP,
      payment_id TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      admin_id TEXT,
      action TEXT NOT NULL,
      participant_id TEXT,
      ticket_code TEXT,
      metadata TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  
  try {
    await db.exec('ALTER TABLE participants ADD COLUMN payment_id TEXT;');
  } catch (err) {
    // Column might already exist, ignore
  }

  try {
    // Auto-seed default admin se tabela estiver vazia
    const existingAdmin = await db.get('SELECT id FROM admins LIMIT 1');
    if (!existingAdmin) {
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.default.hash('admin123', 10);
      await db.run(
        'INSERT INTO admins (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
        ['admin-master-001', 'Admin Principal', 'admin@evento.com', hash, 'SUPER_ADMIN']
      );
      console.log('Admin padrão criado com sucesso: admin@evento.com / admin123');
    }
  } catch (seedErr) {
    console.warn('Aviso ao verificar/criar admin inicial:', seedErr);
  }
}
