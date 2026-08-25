import React from 'react';
import { Calendar, Clock, MapPin, Heart, ExternalLink, Navigation } from 'lucide-react';
import { Link } from 'react-router-dom';

export function LandingPage() {
  const googleMapsUrl = "https://www.google.com.br/maps/place/Projeto+Ref%C3%BAgio+Crist%C3%A3o/@-27.7465925,-48.629668,17z/data=!3m1!4b1!4m6!3m5!1s0x95272f84c204dc7f:0x863c8b531406f440!8m2!3d-27.7465925!4d-48.6270931!16s%2Fg%2F11q96cqy6c";
  const wazeUrl = "https://www.waze.com/ul?ll=-27.7465925,-48.6270931&navigate=yes";

  return (
    <div className="min-h-screen bg-[#FFF8F3] font-sans text-[#4A4D3C] selection:bg-[#D45C6A]/20 overflow-x-hidden">
      
      {/* HERO SECTION - FLYER THEME */}
      <section className="relative min-h-[100vh] flex flex-col items-center justify-center gap-8 sm:gap-12 py-12 px-4 sm:px-6 overflow-hidden">
        {/* Background Image Overlay matching exact flyer theme */}
        <div 
          className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1605528017351-8635bb3d6a3a?q=80&w=1171&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')" }}
        >
          {/* Soft warm gradient overlay for perfect text legibility */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#FFF8F3]/55 via-[#FFF8F3]/25 to-[#FFF8F3]/80"></div>
        </div>

        <div className="relative z-10 text-center flex flex-col items-center max-w-4xl mx-auto w-full pt-2 sm:pt-6">
          
          <div className="inline-flex items-center gap-2 bg-white/95 backdrop-blur-md px-4 py-1.5 rounded-full border border-[#F0DED5] shadow-sm mb-4 sm:mb-8">
            <span className="w-2 h-2 rounded-full bg-[#D45C6A] animate-pulse"></span>
            <span className="text-[#545743] font-semibold text-xs sm:text-sm tracking-widest uppercase">
              17 de outubro – 19h30
            </span>
          </div>

          <div className="flex flex-col items-center justify-center mb-6 sm:mb-8 relative w-full">
            <div className="flex items-center justify-center gap-3 sm:gap-6 leading-none">
              <span className="text-[#545743] font-serif text-2xl sm:text-5xl md:text-6xl tracking-widest">AS</span>
              <span 
                className="text-[#D45C6A] italic leading-none font-serif drop-shadow-sm select-none"
                style={{ fontSize: 'clamp(4.5rem, 16vw, 13rem)', lineHeight: '0.8' }}
              >
                4
              </span>
              <span className="text-[#545743] font-serif text-2xl sm:text-5xl md:text-6xl tracking-widest">ESTAÇÕES</span>
            </div>
            
            <div className="mt-1 sm:mt-2 text-center w-full flex justify-center">
              <span 
                className="text-[#545743] drop-shadow-sm select-none inline-block transform translate-x-10 sm:translate-x-24 md:translate-x-36"
                style={{ fontFamily: "'Great Vibes', cursive", fontSize: 'clamp(2.8rem, 7.5vw, 7rem)', lineHeight: '1' }}
              >
                de Deus
              </span>
            </div>
          </div>

          <p className="text-[#545743] font-semibold text-xs sm:text-sm tracking-[0.16em] max-w-xl mx-auto leading-relaxed mt-6 sm:mt-10 uppercase drop-shadow-sm px-2">
            Nem toda estação é para durar... <br className="hidden sm:block" />mas toda estação tem um propósito.
          </p>
        </div>

        <div className="relative z-10 w-full max-w-xs sm:max-w-md mx-auto px-4 mt-6 sm:mt-8">
          <Link 
            to="/inscricao"
            className="flex items-center justify-center bg-[#D45C6A] hover:bg-[#C04D5A] text-white py-4 px-8 rounded-full text-base sm:text-lg font-semibold transition-all shadow-xl hover:shadow-2xl hover:-translate-y-0.5 tracking-wider w-full text-center"
          >
            QUERO PARTICIPAR
          </Link>
        </div>
      </section>

      {/* INFORMAÇÕES */}
      <section className="py-14 sm:py-20 bg-white/90 backdrop-blur-sm border-y border-[#EBE5D9] shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8 text-center">
            <div className="flex flex-col items-center p-4 sm:p-5 rounded-2xl bg-[#FFF8F3]/70 border border-[#EBE5D9]/60 shadow-xs">
              <Calendar className="w-6 h-6 sm:w-8 sm:h-8 text-[#D45C6A] mb-2 sm:mb-3" />
              <h3 className="font-serif text-base sm:text-xl mb-1 text-[#545743]">Data</h3>
              <p className="text-xs sm:text-sm text-[#8C7A6B] font-medium">17 de Outubro, 2026</p>
            </div>
            <div className="flex flex-col items-center p-4 sm:p-5 rounded-2xl bg-[#FFF8F3]/70 border border-[#EBE5D9]/60 shadow-xs">
              <Clock className="w-6 h-6 sm:w-8 sm:h-8 text-[#D45C6A] mb-2 sm:mb-3" />
              <h3 className="font-serif text-base sm:text-xl mb-1 text-[#545743]">Horário</h3>
              <p className="text-xs sm:text-sm text-[#8C7A6B] font-medium">19:30</p>
            </div>
            <div className="flex flex-col items-center p-4 sm:p-5 rounded-2xl bg-[#FFF8F3]/70 border border-[#EBE5D9]/60 shadow-xs">
              <MapPin className="w-6 h-6 sm:w-8 sm:h-8 text-[#D45C6A] mb-2 sm:mb-3" />
              <h3 className="font-serif text-base sm:text-xl mb-1 text-[#545743]">Local</h3>
              <p className="text-xs sm:text-sm text-[#8C7A6B] font-medium">Projeto Refúgio Cristão</p>
            </div>
            <div className="flex flex-col items-center p-4 sm:p-5 rounded-2xl bg-[#FFF8F3]/70 border border-[#EBE5D9]/60 shadow-xs">
              <Heart className="w-6 h-6 sm:w-8 sm:h-8 text-[#D45C6A] mb-2 sm:mb-3" />
              <h3 className="font-serif text-base sm:text-xl mb-1 text-[#545743]">Valor</h3>
              <p className="text-xs sm:text-sm text-[#8C7A6B] font-medium">R$ 50,00</p>
            </div>
          </div>
        </div>
      </section>

      {/* LOCALIZAÇÃO */}
      <section className="py-16 sm:py-24 bg-[#FFF8F3] px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl sm:text-4xl font-serif mb-3 text-[#545743]">Como Chegar</h2>
          <p className="text-xs sm:text-base text-[#8C7A6B] max-w-xl mx-auto mb-8 px-2">
            O evento será realizado no <strong>Projeto Refúgio Cristão</strong>. Confira o mapa e trace sua rota facilmente.
          </p>

          <div className="bg-white rounded-3xl border border-[#EBE5D9] shadow-md overflow-hidden text-left">
            {/* Mapa Interativo Google Maps */}
            <div className="w-full h-64 sm:h-96 bg-stone-100 relative">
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
            <div className="p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#D45C6A] shrink-0" />
                  <h4 className="font-serif text-lg sm:text-2xl font-bold text-[#545743]">
                    Projeto Refúgio Cristão
                  </h4>
                </div>
                <p className="text-xs sm:text-sm text-[#8C7A6B] pl-7">
                  Palhoça / Grande Florianópolis – Santa Catarina
                </p>
                <p className="text-[11px] text-[#A8988B] pl-7 font-mono">
                  Coordenadas: -27.74659, -48.62709
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#D45C6A] hover:bg-[#C04D5A] text-white px-6 py-3.5 rounded-full text-xs sm:text-sm font-semibold transition-all shadow-sm hover:shadow w-full sm:w-auto"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                </a>

                <a
                  href={wazeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-white hover:bg-stone-50 text-[#545743] border border-[#D4C3AF] px-6 py-3.5 rounded-full text-xs sm:text-sm font-semibold transition-all shadow-sm w-full sm:w-auto"
                >
                  <Navigation className="w-4 h-4 text-[#D45C6A]" />
                  <span>Waze</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#545743] py-10 px-4 text-center text-[#EBE5D9]">
        <p className="text-sm font-medium mb-1">Encontro de Mulheres - As 4 Estações © 2026</p>
        <p className="text-xs opacity-70 mb-4">Todos os direitos reservados.</p>
        <div>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-[#EBE5D9]/70 hover:text-white transition-colors underline underline-offset-4"
          >
            <span>Painel do Administrador & Credenciamento</span>
          </Link>
        </div>
      </footer>
    </div>
  );
}

