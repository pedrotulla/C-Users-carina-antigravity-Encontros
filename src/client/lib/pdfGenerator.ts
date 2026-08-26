import jsPDF from 'jspdf';
import QRCode from 'qrcode';

export interface TicketCardData {
  full_name: string;
  ticket_number?: string;
  ticket_code: string;
}

export async function generateTicketPdf(data: TicketCardData) {
  // Tamanho do Cartão: 100mm de largura x 150mm de altura (Cartão / Credencial VIP)
  const cardWidth = 100;
  const cardHeight = 150;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [cardWidth, cardHeight]
  });

  // Fundo Nobre do Cartão (#FDF9F3)
  doc.setFillColor(253, 249, 243);
  doc.rect(0, 0, cardWidth, cardHeight, 'F');

  // Moldura Externa Fina
  doc.setDrawColor(212, 195, 175); // #D4C3AF tom suave
  doc.setLineWidth(0.6);
  doc.roundedRect(4, 4, cardWidth - 8, cardHeight - 8, 4, 4, 'D');

  // Moldura Interna Delicada
  doc.setDrawColor(235, 229, 217);
  doc.setLineWidth(0.3);
  doc.roundedRect(6, 6, cardWidth - 12, cardHeight - 12, 3, 3, 'D');

  // Header do Cartão (#545743)
  doc.setFillColor(84, 87, 67);
  doc.roundedRect(7, 7, cardWidth - 14, 28, 3, 3, 'F');

  // Detalhe Dourado/Rosa no Header
  doc.setTextColor(212, 92, 106); // #D45C6A
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text('INGRESSO OFICIAL', cardWidth / 2, 14, { align: 'center' });

  doc.setTextColor(253, 249, 243);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('Encontro de Mulheres', cardWidth / 2, 22, { align: 'center' });

  doc.setTextColor(230, 222, 210);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('As 4 Estações de Deus', cardWidth / 2, 29, { align: 'center' });

  // Nome do Cliente (Participante) em Destaque Central
  const nameY = 47;
  doc.setTextColor(140, 122, 107);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text('PARTICIPANTE', cardWidth / 2, nameY, { align: 'center' });

  doc.setTextColor(84, 87, 67);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  
  // Trata quebra de linha se o nome for muito longo
  const nameLines = doc.splitTextToSize(data.full_name.toUpperCase(), cardWidth - 20);
  doc.text(nameLines, cardWidth / 2, nameY + 6, { align: 'center' });

  // QR Code de Entrada
  try {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const qrPayload = `${origin}/admin/checkin?code=${data.ticket_code}`;
    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 320,
      margin: 1,
      color: {
        dark: '#545743',
        light: '#FFFFFF'
      }
    });

    const qrSize = 48;
    const qrX = (cardWidth - qrSize) / 2;
    const qrY = 66;

    // Fundo branco suave para o QR Code
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4, 3, 3, 'F');
    doc.setDrawColor(235, 229, 217);
    doc.setLineWidth(0.4);
    doc.roundedRect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4, 3, 3, 'D');

    doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
  } catch (err) {
    console.error('Erro ao renderizar QR Code no PDF:', err);
  }

  // Linha tracejada suave
  doc.setDrawColor(212, 195, 175);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.line(12, 124, cardWidth - 12, 124);
  doc.setLineDashPattern([], 0);

  // Número e Código do Ingresso (Apenas Cliente, QR Code e Número)
  const ticketNumberText = data.ticket_number ? `Nº ${data.ticket_number}` : 'Nº 0001';
  
  doc.setTextColor(84, 87, 67);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(ticketNumberText, cardWidth / 2, 132, { align: 'center' });

  doc.setTextColor(140, 122, 107);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(data.ticket_code, cardWidth / 2, 138, { align: 'center' });

  // Nome do arquivo gerado
  const cleanName = data.full_name.trim().replace(/\s+/g, '_');
  const filename = `Cartao-Ingresso-${data.ticket_code}-${cleanName}.pdf`;
  doc.save(filename);
}
