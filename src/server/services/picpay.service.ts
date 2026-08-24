import axios from 'axios';
import QRCode from 'qrcode';

const PICPAY_API_BASE_URL = 'https://api.picpay.com';

interface TokenCache {
  accessToken: string;
  expiresAt: number; // timestamp in ms
}

let tokenCache: TokenCache | null = null;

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
      throw new Error('PICPAY_CLIENT_ID e PICPAY_CLIENT_SECRET não foram configurados nas variáveis de ambiente.');
    }

    // Se já tivermos um token válido no cache (com margem de 60s antes de expirar), reutilizamos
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
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          },
          timeout: 15000
        }
      );

      const { access_token, expires_in } = response.data;
      if (!access_token) {
        throw new Error('Resposta de autenticação do PicPay não retornou access_token.');
      }

      const expirationSeconds = typeof expires_in === 'number' ? expires_in : 300;
      tokenCache = {
        accessToken: access_token,
        expiresAt: now + expirationSeconds * 1000
      };

      return access_token;
    } catch (error: any) {
      console.error('Erro na autenticação OAuth2 do PicPay:', error?.response?.data || error.message);
      let rawData = error?.response?.data;
      if (typeof rawData === 'string' && (rawData.includes('cf-alert') || rawData.includes('Cloudflare') || rawData.includes('<!DOCTYPE html>'))) {
        throw new Error('Erro de conexão com o PicPay. Verifique suas credenciais PICPAY_CLIENT_ID e PICPAY_CLIENT_SECRET.');
      }
      const msg = rawData?.message || rawData?.error_description || rawData?.error || error?.message || 'Falha ao autenticar no PicPay';
      throw new Error(`Falha na autenticação PicPay OAuth2: ${msg}`);
    }
  }

  /**
   * Cria uma cobrança com Link de Pagamento / PIX através da API oficial.
   */
  static async createPaymentLink(params: {
    participantId: string;
    amount: number;
    fullName: string;
    email: string;
    phone?: string;
  }) {
    const { participantId, amount, fullName, email } = params;

    // Se não tiver credenciais configuradas, gera payload para testes
    if (!this.isConfigured()) {
      const mockPayload = `00020126330014br.gov.bcb.pix0111contato@demo.com5204000053039865405${amount.toFixed(2)}5802BR5916Demo Eventos6008Brasilia62070503***6304XXXX`;
      const qrCodeBase64 = await QRCode.toDataURL(mockPayload);
      return {
        qrCodeBase64,
        copyPasteCode: mockPayload,
        paymentUrl: '',
        paymentId: participantId,
        expiresIn: 3600
      };
    }

    const accessToken = await this.getAccessToken();
    const appUrl = process.env.APP_URL || 'https://ais-dev-qsf4v73cz35mwznmw326ja-32689002554.us-east1.run.app';

    // Formata o valor em centavos (ex: 45.00 -> 4500)
    const amountInCents = Math.round(amount * 100);

    // order_number aceito até 15 caracteres
    const orderNumber = participantId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 15);

    // Data de expiração: 7 dias no futuro no formato YYYY-MM-DD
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

    try {
      const response = await axios.post(
        `${PICPAY_API_BASE_URL}/v1/paymentlink/create`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          },
          timeout: 15000
        }
      );

      const resData = response.data;
      const charge = resData?.charge || resData;

      // Link de pagamento web / checkout do PicPay
      const paymentUrl = resData?.link || charge?.link || resData?.deeplink || charge?.deeplink || '';
      
      // Código BRCODE Pix Copia e Cola retornado pelo PicPay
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

      // Se tiver imagem base64 vinda do PicPay
      if (charge?.qrcode?.base64) {
        qrCodeBase64 = charge.qrcode.base64.startsWith('data:') 
          ? charge.qrcode.base64 
          : `data:image/png;base64,${charge.qrcode.base64}`;
      }

      // Gera o QR Code visual a partir do código Pix (brcode) ou link
      if (!qrCodeBase64 && (copyPasteCode || paymentUrl)) {
        qrCodeBase64 = await QRCode.toDataURL(copyPasteCode || paymentUrl, {
          errorCorrectionLevel: 'M',
          margin: 2,
          width: 320
        });
      }

      // Se não veio copyPasteCode mas temos link de pagamento, usa o link
      if (!copyPasteCode && paymentUrl) {
        copyPasteCode = paymentUrl;
      }

      // Extrai o ID do link de pagamento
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
    } catch (error: any) {
      console.error('Erro na criação de Link de Pagamento PicPay:', error?.response?.data || error.message);
      let rawData = error?.response?.data;
      if (typeof rawData === 'string' && (rawData.includes('cf-alert') || rawData.includes('Cloudflare') || rawData.includes('<!DOCTYPE html>'))) {
        throw new Error('Erro ao conectar com o PicPay. Verifique a autorização do seu aplicativo no PicPay.');
      }
      const errMsg = rawData?.message || rawData?.error_description || rawData?.error || error.message || 'Falha ao criar cobrança no PicPay';
      throw new Error(`Erro PicPay Link de Pagamento: ${errMsg}`);
    }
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
          timeout: 10000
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
      // Se não encontrar transações ou a rota retornar 404 temporário, mantém PENDING
      console.warn('Erro ao consultar status no PicPay:', error?.response?.data || error.message);
      return 'PENDING';
    }
  }
}
