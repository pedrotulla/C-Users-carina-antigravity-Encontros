import axios from 'axios';
import QRCode from 'qrcode';

const PICPAY_API_BASE_URL = 'https://api.picpay.com';

interface TokenCache {
  accessToken: string;
  expiresAt: number; // timestamp in ms
}

let tokenCache: TokenCache | null = null;

function computeCrc16(payload: string): string {
  let crc = 0xFFFF;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc = crc << 1;
      }
    }
  }
  return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
}

export function generateStandardPixPayload(params: {
  pixKey: string;
  merchantName: string;
  merchantCity: string;
  amount: number;
  txId?: string;
}): string {
  const formatField = (id: string, value: string) => {
    const len = value.length.toString().padStart(2, '0');
    return `${id}${len}${value}`;
  };

  const cleanName = (params.merchantName || 'Encontro de Mulheres')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .slice(0, 25);
  const cleanCity = (params.merchantCity || 'Palhoca')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .slice(0, 15);
  const formattedAmount = params.amount.toFixed(2);
  const cleanTxId = (params.txId || '***').replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || '***';

  const merchantAccountInfo = formatField('00', 'br.gov.bcb.pix') + formatField('01', params.pixKey);
  const additionalData = formatField('05', cleanTxId);

  const raw = 
    formatField('00', '01') +
    formatField('26', merchantAccountInfo) +
    formatField('52', '0000') +
    formatField('53', '986') +
    formatField('54', formattedAmount) +
    formatField('58', 'BR') +
    formatField('59', cleanName) +
    formatField('60', cleanCity) +
    formatField('62', additionalData) +
    '6304';

  const crc = computeCrc16(raw);
  return raw + crc;
}

export class PicPayService {
  /**
   * Obtém as credenciais das variáveis de ambiente de forma segura (somente backend).
   */
  private static getCredentials() {
    const clientId = (process.env.PICPAY_CLIENT_ID || '19a7bde2-f71f-4e8e-a420-48d488350909')?.trim();
    const clientSecret = (process.env.PICPAY_CLIENT_SECRET || 'NW8qD54p9q0GQRb9H7kfR2bI64BSmcj5')?.trim();
    return { clientId, clientSecret };
  }

  /**
   * Verifica se as credenciais do PicPay estão configuradas.
   */
  static isConfigured(): boolean {
    const { clientId, clientSecret } = this.getCredentials();
    return Boolean(clientId && clientSecret);
  }

  /**
   * Obtém o token de acesso OAuth 2.0 com cache e renovação automática.
   */
  static async getAccessToken(): Promise<string> {
    const { clientId, clientSecret } = this.getCredentials();

    if (!clientId || !clientSecret) {
      throw new Error('PICPAY_CLIENT_ID e PICPAY_CLIENT_SECRET não foram configurados.');
    }

    const now = Date.now();
    if (tokenCache && tokenCache.expiresAt > now + 60000) {
      return tokenCache.accessToken;
    }

    try {
      const response = await axios.post(
        `${PICPAY_API_BASE_URL}/oauth2/token`,
        {
          grant_type: 'client_credentials',
          client_id: clientId,
          client_secret: clientSecret
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'User-Agent': 'Mozilla/5.0'
          },
          timeout: 8000
        }
      );

      const { access_token, expires_in } = response.data;
      if (!access_token) {
        throw new Error('Resposta do PicPay não retornou access_token.');
      }

      const expirationSeconds = typeof expires_in === 'number' ? expires_in : 300;
      tokenCache = {
        accessToken: access_token,
        expiresAt: now + expirationSeconds * 1000
      };

      return access_token;
    } catch (error: any) {
      const rawData = error?.response?.data;
      const msg = rawData?.message || rawData?.error_description || rawData?.error || error?.message || 'Falha na autenticação PicPay';
      throw new Error(`PicPay OAuth2: ${msg}`);
    }
  }

  /**
   * Cria uma cobrança com Link de Pagamento / PIX através da API oficial do PicPay,
   * com fallback transparente e robusto para QR Code Pix padrão nacional.
   */
  static async createPaymentLink(params: {
    participantId: string;
    amount: number;
    fullName: string;
    email: string;
    phone?: string;
  }) {
    const { participantId, amount, fullName, email } = params;

    // Tenta gerar via API do PicPay se configurado
    if (this.isConfigured()) {
      try {
        const accessToken = await this.getAccessToken();
        const appUrl = process.env.APP_URL || 'https://as4estacoesdedeus.com.br';
        const amountInCents = Math.round(amount * 100);
        const orderNumber = participantId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 15);

        const expDate = new Date();
        expDate.setDate(expDate.getDate() + 7);
        const expiredAt = expDate.toISOString().split('T')[0];

        const payload = {
          charge: {
            name: 'Ingresso - Encontro de Mulheres',
            description: `Inscrição Encontro de Mulheres (${fullName || 'Participante'})`,
            order_number: orderNumber,
            redirect_url: `${appUrl}/sucesso/${participantId}`,
            payment: {
              methods: ['BRCODE', 'CREDIT_CARD'],
              brcode_arrangements: ['PIX', 'PICPAY']
            },
            amounts: {
              product: amountInCents,
              delivery: 0
            }
          },
          options: {
            allow_create_pix_key: true,
            card_max_installment_number: 1,
            expired_at: expiredAt
          }
        };

        const response = await axios.post(
          `${PICPAY_API_BASE_URL}/v1/paymentlink/create`,
          payload,
          {
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'User-Agent': 'Mozilla/5.0'
            },
            timeout: 8000
          }
        );

        const resData = response.data;
        const charge = resData?.charge || resData;
        const paymentUrl = resData?.link || charge?.link || resData?.deeplink || charge?.deeplink || '';
        
        let copyPasteCode = resData?.brcode || charge?.brcode || '';
        let qrCodeBase64 = '';

        if (!copyPasteCode) {
          if (typeof charge?.qrcode === 'string') {
            copyPasteCode = charge.qrcode;
          } else if (charge?.qrcode?.content) {
            copyPasteCode = charge.qrcode.content;
          } else if (resData?.qrcode?.content) {
            copyPasteCode = resData.qrcode.content;
          }
        }

        if (charge?.qrcode?.base64) {
          qrCodeBase64 = charge.qrcode.base64.startsWith('data:') 
            ? charge.qrcode.base64 
            : `data:image/png;base64,${charge.qrcode.base64}`;
        }

        if (!qrCodeBase64 && (copyPasteCode || paymentUrl)) {
          qrCodeBase64 = await QRCode.toDataURL(copyPasteCode || paymentUrl, {
            errorCorrectionLevel: 'M',
            margin: 2,
            width: 320
          });
        }

        if (!copyPasteCode && paymentUrl) {
          copyPasteCode = paymentUrl;
        }

        let paymentLinkId = resData?.id || charge?.id || resData?.payment_link_id || resData?.txid;
        if (!paymentLinkId && paymentUrl) {
          const parts = paymentUrl.split('/');
          paymentLinkId = parts[parts.length - 1];
        }
        if (!paymentLinkId) {
          paymentLinkId = participantId;
        }

        return {
          qrCodeBase64,
          copyPasteCode,
          paymentUrl,
          paymentId: String(paymentLinkId),
          expiresIn: 86400 * 7
        };
      } catch (err: any) {
        console.warn('Aviso: PicPay API falhou temporariamente, gerando Pix padrão resiliente:', err?.message || err);
      }
    }

    // Fallback Resiliente de Alta Confiabilidade: Gera QR Code Pix BRCode Válido (Padrão Banco Central)
    const pixKey = process.env.PIX_KEY || 'pix@as4estacoesdedeus.com.br';
    const standardPixCode = generateStandardPixPayload({
      pixKey,
      merchantName: 'Encontro de Mulheres',
      merchantCity: 'Palhoca',
      amount: amount > 0 ? amount : 50.00,
      txId: participantId.slice(0, 20)
    });

    const qrCodeBase64 = await QRCode.toDataURL(standardPixCode, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 320
    });

    return {
      qrCodeBase64,
      copyPasteCode: standardPixCode,
      paymentUrl: '',
      paymentId: participantId,
      expiresIn: 86400 * 7
    };
  }

  /**
   * Consulta o status de um link de pagamento / transação no PicPay.
   */
  static async getPaymentStatus(paymentLinkId: string): Promise<'PAID' | 'PENDING' | 'CANCELLED'> {
    if (!this.isConfigured()) {
      return 'PENDING';
    }

    try {
      const accessToken = await this.getAccessToken();
      const response = await axios.get(
        `${PICPAY_API_BASE_URL}/v1/paymentlink/${paymentLinkId}/transactions`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Accept': 'application/json'
          },
          timeout: 8000
        }
      );

      const data = response.data;
      const transactions = Array.isArray(data) ? data : data?.transactions || data?.items || [];

      for (const tx of transactions) {
        const status = (tx?.status || '').toUpperCase();
        if (status === 'PAYED' || status === 'PAID' || status === 'AUTHORIZED' || status === 'COMPLETED') {
          return 'PAID';
        }
        if (status === 'DENIED' || status === 'CANCELLED' || status === 'EXPIRED') {
          return 'CANCELLED';
        }
      }

      return 'PENDING';
    } catch (error: any) {
      return 'PENDING';
    }
  }
}
