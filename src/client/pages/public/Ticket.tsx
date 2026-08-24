import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Download, ArrowLeft, Calendar, MapPin, Clock, Printer, CheckCircle2 } from 'lucide-react';
import { generateTicketPdf } from '../../lib/pdfGenerator';

export function Ticket() {
  const { code } = useParams();
  const [participant, setParticipant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [error, setError] = useState('');
  const ticketRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/participants/ticket/${code}`)
      .then(res => res.json().then(data => ({ status: res.status, ok: res.ok, data })))
      .then(({ ok, status, data }) => {
        if (!ok) {
          throw new Error(data.error || 'Erro ao carregar ingresso');
        }
        setParticipant(data);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [code]);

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
      alert('Erro ao gerar o PDF. Tente novamente.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDF9F3] flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#D45C6A]"></div>
      </div>
    );
  }

  if (error || !participant) {
    return (
      <div className="min-h-screen bg-[#FDF9F3] flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl border border-[#EBE5D9] text-center max-w-md w-full">
          <div className="text-red-500 text-4xl mb-4">⚠️</div>
          <h2 className="text-xl font-serif text-[#545743] mb-4">{error || 'Ingresso não encontrado'}</h2>
          <Link to="/" className="text-[#8C7A6B] underline text-sm">Voltar ao Início</Link>
        </div>
      </div>
    );
  }

  if (participant.payment_status !== 'PAID') {
    return (
      <div className="min-h-screen bg-[#FDF9F3] flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl border border-[#EBE5D9] text-center max-w-md w-full">
          <div className="text-orange-500 text-4xl mb-4">⏳</div>
          <h2 className="text-xl font-serif text-[#545743] mb-2">Pagamento Pendente</h2>
          <p className="text-[#8C7A6B] text-sm mb-6">Este ingresso ainda está aguardando a confirmação do pagamento.</p>
          <Link to={`/pagamento/${participant.id}`} className="bg-[#D45C6A] text-white px-6 py-2.5 rounded-lg inline-block text-sm font-medium hover:bg-[#C04D5A]">
            Ir para Pagamento
          </Link>
        </div>
      </div>
    );
  }

  // Check-in URL payload for the QR Code
  const qrCodePayload = `${window.location.origin}/admin/checkin?code=${participant.ticket_code}`;

  return (
    <div className="min-h-screen bg-[#FDF9F3] p-4 md:p-8 font-sans text-[#545743]">
      <div className="max-w-2xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="text-[#8C7A6B] hover:text-[#545743] transition-colors flex items-center gap-2">
          <ArrowLeft className="w-5 h-5" />
          <span className="font-medium text-sm">Voltar ao Início</span>
        </Link>
        
        <div className="flex items-center gap-3">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 bg-white text-[#545743] border border-[#EBE5D9] px-4 py-2.5 rounded-xl font-medium hover:bg-stone-50 transition-colors text-sm shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#8C7A6B]" />
            <span>Imprimir</span>
          </button>

          <button 
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="flex items-center gap-2 bg-[#545743] hover:bg-[#3E4031] text-white px-5 py-2.5 rounded-xl font-medium transition-all text-sm shadow-sm cursor-pointer disabled:opacity-50"
          >
            {downloadSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>PDF Baixado!</span>
              </>
            ) : downloading ? (
              <span>Gerando PDF...</span>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Baixar Ingresso em PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Ticket Container to be printed as PDF */}
      <div className="max-w-2xl mx-auto">
        <div 
          ref={ticketRef} 
          className="bg-white rounded-3xl overflow-hidden shadow-lg border border-[#EBE5D9] relative"
          style={{ backgroundColor: '#ffffff' }} // Ensure white background for html2canvas
        >
          {/* Header */}
          <div className="bg-[#545743] text-[#FDF9F3] p-8 text-center relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-white opacity-5 rounded-full blur-2xl"></div>
            <div className="absolute top-1/2 -left-12 w-24 h-24 bg-[#D45C6A] opacity-20 rounded-full blur-xl"></div>
            
            <p className="uppercase tracking-[0.2em] text-xs font-semibold text-[#D45C6A] mb-3">Ingresso Oficial</p>
            <h1 className="text-3xl md:text-4xl font-serif">Encontro de Mulheres</h1>
            <p className="text-white/70 mt-2 font-light">As 4 Estações de Deus</p>
          </div>

          {/* Body */}
          <div className="p-8 flex flex-col md:flex-row gap-8 items-center md:items-start border-b border-dashed border-[#EBE5D9]">
            
            <div className="flex-1 w-full space-y-6">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8C7A6B] font-bold mb-1">Participante</p>
                <p className="text-xl font-serif text-[#545743] leading-tight">{participant.full_name}</p>
                <p className="text-sm text-[#8C7A6B]">{participant.email}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#8C7A6B] font-bold mb-1">Tipo</p>
                  <p className="text-[#545743] font-medium">Entrada Inteira</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#8C7A6B] font-bold mb-1">Status</p>
                  <p className="text-[#D45C6A] font-medium flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#D45C6A] inline-block"></span>
                    Pagamento Aprovado
                  </p>
                </div>
              </div>

              <div className="bg-[#FDF9F3] p-4 rounded-xl border border-[#EBE5D9] space-y-3">
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-[#D45C6A]" />
                  <span className="text-sm font-medium">17 de Outubro, 2026</span>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-[#D45C6A]" />
                  <span className="text-sm font-medium">19:30</span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-[#D45C6A] shrink-0" />
                  <a 
                    href="https://www.google.com.br/maps/place/Projeto+Ref%C3%BAgio+Crist%C3%A3o/@-27.7465925,-48.629668,17z/data=!3m1!4b1!4m6!3m5!1s0x95272f84c204dc7f:0x863c8b531406f440!8m2!3d-27.7465925!4d-48.6270931"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium hover:underline text-[#545743]"
                  >
                    Projeto Refúgio Cristão
                  </a>
                </div>
              </div>
            </div>

            {/* QR Code Section */}
            <div className="flex flex-col items-center justify-center shrink-0">
              <div className="bg-white p-3 rounded-2xl border-2 border-[#EBE5D9] shadow-sm mb-3">
                <QRCodeSVG value={qrCodePayload} size={140} level="M" includeMargin={false} />
              </div>
              <p className="font-mono text-lg font-bold text-[#545743] tracking-widest">{participant.ticket_code}</p>
              <p className="text-xs text-[#8C7A6B] mt-1">Nº {participant.ticket_number}</p>
            </div>
            
          </div>

          {/* Footer Instructions */}
          <div className="p-6 bg-[#FDF9F3] text-xs text-[#8C7A6B] text-center leading-relaxed">
            <p className="font-semibold text-[#545743] mb-1">Instruções de Entrada</p>
            <p>
              Apresente este ingresso (impresso ou na tela do celular) junto com um documento original com foto na portaria do evento. 
              Este ingresso é único e pessoal. O QR Code só permite uma entrada.
            </p>
          </div>

          {/* Left/Right Cutouts for Ticket Effect */}
          <div className="absolute top-[280px] md:top-[220px] -left-4 w-8 h-8 bg-[#FDF9F3] rounded-full border-r border-[#EBE5D9]"></div>
          <div className="absolute top-[280px] md:top-[220px] -right-4 w-8 h-8 bg-[#FDF9F3] rounded-full border-l border-[#EBE5D9]"></div>
        </div>
      </div>
    </div>
  );
}
