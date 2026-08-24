import React from 'react';
import { Calendar, Clock, MapPin, Heart, ExternalLink, Navigation } from 'lucide-react';
import { Link } from 'react-router-dom';

export function LandingPage() {
  const googleMapsUrl = "https://www.google.com.br/maps/place/Projeto+Ref%C3%BAgio+Crist%C3%A3o/@-27.7465925,-48.629668,17z/data=!3m1!4b1!4m6!3m5!1s0x95272f84c204dc7f:0x863c8b531406f440!8m2!3d-27.7465925!4d-48.6270931!16s%2Fg%2F11q96cqy6c";
  const wazeUrl = "https://www.waze.com/ul?ll=-27.7465925,-48.6270931&navigate=yes";

  return (
    <div className="min-h-screen bg-[#FDF9F3] font-sans text-[#545743]">
      
      {/* HERO SECTION */}
      <section className="relative min-h-[90vh] flex flex-col items-center justify-center pt-24 pb-20 px-4 overflow-hidden">
        {/* Background Image Overlay */}
        <div 
          className="absolute inset-0 z-0 bg-cover bg-center"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1522748906645-95d8adfd52c7?auto=format&fit=crop&w=2000&q=80')" }}
        >
          {/* Warm sunset/cream gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#FDF9F3]/60 via-[#FDF9F3]/30 to-[#FDF9F3]"></div>
        </div>

        <div className="relative z-10 text-center flex flex-col items-center max-w-4xl mx-auto w-full">
          
          <p className="text-[#545743] font-bold text-sm md:text-lg tracking-widest uppercase mb-16 md:mb-24 drop-shadow-sm">
            17 de outubro – 19h30
          </p>

          <div className="flex flex-col items-center justify-center mb-8 relative w-full">
            <div className="flex items-center justify-center gap-3 md:gap-6 leading-none">
              <span className="text-[#545743] font-serif text-3xl md:text-6xl tracking-widest mt-4 md:mt-8">AS</span>
              <span 
                className="text-[#D45C6A] italic leading-none font-serif drop-shadow-md"
                style={{ fontSize: 'clamp(8rem, 25vw, 18rem)', lineHeight: '0.75' }}
              >
                4
              </span>
              <span className="text-[#545743] font-serif text-3xl md:text-6xl tracking-widest mt-4 md:mt-8">ESTAÇÕES</span>
            </div>
            
            <span 
              className="text-[#545743] absolute -bottom-10 md:-bottom-20 ml-24 md:ml-48 drop-shadow-sm"
              style={{ fontFamily: "'Great Vibes', cursive", fontSize: 'clamp(4rem, 12vw, 8rem)', lineHeight: '1' }}
            >
              de Deus
            </span>
          </div>

          <p className="text-[#545743] font-bold text-[10px] md:text-sm tracking-[0.2em] max-w-2xl mx-auto leading-loose mt-24 md:mt-32 uppercase drop-shadow-sm">
            Nem toda estação é para durar... <br className="hidden md:block" />mas toda estação tem um propósito.
          </p>

          <Link 
            to="/inscricao"
            className="mt-12 md:mt-16 bg-[#D45C6A] text-white px-10 py-4 rounded-full text-base md:text-lg font-medium hover:bg-[#C04D5A] transition-all shadow-xl hover:-translate-y-1 tracking-wider"
          >
            QUERO PARTICIPAR
          </Link>
        </div>
      </section>

      {/* INFORMAÇÕES */}
      <section className="py-20 bg-white border-y border-[#EBE5D9]">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div className="flex flex-col items-center">
              <Calendar className="w-8 h-8 text-[#D45C6A] mb-4" />
              <h3 className="font-serif text-xl mb-1 text-[#545743]">Data</h3>
              <p className="text-[#8C7A6B]">17 de Outubro, 2026</p>
            </div>
            <div className="flex flex-col items-center">
              <Clock className="w-8 h-8 text-[#D45C6A] mb-4" />
              <h3 className="font-serif text-xl mb-1 text-[#545743]">Horário</h3>
              <p className="text-[#8C7A6B]">19:30</p>
            </div>
            <div className="flex flex-col items-center">
              <MapPin className="w-8 h-8 text-[#D45C6A] mb-4" />
              <h3 className="font-serif text-xl mb-1 text-[#545743]">Local</h3>
              <p className="text-[#8C7A6B]">Projeto Refúgio Cristão</p>
            </div>
            <div className="flex flex-col items-center">
              <Heart className="w-8 h-8 text-[#D45C6A] mb-4" />
              <h3 className="font-serif text-xl mb-1 text-[#545743]">Valor</h3>
              <p className="text-[#8C7A6B]">R$ 45,00</p>
            </div>
          </div>
        </div>
      </section>

      {/* LOCALIZAÇÃO */}
      <section className="py-24 bg-[#FDF9F3] px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-serif mb-4 text-[#545743]">Como Chegar</h2>
          <p className="text-sm md:text-base text-[#8C7A6B] max-w-xl mx-auto mb-10">
            O evento será realizado no <strong>Projeto Refúgio Cristão</strong>. Confira o mapa e trace sua rota facilmente.
          </p>

          <div className="bg-white rounded-3xl border border-[#EBE5D9] shadow-sm overflow-hidden text-left">
            {/* Mapa Interativo Google Maps */}
            <div className="w-full h-80 md:h-96 bg-stone-100 relative">
              <iframe
                title="Mapa de Localização - Projeto Refúgio Cristão"
                src="https://maps.google.com/maps?q=-27.7465925,-48.6270931&hl=pt-BR&z=16&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen={true}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full"
              ></iframe>
            </div>

            {/* Detalhes e Botões de Rota */}
            <div className="p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#D45C6A] shrink-0" />
                  <h4 className="font-serif text-xl md:text-2xl font-bold text-[#545743]">
                    Projeto Refúgio Cristão
                  </h4>
                </div>
                <p className="text-sm text-[#8C7A6B] pl-7">
                  Palhoça / Grande Florianópolis – Santa Catarina
                </p>
                <p className="text-xs text-[#A8988B] pl-7 font-mono">
                  Coordenadas: -27.74659, -48.62709
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#545743] hover:bg-[#3E4031] text-white px-6 py-3.5 rounded-full text-xs md:text-sm font-semibold transition-all shadow-sm hover:shadow"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Abrir no Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                </a>

                <a
                  href={wazeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-white hover:bg-stone-50 text-[#545743] border border-[#D4C3AF] px-6 py-3.5 rounded-full text-xs md:text-sm font-semibold transition-all shadow-sm"
                >
                  <Navigation className="w-4 h-4 text-[#D45C6A]" />
                  <span>Navegar via Waze</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#545743] py-12 text-center text-[#EBE5D9]">
        <p className="mb-2">Encontro de Mulheres - As 4 Estações © 2026</p>
        <p className="text-sm opacity-70">Todos os direitos reservados.</p>
      </footer>
    </div>
  );
}
