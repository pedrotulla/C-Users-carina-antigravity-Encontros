import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';

export function Registration() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    email: '',
    city: '',
    terms: false
  });

  // Simple mask for brazilian phone: (99) 99999-9999
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length <= 11) {
      value = value.replace(/^(\d{2})(\d)/g, '($1) $2');
      value = value.replace(/(\d)(\d{4})$/, '$1-$2');
    } else {
      // Allow extra digits to be typed but usually it's 11.
      value = value.substring(0, 15);
    }
    setFormData({ ...formData, phone: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.terms) {
      setError('Você precisa aceitar os termos para continuar.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/participants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: formData.full_name,
          phone: formData.phone,
          email: formData.email,
          city: formData.city
        })
      });

      const contentType = res.headers.get('content-type');
      let data;
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        throw new Error(`Erro inesperado do servidor (Status ${res.status}). Detalhes: ${text.substring(0, 50)}...`);
      }

      if (!res.ok) {
        throw new Error(data?.error || 'Erro ao realizar inscrição.');
      }

      // Navigate to payment page with participant ID
      navigate(`/pagamento/${data.id}`);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDF9F3] font-sans text-[#545743]">
      
      {/* Header */}
      <header className="bg-[#FDF9F3] border-b border-[#EBE5D9] py-4 px-4 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto flex items-center">
          <Link to="/" className="text-[#8C7A6B] hover:text-[#D45C6A] transition-colors flex items-center gap-2">
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Voltar</span>
          </Link>
        </div>
      </header>

      <main className="py-12 px-4">
        <div className="max-w-xl mx-auto bg-white rounded-3xl p-8 border border-[#EBE5D9] shadow-sm">
          
          <div className="text-center mb-8">
            <h1 className="text-3xl font-serif text-[#545743] mb-2">Sua Inscrição</h1>
            <p className="text-[#8C7A6B]">Preencha os dados abaixo para garantir sua vaga no evento.</p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm border border-red-100 flex items-start gap-3">
              <div className="mt-0.5">⚠️</div>
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            
            <div>
              <label htmlFor="full_name" className="block text-sm font-medium text-[#545743] mb-2">Nome completo</label>
              <input 
                id="full_name"
                type="text" 
                required
                value={formData.full_name}
                onChange={e => setFormData({...formData, full_name: e.target.value})}
                placeholder="Maria da Silva"
                className="w-full px-4 py-3 bg-white border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D45C6A] transition-all"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[#545743] mb-2">E-mail</label>
              <input 
                id="email"
                type="email" 
                required
                value={formData.email}
                onChange={e => setFormData({...formData, email: e.target.value})}
                placeholder="maria@exemplo.com"
                className="w-full px-4 py-3 bg-white border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D45C6A] transition-all"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-[#545743] mb-2">WhatsApp</label>
                <input 
                  id="phone"
                  type="text" 
                  required
                  value={formData.phone}
                  onChange={handlePhoneChange}
                  placeholder="(00) 00000-0000"
                  className="w-full px-4 py-3 bg-white border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D45C6A] transition-all"
                />
              </div>
              <div>
                <label htmlFor="city" className="block text-sm font-medium text-[#545743] mb-2">Cidade</label>
                <input 
                  id="city"
                  type="text" 
                  required
                  value={formData.city}
                  onChange={e => setFormData({...formData, city: e.target.value})}
                  placeholder="Sua cidade"
                  className="w-full px-4 py-3 bg-white border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D45C6A] transition-all"
                />
              </div>
            </div>

            <div className="bg-[#FDF9F3] p-4 rounded-xl border border-[#EBE5D9] mt-2">
              <div className="flex items-start gap-3">
                <div className="flex items-center h-5 mt-0.5">
                  <input 
                    id="terms" 
                    type="checkbox" 
                    checked={formData.terms}
                    onChange={e => setFormData({...formData, terms: e.target.checked})}
                    className="w-5 h-5 rounded border-[#D45C6A] text-[#D45C6A] focus:ring-[#D45C6A]"
                  />
                </div>
                <div className="text-sm">
                  <label htmlFor="terms" className="font-medium text-[#545743]">
                    Concordo com a política do evento
                  </label>
                  <p className="text-[#8C7A6B] mt-1 text-xs">
                    Aceito que meus dados sejam utilizados para contato exclusivo sobre o evento e concordo com as regras de participação.
                  </p>
                </div>
              </div>
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-[#D45C6A] text-white py-4 rounded-xl text-lg font-medium hover:bg-[#C04D5A] transition-all shadow-md disabled:opacity-70"
            >
              {loading ? 'Processando...' : 'Criar minha inscrição'}
              {!loading && <CheckCircle2 className="w-5 h-5" />}
            </button>
            
          </form>

        </div>
      </main>

    </div>
  );
}
