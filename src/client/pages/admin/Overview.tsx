import React, { useEffect, useState } from 'react';
import { Users, CheckCircle, Ticket } from 'lucide-react';

export function Overview() {
  const [stats, setStats] = useState({ total: 0, paid: 0, checkedIn: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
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
      }
    };
    fetchStats();
  }, []);

  if (loading) return <div className="animate-pulse">Carregando...</div>;

  const cards = [
    { title: 'Total de Inscritos', value: stats.total, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { title: 'Pagamentos Aprovados', value: stats.paid, icon: Ticket, color: 'text-green-600', bg: 'bg-green-50' },
    { title: 'Check-ins Realizados', value: stats.checkedIn, icon: CheckCircle, color: 'text-[#D45C6A]', bg: 'bg-[#FDF9F3]' }
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-serif mb-2 text-[#545743]">Visão Geral</h1>
        <p className="text-[#8C7A6B] text-sm">Acompanhe as inscrições, pagamentos e credenciamento em tempo real.</p>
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

