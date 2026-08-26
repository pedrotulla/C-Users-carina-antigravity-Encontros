import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, UserCheck, KeyRound, Sparkles, ArrowRight, CheckCircle2, Database } from 'lucide-react';

export function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'ADVISOR' | 'STAFF' | 'SUPER_ADMIN'>('ADVISOR');
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        
        let data;
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          data = await res.json();
        } else {
          throw new Error('Erro inesperado no servidor');
        }

        if (!res.ok) throw new Error(data?.error || 'Erro ao realizar login');

        localStorage.setItem('adminToken', data.token);
        if (data.admin) {
          localStorage.setItem('adminUser', JSON.stringify(data.admin));
        }
        navigate('/admin');
      } else {
        const res = await fetch('/api/admin/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, role })
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || 'Erro ao criar conta de assessor');

        setSuccess('Conta criada no Supabase Auth com sucesso! Fazendo login...');
        
        // Auto login
        setTimeout(async () => {
          try {
            const loginRes = await fetch('/api/admin/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email, password })
            });
            const loginData = await loginRes.json();
            if (loginRes.ok && loginData.token) {
              localStorage.setItem('adminToken', loginData.token);
              if (loginData.admin) {
                localStorage.setItem('adminUser', JSON.stringify(loginData.admin));
              }
              navigate('/admin');
            } else {
              setMode('login');
              setSuccess('Conta criada! Por favor, faça login.');
            }
          } catch (e) {
            setMode('login');
          }
        }, 1200);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#FDF9F3] flex flex-col items-center justify-center p-4">
      <div className="bg-white p-8 rounded-3xl border border-[#EBE5D9] max-w-md w-full shadow-lg">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#545743]/10 text-[#545743] flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-serif text-[#545743] font-bold">Painel Comercial & Admin</h1>
          <p className="text-xs text-[#8C7A6B] mt-1">Autenticação integrada com Supabase</p>
          
          <div className="inline-flex items-center gap-1.5 px-3 py-1 mt-3 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Database className="w-3.5 h-3.5 text-emerald-600" />
            <span>Supabase Authentication Ativo</span>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="grid grid-cols-2 gap-1 bg-[#FDF9F3] p-1 rounded-2xl border border-[#EBE5D9] mb-6">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); setSuccess(''); }}
            className={`py-2 text-xs font-medium rounded-xl transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#545743] shadow-sm font-semibold'
                : 'text-[#8C7A6B] hover:text-[#545743]'
            }`}
          >
            Entrar (Login)
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); setSuccess(''); }}
            className={`py-2 text-xs font-medium rounded-xl transition-all cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-[#545743] shadow-sm font-semibold'
                : 'text-[#8C7A6B] hover:text-[#545743]'
            }`}
          >
            + Novo Assessor (Advisor)
          </button>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3.5 rounded-xl text-xs font-medium mb-4 border border-red-200">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 text-emerald-700 p-3.5 rounded-xl text-xs font-medium mb-4 border border-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#545743] mb-1">Nome Completo</label>
              <input 
                type="text" 
                required
                placeholder="Ex: Pedro Henrique"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-4 py-2.5 bg-[#FDF9F3] border border-[#EBE5D9] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#545743]/20"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#545743] mb-1">E-mail</label>
            <input 
              type="email" 
              required
              placeholder="seuemail@exemplo.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#FDF9F3] border border-[#EBE5D9] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#545743]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#545743] mb-1">Senha</label>
            <input 
              type="password" 
              required
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#FDF9F3] border border-[#EBE5D9] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#545743]/20"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#545743] mb-1">Cargo / Permissão</label>
              <select
                value={role}
                onChange={e => setRole(e.target.value as any)}
                className="w-full px-4 py-2.5 bg-[#FDF9F3] border border-[#EBE5D9] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#545743]/20"
              >
                <option value="ADVISOR">Assessor Comercial (Advisor)</option>
                <option value="STAFF">Equipe de Check-in / Staff</option>
                <option value="SUPER_ADMIN">Super Administrador</option>
              </select>
            </div>
          )}

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-[#D45C6A] hover:bg-[#C04D5A] text-white py-3 rounded-xl font-medium transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <span>Processando...</span>
            ) : mode === 'login' ? (
              <>
                <span>Entrar no Painel</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <UserCheck className="w-4 h-4" />
                <span>Cadastrar Assessor no Supabase</span>
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Fill Helper */}
        {mode === 'login' && (
          <div className="mt-6 pt-4 border-t border-[#EBE5D9] text-center">
            <p className="text-[11px] text-[#8C7A6B] mb-2">Acesso rápido com usuário padrão:</p>
            <button
              type="button"
              onClick={() => handleQuickFill('admin@evento.com', 'admin123')}
              className="text-xs text-[#545743] font-medium bg-[#FDF9F3] hover:bg-[#EBE5D9]/60 px-3 py-1.5 rounded-lg border border-[#EBE5D9] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#D45C6A]" />
              <span>admin@evento.com (senha: admin123)</span>
            </button>
          </div>
        )}

        <div className="mt-6 text-center">
          <Link to="/" className="text-xs text-[#8C7A6B] hover:text-[#545743] underline">
            ← Voltar para a Página do Evento
          </Link>
        </div>
      </div>
    </div>
  );
}

