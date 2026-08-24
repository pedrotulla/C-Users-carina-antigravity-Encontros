import React, { useEffect, useState } from 'react';
import { Download, ExternalLink } from 'lucide-react';
import { generateTicketPdf } from '../../lib/pdfGenerator';

export function Participants() {
  const [participants, setParticipants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchParticipants = async () => {
      try {
        const token = localStorage.getItem('adminToken');
        const res = await fetch('/api/admin-data/participants', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setParticipants(data);
        }
      } catch (err) {} finally {
        setLoading(false);
      }
    };
    fetchParticipants();
  }, []);

  const handleDownloadPdf = async (p: any) => {
    setDownloadingId(p.id);
    try {
      await generateTicketPdf({
        full_name: p.full_name,
        ticket_number: p.ticket_number,
        ticket_code: p.ticket_code
      });
    } catch (e) {
      alert('Erro ao gerar PDF');
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) return <div className="animate-pulse">Carregando...</div>;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-serif text-[#545743]">Participantes</h1>
          <p className="text-sm text-[#8C7A6B] mt-1">Gerencie as inscrições e faça o download dos ingressos em PDF.</p>
        </div>
      </div>
      
      <div className="bg-white rounded-2xl border border-[#EBE5D9] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[#545743]">
            <thead className="bg-[#FDF9F3] border-b border-[#EBE5D9] text-[#8C7A6B]">
              <tr>
                <th className="px-6 py-4 font-medium">Nome</th>
                <th className="px-6 py-4 font-medium">Ingresso</th>
                <th className="px-6 py-4 font-medium">Contato</th>
                <th className="px-6 py-4 font-medium">Pagamento</th>
                <th className="px-6 py-4 font-medium">Check-in</th>
                <th className="px-6 py-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBE5D9]">
              {participants.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50/50">
                  <td className="px-6 py-4 font-medium">{p.full_name}</td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-xs font-bold text-[#545743]">{p.ticket_code}</span>
                  </td>
                  <td className="px-6 py-4">
                    <p>{p.phone || '-'}</p>
                    <p className="text-xs text-[#8C7A6B]">{p.email}</p>
                  </td>
                  <td className="px-6 py-4">
                    {p.payment_status === 'PAID' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-green-100 text-green-700">
                        Aprovado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-orange-100 text-orange-700">
                        Pendente
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {p.checkin_status === 'CHECKED_IN' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#D45C6A]/20 text-[#545743]">
                        Check-in Realizado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-600">
                        Aguardando
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleDownloadPdf(p)}
                        disabled={downloadingId === p.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#545743] hover:bg-[#3E4031] text-white transition-colors cursor-pointer disabled:opacity-50"
                        title="Baixar Ingresso em PDF"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{downloadingId === p.id ? 'Gerando...' : 'PDF'}</span>
                      </button>
                      <a
                        href={`/ingresso/${p.ticket_code}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#8C7A6B] hover:text-[#545743] bg-stone-100 hover:bg-stone-200 transition-colors"
                        title="Abrir Ingresso Digital"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
              {participants.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-[#8C7A6B]">
                    Nenhum participante encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
