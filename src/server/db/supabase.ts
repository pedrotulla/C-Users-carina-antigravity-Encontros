import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://ylzmwgaaavlcbnqyetew.supabase.co').replace(/\/rest\/v1\/?$/, '');
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlsem13Z2FhYXZsY2JucXlldGV3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc1MTkyODEsImV4cCI6MjEwMzA5NTI4MX0.DwQW14BeZ8BAuaCwWo4YZHTbFApzqcXTQWVjBRdEE6g';

let supabaseClient: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!supabaseClient) {
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      }
    });
  }
  return supabaseClient;
}

export const SUPABASE_CONFIG = {
  url: SUPABASE_URL,
  anonKey: SUPABASE_ANON_KEY,
  isConfigured: true,
};

/**
 * Script SQL para criar a estrutura no Supabase SQL Editor
 */
export const SUPABASE_SCHEMA_SQL = `-- ESTRUTURA DO BANCO DE DADOS SUPABASE (Cole no SQL Editor do Supabase)

-- 1. TABELA DE ADMINISTRADORES
CREATE TABLE IF NOT EXISTS public.admins (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'STAFF',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TABELA DE PARTICIPANTES / INSCRIÇÕES
CREATE TABLE IF NOT EXISTS public.participants (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  city TEXT NOT NULL,
  ticket_number TEXT UNIQUE NOT NULL,
  ticket_code TEXT UNIQUE NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'PENDING',
  ticket_status TEXT NOT NULL DEFAULT 'ACTIVE',
  checkin_status TEXT NOT NULL DEFAULT 'NOT_CHECKED_IN',
  checkin_at TIMESTAMPTZ,
  payment_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABELA DE LOGS DE AUDITORIA
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  admin_id TEXT,
  action TEXT NOT NULL,
  participant_id TEXT,
  ticket_code TEXT,
  metadata TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. HABILITAR SEGURANÇA E POLÍTICAS DE ACESSO (RLS)
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Políticas para permitir operações da aplicação
CREATE POLICY IF NOT EXISTS "Permitir tudo em participants" ON public.participants FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "Permitir tudo em admins" ON public.admins FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "Permitir tudo em audit_logs" ON public.audit_logs FOR ALL USING (true) WITH CHECK (true);
`;
