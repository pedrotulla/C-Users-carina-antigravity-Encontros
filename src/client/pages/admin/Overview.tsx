import React, { useEffect, useState } from 'react';
import { Users, CheckCircle, Ticket, RefreshCw } from 'lucide-react';

export function Overview() {
  const [stats, setStats] = useState({ total: 0, paid: 0, checkedIn: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const token = localStorage.getItem('adminToken');
      const resStats = await fetch('/api/admin-data/stats', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (resStats.ok) {
        const data = await resStats.json();
        setStats(data);
      }
    } catch (err) {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
    // Poll every 10 seconds for automatic updates
    const interval = setInterval(() => {
      fetchStats();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="animate-pulse">Carregando...</div>;

  const cards = [
    { title: 'Total de Inscritos', value: stats.total, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { title: 'Pagamentos Aprovados', value: stats.paid, icon: Ticket, color: 'text-green-600', bg: 'bg-green-50' },
    { title: 'Check-ins Realizados', value: stats.checkedIn, icon: CheckCircle, color: 'text-[#D45C6A]', bg: 'bg-[#FDF9F3]' }
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif mb-2 text-[#545743]">Visão Geral</h1>
          <p className="text-[#8C7A6B] text-sm">Acompanhe as inscrições, pagamentos e credenciamento em tempo real.</p>
        </div>
        <button
          onClick={() => fetchStats(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 bg-white hover:bg-stone-50 text-[#545743] border border-[#EBE5D9] px-4 py-2 rounded-xl text-sm font-medium transition-colors shadow-xs cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Atualizando...' : 'Atualizar Dados'}</span>
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div key={idx} className="bg-white p-6 rounded-2xl border border-[#EBE5D9] shadow-sm flex items-center gap-4">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center ${card.bg} ${card.color}`}>
                <Icon className="w-7 h-7" />
              </div>
              <div>
                <p className="text-[#8C7A6B] text-sm font-medium mb-1">{card.title}</p>
                <p className="text-3xl font-serif text-[#545743]">{card.value}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}


