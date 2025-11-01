
import axios, { AxiosInstance } from 'axios';

interface ProtheusConfig {
  baseUrl: string;
  user: string;
  password: string;
  company: string;
  branch: string;
}

interface ProtheusItem {
  B1_COD: string;      // Código do produto
  B1_DESC: string;     // Descrição
  B1_TIPO: string;     // Tipo do material
  B1_UM: string;       // Unidade de medida
  B1_LOCPAD: string;   // Armazém padrão
  B1_GRUPO: string;    // Grupo de produto
  B1_FABRIC: string;   // Fabricante
  B1_EMIN: number;     // Estoque mínimo
  B1_EMAX: number;     // Estoque máximo
}

interface ProtheusStock {
  B2_COD: string;      // Código do produto
  B2_LOCAL: string;    // Armazém
  B2_QATU: number;     // Quantidade atual
  B2_QEMP: number;     // Quantidade empenhada
  B2_RESERVA: number;  // Quantidade reservada
}

interface ProthetusOrder {
  C7_NUM: string;      // Número do pedido
  C7_PRODUTO: string;  // Código do produto
  C7_DESCRI: string;   // Descrição
  C7_QUANT: number;    // Quantidade
  C7_PRECO: number;    // Preço unitário
  C7_TOTAL: number;    // Total
  C7_EMISSAO: string;  // Data de emissão
}

export class ProtheusService {
  private api: AxiosInstance;
  private config: ProtheusConfig;
  private authToken: string | null = null;

  constructor() {
    this.config = {
      baseUrl: process.env.PROTHEUS_API_URL || 'http://localhost:8080/rest',
      user: process.env.PROTHEUS_API_USER || '',
      password: process.env.PROTHEUS_API_PASSWORD || '',
      company: process.env.PROTHEUS_COMPANY || '01',
      branch: process.env.PROTHEUS_BRANCH || '01'
    };

    this.api = axios.create({
      baseURL: this.config.baseUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Autentica no Protheus e obtém token
   */
  async authenticate(): Promise<boolean> {
    try {
      console.log('Autenticando no Protheus...');
      
      const response = await this.api.post('/api/oauth2/v1/token', {
        grant_type: 'password',
        username: this.config.user,
        password: this.config.password
      });

      this.authToken = response.data.access_token;
      
      // Configura o token para todas as requisições
      this.api.defaults.headers.common['Authorization'] = `Bearer ${this.authToken}`;
      
      console.log('Autenticação bem-sucedida no Protheus');
      return true;
    } catch (error: any) {
      console.error('Erro ao autenticar no Protheus:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      return false;
    }
  }

  /**
   * Busca produtos/itens no Protheus
   */
  async getProducts(filters?: { codigo?: string; descricao?: string }): Promise<ProtheusItem[]> {
    try {
      if (!this.authToken) {
        await this.authenticate();
      }

      const params: any = {
        company: this.config.company,
        branch: this.config.branch
      };

      if (filters?.codigo) {
        params.B1_COD = filters.codigo;
      }
      if (filters?.descricao) {
        params.B1_DESC = filters.descricao;
      }

      const response = await this.api.get('/WSESTOQUE/produtos', { params });
      return response.data.items || [];
    } catch (error: any) {
      console.error('Erro ao buscar produtos no Protheus:', error.message);
      throw error;
    }
  }

  /**
   * Busca saldo de estoque de um produto
   */
  async getStock(productCode: string, warehouse?: string): Promise<ProtheusStock[]> {
    try {
      if (!this.authToken) {
        await this.authenticate();
      }

      const params: any = {
        company: this.config.company,
        branch: this.config.branch,
        B2_COD: productCode
      };

      if (warehouse) {
        params.B2_LOCAL = warehouse;
      }

      const response = await this.api.get('/WSESTOQUE/saldo', { params });
      return response.data.items || [];
    } catch (error: any) {
      console.error('Erro ao buscar saldo no Protheus:', error.message);
      throw error;
    }
  }

  /**
   * Cria solicitação de compra no Protheus
   */
  async createPurchaseRequest(items: Array<{
    productCode: string;
    quantity: number;
    deliveryDate: string;
    observation?: string;
  }>): Promise<string | null> {
    try {
      if (!this.authToken) {
        await this.authenticate();
      }

      const requestData = {
        company: this.config.company,
        branch: this.config.branch,
        C1_EMISSAO: new Date().toISOString().split('T')[0].replace(/-/g, ''),
        items: items.map((item, index) => ({
          C1_ITEM: String(index + 1).padStart(4, '0'),
          C1_PRODUTO: item.productCode,
          C1_QUANT: item.quantity,
          C1_DATPRF: item.deliveryDate.replace(/-/g, ''),
          C1_OBS: item.observation || ''
        }))
      };

      const response = await this.api.post('/WSCOMPRAS/solicitacao', requestData);
      
      console.log('Solicitação de compra criada no Protheus:', response.data.numero);
      return response.data.numero;
    } catch (error: any) {
      console.error('Erro ao criar solicitação no Protheus:', error.message);
      throw error;
    }
  }

  /**
   * Sincroniza item do sistema com Protheus
   */
  async syncItemWithProtheus(itemCode: string): Promise<ProtheusItem | null> {
    try {
      const products = await this.getProducts({ codigo: itemCode });
      
      if (products.length > 0) {
        return products[0];
      }
      
      return null;
    } catch (error) {
      console.error('Erro ao sincronizar item com Protheus:', error);
      return null;
    }
  }

  /**
   * Verifica se a conexão com Protheus está ativa
   */
  async checkConnection(): Promise<boolean> {
    try {
      const response = await this.api.get('/api/framework/v1/health');
      return response.status === 200;
    } catch (error) {
      console.error('Erro ao verificar conexão com Protheus:', error);
      return false;
    }
  }
}

// Instância singleton do serviço
export const protheusService = new ProtheusService();
