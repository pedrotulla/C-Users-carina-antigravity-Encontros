import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Copy, CheckCircle2, ShieldCheck, QrCode, ExternalLink } from 'lucide-react';

export function Payment() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [pixData, setPixData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const loadPayment = () => {
    setLoading(true);
    setError('');
    fetch(`/api/payments/${id}/pix`, { method: 'POST' })
      .then(res => {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          return res.json().then(data => ({ status: res.status, ok: res.ok, data }));
        }
        return res.text().then(text => { throw new Error('Servidor retornou formato inválido'); });
      })
      .then(({ ok, status, data }) => {
        if (!ok) {
          if (status === 400 && data.error === 'Pagamento já realizado') {
            navigate(`/sucesso/${id}`);
          } else {
            throw new Error(data.error || 'Falha ao carregar pagamento');
          }
        } else {
          setPixData(data);
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPayment();
  }, [id, navigate]);

  useEffect(() => {
    if (!pixData) return;

    // Poll for status
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/payments/${id}/status`);
        if (res.ok) {
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const data = await res.json();
            if (data.status === 'PAID') {
              clearInterval(interval);
              navigate(`/sucesso/${id}`);
            }
          }
        }
      } catch (err) {}
    }, 5000);

    return () => clearInterval(interval);
  }, [pixData, id, navigate]);

  const copyToClipboard = () => {
    if (pixData?.copyPasteCode) {
      navigator.clipboard.writeText(pixData.copyPasteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const simulatePayment = async () => {
    try {
      await fetch(`/api/payments/demo-confirm/${id}`, { method: 'POST' });
      // The polling will pick it up or we can navigate directly
      navigate(`/sucesso/${id}`);
    } catch (e) {
      alert('Erro ao simular');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDF9F3] flex items-center justify-center p-4">
        <div className="flex flex-col items-center text-[#8C7A6B]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#D45C6A] mb-4"></div>
          <p>Gerando seu PIX...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FDF9F3] flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl border border-[#EBE5D9] max-w-md w-full text-center shadow-sm">
          <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold border border-amber-200">
            ⚠️
          </div>
          <h2 className="text-2xl font-serif text-[#545743] mb-2">Atenção no Pagamento</h2>
          <p className="text-sm text-[#8C7A6B] mb-6 leading-relaxed bg-[#FDF9F3] p-4 rounded-xl border border-[#EBE5D9] text-left">
            {error}
          </p>
          <div className="space-y-3">
            <button
              onClick={loadPayment}
              className="w-full bg-[#D45C6A] hover:bg-[#c04d5b] text-white py-3 rounded-xl font-medium transition-colors"
            >
              Tentar Novamente
            </button>
            <button
              onClick={simulatePayment}
              className="w-full bg-stone-100 hover:bg-stone-200 text-[#545743] py-3 rounded-xl font-medium transition-colors text-sm"
            >
              Simular Aprovação do Ingresso (Modo Teste)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDF9F3] flex flex-col items-center justify-center p-4 font-sans text-[#545743]">
      <div className="bg-white p-8 rounded-3xl border border-[#EBE5D9] max-w-md w-full shadow-sm">
        
        <div className="text-center mb-8">
          <h1 className="text-2xl font-serif text-[#545743] mb-2">Finalize sua inscrição</h1>
          <p className="text-[#8C7A6B]">Escaneie o QR Code ou copie o código abaixo para pagar via PIX.</p>
        </div>

        <div className="flex flex-col items-center mb-8">
          <div className="w-48 h-48 bg-white border-2 border-[#EBE5D9] rounded-xl p-2 mb-4 flex items-center justify-center overflow-hidden">
            {pixData?.qrCodeBase64 ? (
              <img src={pixData.qrCodeBase64} alt="QR Code PIX" className="w-full h-full object-contain" />
            ) : (
              <QrCode className="w-12 h-12 text-[#EBE5D9]" />
            )}
          </div>
          <div className="text-3xl font-serif font-medium text-[#D45C6A]">R$ 50,00</div>
        </div>

        <div className="space-y-4">
          {pixData?.paymentUrl && (
            <a
              href={pixData.paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full bg-[#21C25E] hover:bg-[#1ea852] text-white py-3 px-4 rounded-xl font-medium transition-colors shadow-sm text-sm"
            >
              <span>Pagar no PicPay / Abrir Link</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          )}

          <div className="bg-[#FDF9F3] border border-[#EBE5D9] p-4 rounded-xl flex items-center justify-between gap-4">
            <div className="truncate flex-1 text-sm text-[#8C7A6B] font-mono">
              {pixData?.copyPasteCode || 'Código PIX indisponível...'}
            </div>
            <button 
              onClick={copyToClipboard}
              className="flex-shrink-0 bg-white border border-[#EBE5D9] p-2 rounded-lg text-[#8C7A6B] hover:text-[#545743] hover:bg-[#FDF9F3] transition-colors"
              title="Copiar código PIX"
            >
              {copied ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 text-sm text-[#8C7A6B] bg-[#FDF9F3] p-3 rounded-lg border border-[#EBE5D9] border-dashed">
            <ShieldCheck className="w-4 h-4 text-[#D45C6A]" />
            <span>Pagamento 100% seguro. Aprovação instantânea.</span>
          </div>

          <div className="text-center text-sm text-[#8C7A6B] pt-4 animate-pulse">
            Aguardando a confirmação do seu PIX...
          </div>
        </div>

        {/* DEMO MODE ONLY */}
        {process.env.NODE_ENV !== 'production' && (
          <div className="mt-8 pt-6 border-t border-gray-100">
            <p className="text-xs text-gray-400 mb-2 text-center uppercase tracking-wider font-semibold">Modo Desenvolvedor (Regra #51)</p>
            <button 
              onClick={simulatePayment}
              className="w-full bg-blue-50 text-blue-600 hover:bg-blue-100 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Simular Confirmação do Pagamento
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
