import React, { useEffect, useState } from 'react';
import { useNavigate, Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, QrCode, LogOut, UserCircle2, Shield } from 'lucide-react';

export function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<{ id?: string; name?: string; email?: string; role?: string } | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      navigate('/admin/login');
      return;
    }

    const savedUser = localStorage.getItem('adminUser');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {}
    }

    // Busca dados atualizados do perfil
    fetch('/api/admin/me', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (data?.admin) {
          setUser(data.admin);
          localStorage.setItem('adminUser', JSON.stringify(data.admin));
        }
      })
      .catch(() => {});
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    navigate('/admin/login');
  };

  const navItems = [
    { path: '/admin', icon: LayoutDashboard, label: 'Visão Geral' },
    { path: '/admin/participantes', icon: Users, label: 'Participantes' },
    { path: '/admin/checkin', icon: QrCode, label: 'Check-in' }
  ];

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return { label: 'Super Admin', bg: 'bg-purple-100 text-purple-800' };
      case 'ADVISOR':
        return { label: 'Assessor (Advisor)', bg: 'bg-emerald-100 text-emerald-800' };
      case 'STAFF':
        return { label: 'Equipe Staff', bg: 'bg-blue-100 text-blue-800' };
      default:
        return { label: 'Administrador', bg: 'bg-gray-100 text-gray-800' };
    }
  };

  const roleInfo = getRoleBadge(user?.role);

  return (
    <div className="min-h-screen bg-[#FDF9F3] flex flex-col md:flex-row font-sans text-[#545743]">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-[#EBE5D9] flex flex-col">
        <div className="p-6 pb-4">
          <h2 className="text-xl font-serif font-bold text-[#545743]">Painel Comercial</h2>
          <p className="text-xs text-[#8C7A6B]">Gestão & Credenciamento</p>
        </div>

        {/* User Card */}
        {user && (
          <div className="mx-4 mb-4 p-3 bg-[#FDF9F3] rounded-2xl border border-[#EBE5D9]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#545743] text-white flex items-center justify-center text-xs font-bold shrink-0">
                {user.name ? user.name.slice(0, 2).toUpperCase() : 'AD'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#545743] truncate">{user.name || 'Assessor'}</p>
                <p className="text-[11px] text-[#8C7A6B] truncate">{user.email}</p>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1">
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${roleInfo.bg}`}>
                {roleInfo.label}
              </span>
            </div>
          </div>
        )}
        
        <nav className="flex-1 px-4 space-y-2 mb-6 md:mb-0 overflow-x-auto md:overflow-x-visible flex md:block">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path));
            return (
              <Link 
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors shrink-0 md:shrink-auto ${
                  isActive 
                    ? 'bg-[#545743] text-white' 
                    : 'text-[#8C7A6B] hover:bg-[#FDF9F3] hover:text-[#545743]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 mt-auto border-t border-[#EBE5D9]">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full text-left text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair da Conta</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        <div className="max-w-5xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

