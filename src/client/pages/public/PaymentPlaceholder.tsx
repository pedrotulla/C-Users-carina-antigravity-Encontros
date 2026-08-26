import React from 'react';
import { useParams, Link } from 'react-router-dom';

export function PaymentPlaceholder() {
  const { id } = useParams();
  
  return (
    <div className="min-h-screen bg-[#FDF9F3] flex flex-col items-center justify-center p-4">
      <div className="bg-white p-8 rounded-2xl border border-[#EBE5D9] max-w-md w-full text-center">
        <h2 className="text-2xl font-serif text-[#545743] mb-4">Pagamento PIX</h2>
        <p className="text-[#8C7A6B] mb-6">Em breve o sistema de PIX estará disponível nesta tela.</p>
        <p className="text-sm text-gray-400 mb-6">ID da Inscrição: {id}</p>
        
        <Link to="/" className="text-[#8C7A6B] underline text-sm">Voltar ao Início</Link>
      </div>
    </div>
  );
}
