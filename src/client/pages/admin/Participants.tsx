import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, RefreshCw, UserPlus, Trash2, X, QrCode, CheckCircle2 } from 'lucide-react';
import { generateTicketPdf } from '../../lib/pdfGenerator';

export function Participants() {
  const [participants, setParticipants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  
  // Modal de cadastro
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('PAID');
  const [registering, setRegistering] = useState(false);

  // Modal de PIX na Hora
  const [showPixModal, setShowPixModal] = useState(false);
  const [pixName, setPixName] = useState('');
  const [pixPhone, setPixPhone] = useState('');
  const [pixEmail, setPixEmail] = useState('');
  const [pixLoading, setPixLoading] = useState(false);
  const [pixSuccessData, setPixSuccessData] = useState<any | null>(null);

  const fetchParticipants = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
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
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchParticipants();
    const interval = setInterval(() => {
      fetchParticipants();
    }, 10000);
    return () => clearInterval(interval);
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

  const handleDeleteParticipant = async (id: string, name: string) => {
    if (!confirm(`Deseja realmente limpar/excluir o participante "${name}"?`)) return;
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch(`/api/admin-data/participants/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setParticipants(participants.filter(p => p.id !== id));
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao excluir participante');
      }
    } catch (e) {
      alert('Erro ao excluir participante');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email) {
      alert('Preencha pelo menos o Nome e E-mail.');
      return;
    }
    setRegistering(true);
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch('/api/admin-data/participants', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          city,
          payment_status: paymentStatus
        })
      });

      if (res.ok) {
        setShowRegisterModal(false);
        setFullName('');
        setEmail('');
        setPhone('');
        setCity('');
        setPaymentStatus('PAID');
        fetchParticipants(true);
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao cadastrar participante');
      }
    } catch (err) {
      alert('Erro ao cadastrar participante');
    } finally {
      setRegistering(false);
    }
  };

  const handlePixOnTheSpotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pixName) {
      alert('Informe o nome do participante.');
      return;
    }
    setPixLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      // Cadastra com status PAID e já realiza o check-in automático (entrada direta sem check-in posterior necessário)
      const res = await fetch('/api/admin-data/participants', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          full_name: pixName,
          email: pixEmail || `${pixName.toLowerCase().replace(/\s+/g, '')}@pixnaporta.com`,
          phone: pixPhone,
          city: 'Local do Evento',
          payment_status: 'PAID'
        })
      });

      if (res.ok) {
        const newPart = await res.json();
        // Fazer check-in automático imediato para entrada direta
        await fetch(`/api/admin-data/checkin`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ code: newPart.ticket_code })
        }).catch(() => {});

        setPixSuccessData(newPart);
        fetchParticipants(true);
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao processar pagamento na hora');
      }
    } catch (e) {
      alert('Erro ao processar pagamento na hora');
    } finally {
      setPixLoading(false);
    }
  };

  if (loading) return <div className="animate-pulse p-8">Carregando...</div>;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-serif text-[#545743]">Participantes</h1>
          <p className="text-sm text-[#8C7A6B] mt-1">Gerencie inscrições, cadastre participantes ou realize pagamento na hora via PIX.</p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            onClick={() => {
              setPixSuccessData(null);
              setPixName('');
              setPixPhone('');
              setPixEmail('');
              setShowPixModal(true);
            }}
            className="inline-flex items-center gap-2 bg-[#545743] hover:bg-[#3E4031] text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors shadow-xs cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            <span>PIX na Hora (R$ 50,00)</span>
          </button>
          <button
            onClick={() => setShowRegisterModal(true)}
            className="inline-flex items-center gap-2 bg-[#D45C6A] hover:bg-[#C04D5A] text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors shadow-xs cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Cadastrar</span>
          </button>
          <button
            onClick={() => fetchParticipants(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 bg-white hover:bg-stone-50 text-[#545743] border border-[#EBE5D9] px-4 py-2 rounded-xl text-sm font-medium transition-colors shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Atualizando...' : 'Atualizar'}</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {/* Desktop Table View */}
        <div className="hidden md:block bg-white rounded-2xl border border-[#EBE5D9] shadow-sm overflow-hidden">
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
                    <td className="px-6 py-4 font-medium whitespace-nowrap">{p.full_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="font-mono text-xs font-bold text-[#545743]">{p.ticket_code || 'Aguardando'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <p>{p.phone || '-'}</p>
                      <p className="text-xs text-[#8C7A6B]">{p.email}</p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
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
                    <td className="px-6 py-4 whitespace-nowrap">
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
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        {p.ticket_code && (
                          <>
                            <button
                              onClick={() => handleDownloadPdf(p)}
                              disabled={downloadingId === p.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#D45C6A] hover:bg-[#C04D5A] text-white transition-colors cursor-pointer disabled:opacity-50"
                              title="Baixar Ingresso em PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{downloadingId === p.id ? 'Gerando...' : 'PDF'}</span>
                            </button>
                            <a
                              href={`/ingresso/${p.ticket_code}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-[#8C7A6B] hover:text-[#545743] bg-stone-100 hover:bg-stone-200 transition-colors"
                              title="Abrir Ingresso Digital"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </>
                        )}
                        <button
                          onClick={() => handleDeleteParticipant(p.id, p.full_name)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors cursor-pointer"
                          title="Limpar / Excluir Participante"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Excluir</span>
                        </button>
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

        {/* Mobile Card List View */}
        <div className="block md:hidden space-y-3">
          {participants.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-[#EBE5D9] p-4 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-[#545743] text-base">{p.full_name}</h3>
                  <p className="text-xs text-[#8C7A6B]">{p.email}</p>
                </div>
                <span className="font-mono text-xs font-bold bg-[#FDF9F3] border border-[#EBE5D9] px-2.5 py-1 rounded-lg text-[#545743] shrink-0">
                  {p.ticket_code || 'Pendente'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-stone-100 text-xs">
                <div>
                  <span className="text-[#8C7A6B] block">Telefone:</span>
                  <span className="font-medium text-[#545743]">{p.phone || 'Não informado'}</span>
                </div>
                <div>
                  <span className="text-[#8C7A6B] block">Pagamento:</span>
                  {p.payment_status === 'PAID' ? (
                    <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[11px] font-medium bg-green-100 text-green-700">
                      Aprovado
                    </span>
                  ) : (
                    <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[11px] font-medium bg-orange-100 text-orange-700">
                      Pendente
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                <div>
                  <span className="text-[#8C7A6B] text-[11px] block">Check-in:</span>
                  {p.checkin_status === 'CHECKED_IN' ? (
                    <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-[#D45C6A]/20 text-[#545743]">
                      Realizado
                    </span>
                  ) : (
                    <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-gray-100 text-gray-600">
                      Aguardando
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {p.ticket_code && (
                    <>
                      <button
                        onClick={() => handleDownloadPdf(p)}
                        disabled={downloadingId === p.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#D45C6A] hover:bg-[#C04D5A] text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                      <a
                        href={`/ingresso/${p.ticket_code}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-[#545743] bg-stone-100 hover:bg-stone-200 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Ver</span>
                      </a>
                    </>
                  )}
                  <button
                    onClick={() => handleDeleteParticipant(p.id, p.full_name)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Excluir</span>
                  </button>
                </div>
              </div>
            </div>
          ))}

          {participants.length === 0 && (
            <div className="bg-white rounded-2xl border border-[#EBE5D9] p-8 text-center text-[#8C7A6B]">
              Nenhum participante encontrado.
            </div>
          )}
        </div>
      </div>

      {/* Modal de Cadastro de Participante */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-xl border border-[#EBE5D9] relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowRegisterModal(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-2xl font-serif text-[#545743] mb-1">Cadastrar Participante</h2>
            <p className="text-xs text-[#8C7A6B] mb-6">Preencha os dados do participante para adicioná-lo ao sistema.</p>

            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#545743] mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex: Maria Silva"
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D45C6A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#545743] mb-1">E-mail *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@email.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D45C6A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#545743] mb-1">WhatsApp / Telefone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(48) 99999-9999"
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D45C6A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#545743] mb-1">Cidade</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ex: Florianópolis"
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D45C6A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#545743] mb-1">Status do Pagamento</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D45C6A]"
                >
                  <option value="PAID">Aprovado (Gerar Ingresso Imediato)</option>
                  <option value="PENDING">Pendente (Aguardando Pagamento)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-medium text-[#8C7A6B] hover:text-[#545743] bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={registering}
                  className="px-5 py-2.5 rounded-xl text-xs font-medium bg-[#D45C6A] hover:bg-[#C04D5A] text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  {registering ? 'Cadastrando...' : 'Salvar Participante'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de PIX na Hora (QR Code com aprovação e entrada direta sem check-in) */}
      {showPixModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-xl border border-[#EBE5D9] relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowPixModal(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-[#545743]/10 text-[#545743] rounded-2xl flex items-center justify-center mx-auto mb-3">
                <QrCode className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-serif text-[#545743]">PIX na Hora</h2>
              <p className="text-xs text-[#8C7A6B] mt-1">Valor do Ingresso: <strong className="text-[#545743]">R$ 50,00</strong></p>
            </div>

            {!pixSuccessData ? (
              <form onSubmit={handlePixOnTheSpotSubmit} className="space-y-4">
                {/* QR Code Simulado para pagamento no evento */}
                <div className="bg-[#FDF9F3] border border-[#EBE5D9] rounded-2xl p-4 text-center space-y-3">
                  <div className="w-40 h-40 bg-white border border-[#EBE5D9] mx-auto rounded-xl flex items-center justify-center p-2 shadow-xs">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=00020126580014br.gov.bcb.pix0136pix@as4estacoesdedeus.com.br5204000053039865802BR5925As 4 Estacoes de Deus6009Sao Paulo62070503***63041C4B`}
                      alt="QR Code Pix"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <p className="text-[11px] text-[#8C7A6B]">Escaneie com o app do seu banco para pagar R$ 50,00</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#545743] mb-1">Nome do Participante *</label>
                  <input
                    type="text"
                    required
                    value={pixName}
                    onChange={(e) => setPixName(e.target.value)}
                    placeholder="Ex: João Carlos"
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D45C6A]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#545743] mb-1">Telefone / WhatsApp</label>
                    <input
                      type="text"
                      value={pixPhone}
                      onChange={(e) => setPixPhone(e.target.value)}
                      placeholder="(48) 99999-9999"
                      className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D45C6A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#545743] mb-1">E-mail (Opcional)</label>
                    <input
                      type="email"
                      value={pixEmail}
                      onChange={(e) => setPixEmail(e.target.value)}
                      placeholder="email@exemplo.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D45C6A]"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={pixLoading}
                    className="w-full py-3 rounded-xl bg-[#D45C6A] hover:bg-[#C04D5A] text-white font-medium transition-all shadow-sm text-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {pixLoading ? (
                      <span>Processando Pagamento...</span>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Confirmar Pagamento e Liberar Entrada</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-center space-y-4 py-4">
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <div>
                  <h3 className="text-xl font-serif text-[#545743]">Pagamento Aprovado!</h3>
                  <p className="text-xs text-[#8C7A6B] mt-1">O participante foi cadastrado e a entrada foi liberada imediatamente.</p>
                </div>

                <div className="bg-[#FDF9F3] border border-[#EBE5D9] rounded-2xl p-4 text-center space-y-2">
                  <span className="text-xs text-[#8C7A6B] block">Código do Ingresso Gerado:</span>
                  <span className="font-mono text-2xl font-bold text-[#D45C6A] tracking-wider block">{pixSuccessData.ticket_code}</span>
                  <span className="inline-block px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full mt-1">
                    ✓ Aprovado e Entrada Liberada (Sem Check-in)
                  </span>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => handleDownloadPdf(pixSuccessData)}
                    className="flex-1 py-2.5 rounded-xl bg-[#545743] hover:bg-[#3E4031] text-white text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Baixar Ingresso PDF</span>
                  </button>
                  <button
                    onClick={() => {
                      setPixSuccessData(null);
                      setPixName('');
                      setPixPhone('');
                      setPixEmail('');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-[#545743] text-xs font-medium transition-colors cursor-pointer"
                  >
                    Novo Pagamento
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
