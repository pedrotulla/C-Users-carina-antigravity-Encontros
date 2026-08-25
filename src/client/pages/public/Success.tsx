import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Ticket, Download, Smartphone, CheckCircle2 } from 'lucide-react';
import { generateTicketPdf } from '../../lib/pdfGenerator';

export function Success() {
  const { id } = useParams();
  const [participant, setParticipant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  useEffect(() => {
    fetch(`/api/participants/${id}`)
      .then(res => res.json())
      .then(data => setParticipant(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownloadPDF = async () => {
    if (!participant) return;
    setDownloading(true);
    try {
      await generateTicketPdf({
        full_name: participant.full_name,
        ticket_number: participant.ticket_number,
        ticket_code: participant.ticket_code
      });
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 4000);
    } catch (err) {
      alert('Erro ao gerar PDF do ingresso.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDF9F3] flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#D45C6A]"></div>
      </div>
    );
  }

  if (!participant) {
    return (
      <div className="min-h-screen bg-[#FDF9F3] flex items-center justify-center p-4 text-[#545743]">
        Inscrição não encontrada.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDF9F3] flex flex-col items-center justify-center p-4 font-sans text-[#545743]">
      <div className="bg-white p-8 rounded-3xl border border-[#EBE5D9] max-w-md w-full shadow-sm text-center">
        
        <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <Ticket className="w-10 h-10" />
        </div>

        <h1 className="text-3xl font-serif text-[#545743] mb-2">Inscrição Confirmada!</h1>
        <p className="text-[#8C7A6B] mb-8">Seu pagamento foi aprovado e sua vaga está garantida.</p>

        <div className="bg-[#FDF9F3] border border-[#EBE5D9] p-6 rounded-2xl mb-8 text-left">
          <p className="text-sm text-[#8C7A6B] uppercase tracking-wider font-medium mb-1">Seu Ingresso</p>
          <p className="text-3xl font-serif text-[#D45C6A] mb-4">Nº {participant.ticket_number}</p>
          
          <div className="space-y-2 text-sm text-[#545743]">
            <p><span className="text-[#8C7A6B]">Nome:</span> {participant.full_name}</p>
            <p><span className="text-[#8C7A6B]">Código:</span> {participant.ticket_code}</p>
          </div>
        </div>

        <div className="space-y-3">
          <button 
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="w-full flex items-center justify-center gap-2 bg-[#D45C6A] hover:bg-[#C04D5A] text-white py-3.5 rounded-xl font-medium transition-all shadow-sm cursor-pointer disabled:opacity-50"
          >
            {downloadSuccess ? (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span>PDF Baixado com Sucesso!</span>
              </>
            ) : downloading ? (
              <span>Gerando Ingresso em PDF...</span>
            ) : (
              <>
                <Download className="w-5 h-5" />
                <span>Baixar Ingresso em PDF</span>
              </>
            )}
          </button>

          <Link 
            to={`/ingresso/${participant.ticket_code}`}
            className="w-full flex items-center justify-center gap-2 bg-[#FDF9F3] text-[#545743] border border-[#EBE5D9] py-3 rounded-xl font-medium hover:bg-stone-100 transition-all text-sm"
          >
            <Smartphone className="w-4 h-4 text-[#8C7A6B]" />
            Ver Ingresso Digital na Tela
          </Link>
        </div>

      </div>
    </div>
  );
}

