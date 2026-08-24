import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Camera,
  CameraOff,
  SwitchCamera,
  Upload,
  Keyboard,
  Sparkles,
  User,
  Ticket,
  Clock,
  Volume2,
  VolumeX,
  RotateCcw
} from 'lucide-react';
import { playScanSound } from '../../lib/audioFeedback';

interface ScannedHistoryItem {
  id: string;
  name: string;
  code: string;
  ticketNumber?: string;
  time: string;
  status: 'SUCCESS' | 'DUPLICATE' | 'INVALID';
}

export function Checkin() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || '';

  const [manualCode, setManualCode] = useState(initialCode);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'warning' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [participantInfo, setParticipantInfo] = useState<any>(null);
  const [history, setHistory] = useState<ScannedHistoryItem[]>([]);

  // Camera state
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeTab, setActiveTab] = useState<'camera' | 'upload' | 'manual'>('camera');

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const isProcessingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Inicializa a lista de câmeras
  useEffect(() => {
    let isMounted = true;

    async function initCameras() {
      try {
        const devices = await Html5Qrcode.getCameras();
        if (devices && devices.length > 0 && isMounted) {
          setCameras(devices);
          // Prefere a câmera traseira (environment) se disponível
          const backCamera = devices.find(d => 
            d.label.toLowerCase().includes('back') || 
            d.label.toLowerCase().includes('traseira') ||
            d.label.toLowerCase().includes('environment')
          );
          setSelectedCameraId(backCamera ? backCamera.id : devices[0].id);
        }
      } catch (err: any) {
        console.warn('Não foi possível listar as câmeras imediatamente:', err);
      }
    }

    initCameras();

    return () => {
      isMounted = false;
    };
  }, []);

  // Se houver código na URL (ex: acessado por link direto de QR), valida imediatamente
  useEffect(() => {
    if (initialCode) {
      handleValidateCode(initialCode);
    }
  }, [initialCode]);

  // Inicia ou reinicia o scanner de câmera
  const startScanner = async (cameraId?: string) => {
    setCameraError(null);

    // Se já estiver rodando, para antes de reiniciar
    if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
      try {
        await html5QrCodeRef.current.stop();
      } catch (e) {}
    }

    try {
      const scanner = new Html5Qrcode('qr-reader-viewfinder');
      html5QrCodeRef.current = scanner;

      const targetCamera = cameraId || selectedCameraId;
      const cameraConfig = targetCamera 
        ? { deviceId: { exact: targetCamera } }
        : { facingMode: 'environment' };

      await scanner.start(
        cameraConfig,
        {
          fps: 15,
          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
            const size = Math.floor(minEdge * 0.72);
            return { width: Math.max(size, 200), height: Math.max(size, 200) };
          },
          aspectRatio: 1.0
        },
        (decodedText) => {
          if (!isProcessingRef.current) {
            handleValidateCode(decodedText);
          }
        },
        () => {
          // Ignora erros contínuos de frame vazio
        }
      );

      setIsCameraActive(true);
    } catch (err: any) {
      console.error('Erro ao iniciar câmera:', err);
      setIsCameraActive(false);
      setCameraError(
        err?.message?.includes('Permission') || err?.name === 'NotAllowedError'
          ? 'Permissão de acesso à câmera negada. Permita o uso da câmera nas configurações do navegador.'
          : 'Não foi possível conectar à câmera. Você pode usar o leitor por imagem ou código manual.'
      );
    }
  };

  // Para a câmera com segurança
  const stopScanner = async () => {
    if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
      try {
        await html5QrCodeRef.current.stop();
      } catch (e) {}
    }
    setIsCameraActive(false);
  };

  // Inicia automaticamente o scanner quando estiver na aba 'camera'
  useEffect(() => {
    if (activeTab === 'camera' && selectedCameraId) {
      startScanner(selectedCameraId);
    } else {
      stopScanner();
    }

    return () => {
      stopScanner();
    };
  }, [activeTab, selectedCameraId]);

  // Alterna entre câmeras disponíveis
  const handleSwitchCamera = () => {
    if (cameras.length <= 1) return;
    const currentIndex = cameras.findIndex(c => c.id === selectedCameraId);
    const nextIndex = (currentIndex + 1) % cameras.length;
    setSelectedCameraId(cameras[nextIndex].id);
  };

  // Validação do código escaneado ou digitado
  const handleValidateCode = async (rawCode: string) => {
    if (!rawCode || isProcessingRef.current) return;

    isProcessingRef.current = true;
    setStatus('loading');
    setParticipantInfo(null);
    setManualCode('');
    setSearchParams({});

    // Extrai o código caso o QR Code contenha a URL completa
    let finalCode = rawCode.trim();
    if (finalCode.includes('?code=')) {
      finalCode = new URLSearchParams(finalCode.split('?')[1]).get('code') || finalCode;
    } else if (finalCode.includes('/ingresso/')) {
      finalCode = finalCode.split('/ingresso/')[1].split('?')[0];
    }

    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch(`/api/admin-data/checkin/${encodeURIComponent(finalCode)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.error && data.error.includes('já realizado')) {
          setStatus('warning');
          setMessage(data.error);
          if (soundEnabled) playScanSound('warning');
          setHistory(prev => [
            {
              id: Math.random().toString(),
              name: 'Ingresso Repetido',
              code: finalCode,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              status: 'DUPLICATE'
            },
            ...prev.slice(0, 7)
          ]);
        } else {
          setStatus('error');
          setMessage(data.error || 'Ingresso inválido ou pagamento pendente.');
          if (soundEnabled) playScanSound('error');
          setHistory(prev => [
            {
              id: Math.random().toString(),
              name: 'Não Autorizado',
              code: finalCode,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              status: 'INVALID'
            },
            ...prev.slice(0, 7)
          ]);
        }
        return;
      }

      // Sucesso total
      setStatus('success');
      setMessage('Check-in confirmado com sucesso!');
      setParticipantInfo(data.participant);
      if (soundEnabled) playScanSound('success');

      setHistory(prev => [
        {
          id: data.participant.id || Math.random().toString(),
          name: data.participant.full_name,
          code: data.participant.ticket_code,
          ticketNumber: data.participant.ticket_number,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: 'SUCCESS'
        },
        ...prev.slice(0, 7)
      ]);

    } catch (err: any) {
      setStatus('error');
      setMessage(err?.message || 'Erro ao conectar ao servidor para validar ingresso.');
      if (soundEnabled) playScanSound('error');
    } finally {
      // Libera para próximo scan após intervalo
      setTimeout(() => {
        isProcessingRef.current = false;
      }, 2500);
    }
  };

  // Upload de imagem contendo QR Code
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatus('loading');
    try {
      const scanner = html5QrCodeRef.current || new Html5Qrcode('qr-reader-viewfinder');
      html5QrCodeRef.current = scanner;
      const decodedResult = await scanner.scanFile(file, true);
      handleValidateCode(decodedResult);
    } catch (err: any) {
      setStatus('error');
      setMessage('Não foi possível identificar um QR Code válido na imagem enviada.');
      if (soundEnabled) playScanSound('error');
      isProcessingRef.current = false;
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleResetStatus = () => {
    setStatus('idle');
    setParticipantInfo(null);
    setMessage('');
    isProcessingRef.current = false;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif text-[#545743]">Scanner de QR Code</h1>
          <p className="text-sm text-[#8C7A6B] mt-1">
            Aponte a câmera para o Cartão de Ingresso para validar a entrada em tempo real.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              soundEnabled
                ? 'bg-white border-[#EBE5D9] text-[#545743] hover:bg-stone-50'
                : 'bg-stone-100 border-stone-200 text-[#8C7A6B]'
            }`}
            title={soundEnabled ? 'Silenciar som do scanner' : 'Ativar som do scanner'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Som Ativo' : 'Mudo'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Scanner Col (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Mode Tabs */}
          <div className="flex bg-[#EFE9DF] p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('camera')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === 'camera'
                  ? 'bg-white text-[#545743] shadow-sm'
                  : 'text-[#8C7A6B] hover:text-[#545743]'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Câmera ao Vivo</span>
            </button>
            <button
              onClick={() => setActiveTab('upload')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === 'upload'
                  ? 'bg-white text-[#545743] shadow-sm'
                  : 'text-[#8C7A6B] hover:text-[#545743]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Enviar Imagem</span>
            </button>
            <button
              onClick={() => setActiveTab('manual')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === 'manual'
                  ? 'bg-white text-[#545743] shadow-sm'
                  : 'text-[#8C7A6B] hover:text-[#545743]'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Digitar Código</span>
            </button>
          </div>

          {/* Camera Viewfinder */}
          {activeTab === 'camera' && (
            <div className="bg-white p-4 rounded-2xl border border-[#EBE5D9] shadow-sm space-y-3">
              <div className="relative w-full aspect-square max-h-[420px] bg-black rounded-xl overflow-hidden flex items-center justify-center">
                
                {/* HTML5 QR Container */}
                <div id="qr-reader-viewfinder" className="w-full h-full"></div>

                {/* Laser & Visual Frame Overlay (quando ativo) */}
                {isCameraActive && (
                  <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                    {/* Viewfinder Target Frame */}
                    <div className="relative w-64 h-64 border-2 border-emerald-400/60 rounded-2xl">
                      {/* Corner Accents */}
                      <span className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg"></span>
                      <span className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg"></span>
                      <span className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg"></span>
                      <span className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-lg"></span>

                      {/* Animated Laser Line */}
                      <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_rgba(52,211,153,0.9)] animate-scan-laser"></div>
                    </div>

                    <p className="mt-4 text-xs font-medium text-white/90 bg-black/60 px-3 py-1 rounded-full backdrop-blur-sm">
                      Posicione o QR Code dentro do quadrado
                    </p>
                  </div>
                )}

                {/* Estado Desligado ou Erro */}
                {!isCameraActive && (
                  <div className="absolute inset-0 bg-stone-900 flex flex-col items-center justify-center p-6 text-center text-white">
                    {cameraError ? (
                      <>
                        <AlertCircle className="w-12 h-12 text-amber-400 mb-3" />
                        <p className="text-sm font-medium mb-4 max-w-xs">{cameraError}</p>
                        <button
                          onClick={() => startScanner()}
                          className="px-5 py-2 rounded-xl bg-[#545743] hover:bg-[#3E4031] text-white text-xs font-medium transition-colors cursor-pointer"
                        >
                          Tentar Novamente
                        </button>
                      </>
                    ) : (
                      <>
                        <CameraOff className="w-12 h-12 text-stone-500 mb-3" />
                        <p className="text-sm text-stone-300 mb-4">Câmera em espera</p>
                        <button
                          onClick={() => startScanner()}
                          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2"
                        >
                          <Camera className="w-4 h-4" />
                          <span>Ativar Câmera do Scanner</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Camera Controls Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  {cameras.length > 1 && (
                    <button
                      onClick={handleSwitchCamera}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[#FDF9F3] border border-[#EBE5D9] text-[#545743] hover:bg-stone-100 transition-colors cursor-pointer"
                      title="Alternar entre câmeras frontal e traseira"
                    >
                      <SwitchCamera className="w-4 h-4 text-[#8C7A6B]" />
                      <span>Trocar Câmera</span>
                    </button>
                  )}

                  {isCameraActive ? (
                    <button
                      onClick={stopScanner}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors cursor-pointer"
                    >
                      <CameraOff className="w-4 h-4" />
                      <span>Pausar Câmera</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => startScanner()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Reativar Câmera</span>
                    </button>
                  )}
                </div>

                <div className="text-xs text-[#8C7A6B]">
                  {isCameraActive ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      Scanner em Execução
                    </span>
                  ) : (
                    <span>Scanner pausado</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Upload Image Tab */}
          {activeTab === 'upload' && (
            <div className="bg-white p-8 rounded-2xl border border-[#EBE5D9] shadow-sm text-center">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
                id="qr-file-input"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[#D4C3AF] hover:border-[#545743] rounded-2xl p-8 transition-colors cursor-pointer bg-[#FDF9F3]"
              >
                <div className="w-14 h-14 rounded-2xl bg-white border border-[#EBE5D9] mx-auto flex items-center justify-center text-[#545743] mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-semibold text-[#545743] mb-1">Selecione uma foto ou print do QR Code</h3>
                <p className="text-xs text-[#8C7A6B] max-w-sm mx-auto mb-4">
                  Carregue a imagem do cartão ou ingresso para validação automática.
                </p>
                <button
                  type="button"
                  className="px-5 py-2 rounded-xl bg-[#545743] text-white text-xs font-medium shadow-sm hover:bg-[#3E4031] transition-colors"
                >
                  Procurar Imagem no Dispositivo
                </button>
              </div>
            </div>
          )}

          {/* Manual Code Input Tab */}
          {activeTab === 'manual' && (
            <div className="bg-white p-6 rounded-2xl border border-[#EBE5D9] shadow-sm">
              <h3 className="text-sm font-semibold text-[#545743] mb-2">Digitação Manual do Código</h3>
              <p className="text-xs text-[#8C7A6B] mb-4">
                Digite o código que aparece no Cartão do Ingresso (exemplo: <span className="font-mono font-bold text-[#545743]">EVT-XXXXXX</span>).
              </p>
              
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  handleValidateCode(manualCode);
                }}
                className="flex gap-3"
              >
                <input
                  type="text"
                  value={manualCode}
                  onChange={e => setManualCode(e.target.value)}
                  placeholder="EVT-A1B2C3D"
                  className="flex-1 px-4 py-3 bg-[#FDF9F3] border border-[#EBE5D9] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#545743] font-mono text-sm uppercase text-[#545743] font-semibold tracking-wider"
                />
                <button
                  type="submit"
                  disabled={status === 'loading' || !manualCode.trim()}
                  className="bg-[#545743] hover:bg-[#3E4031] text-white px-6 py-3 rounded-xl font-medium transition-colors text-sm cursor-pointer disabled:opacity-50"
                >
                  Validar
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Status & Results Col (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Active Result Card */}
          <div className="min-h-[300px]">
            {status === 'idle' && (
              <div className="h-full bg-white p-8 rounded-2xl border border-[#EBE5D9] shadow-sm flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 rounded-2xl bg-[#FDF9F3] border border-[#EBE5D9] flex items-center justify-center text-[#8C7A6B] mb-4">
                  <Sparkles className="w-8 h-8 text-[#D4C3AF]" />
                </div>
                <h3 className="text-base font-serif font-semibold text-[#545743] mb-1">Pronto para Escanear</h3>
                <p className="text-xs text-[#8C7A6B] max-w-xs">
                  Aponte a câmera para o QR Code do cartão do participante para validar o credenciamento imediatamente.
                </p>
              </div>
            )}

            {status === 'loading' && (
              <div className="h-full bg-white p-8 rounded-2xl border border-[#EBE5D9] shadow-sm flex flex-col items-center justify-center text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-3 border-[#545743] border-t-transparent mb-4"></div>
                <h3 className="text-base font-serif font-medium text-[#545743] mb-1">Validando Ingresso...</h3>
                <p className="text-xs text-[#8C7A6B]">Consultando banco de dados</p>
              </div>
            )}

            {status === 'success' && participantInfo && (
              <div className="bg-white rounded-2xl border-2 border-emerald-500 shadow-md p-6 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                      Entrada Liberada
                    </span>
                    <h2 className="text-xl font-serif font-bold text-[#545743] mt-0.5">Check-in Confirmado</h2>
                  </div>
                </div>

                <div className="bg-[#FDF9F3] p-4 rounded-xl border border-[#EBE5D9] space-y-3">
                  <div>
                    <span className="text-[10px] font-bold text-[#8C7A6B] uppercase tracking-wider">Participante</span>
                    <p className="text-base font-bold text-[#545743]">{participantInfo.full_name}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EBE5D9]/60 text-xs">
                    <div>
                      <span className="text-[#8C7A6B]">Nº Ingresso:</span>
                      <p className="font-bold text-[#545743]">{participantInfo.ticket_number ? `Nº ${participantInfo.ticket_number}` : '-'}</p>
                    </div>
                    <div>
                      <span className="text-[#8C7A6B]">Código:</span>
                      <p className="font-mono font-bold text-[#545743]">{participantInfo.ticket_code}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-[#8C7A6B] pt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-emerald-600" />
                    {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <button
                    onClick={handleResetStatus}
                    className="text-xs font-semibold text-[#545743] hover:underline cursor-pointer"
                  >
                    Próximo Scan →
                  </button>
                </div>
              </div>
            )}

            {status === 'warning' && (
              <div className="bg-white rounded-2xl border-2 border-amber-400 shadow-md p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                      Atenção
                    </span>
                    <h2 className="text-lg font-serif font-bold text-[#545743] mt-0.5">Ingresso Já Utilizado</h2>
                  </div>
                </div>

                <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-200/60 text-xs text-amber-900 leading-relaxed">
                  {message}
                </div>

                <button
                  onClick={handleResetStatus}
                  className="w-full py-2.5 rounded-xl bg-[#545743] text-white text-xs font-medium hover:bg-[#3E4031] transition-colors cursor-pointer"
                >
                  Tentar Outro Ingresso
                </button>
              </div>
            )}

            {status === 'error' && (
              <div className="bg-white rounded-2xl border-2 border-red-400 shadow-md p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                    <XCircle className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 bg-red-50 px-2 py-0.5 rounded-md">
                      Não Autorizado
                    </span>
                    <h2 className="text-lg font-serif font-bold text-[#545743] mt-0.5">Ingresso Inválido</h2>
                  </div>
                </div>

                <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-xs text-red-800 leading-relaxed">
                  {message}
                </div>

                <button
                  onClick={handleResetStatus}
                  className="w-full py-2.5 rounded-xl bg-[#545743] text-white text-xs font-medium hover:bg-[#3E4031] transition-colors cursor-pointer"
                >
                  Escanear Novamente
                </button>
              </div>
            )}
          </div>

          {/* Recent Scans Session History */}
          {history.length > 0 && (
            <div className="bg-white p-5 rounded-2xl border border-[#EBE5D9] shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#545743] uppercase tracking-wider">Histórico Recente da Sessão</h3>
                <span className="text-[11px] text-[#8C7A6B]">{history.length} leituras</span>
              </div>

              <div className="divide-y divide-[#EBE5D9] max-h-56 overflow-y-auto">
                {history.map(item => (
                  <div key={item.id} className="py-2 flex items-center justify-between text-xs">
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold text-[#545743] truncate">{item.name}</p>
                      <p className="font-mono text-[10px] text-[#8C7A6B]">{item.code}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-[#8C7A6B]">{item.time}</span>
                      {item.status === 'SUCCESS' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          OK
                        </span>
                      )}
                      {item.status === 'DUPLICATE' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                          Repetido
                        </span>
                      )}
                      {item.status === 'INVALID' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                          Erro
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
