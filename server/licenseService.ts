
import { db } from "./db";
import { sql } from "drizzle-orm";

interface LicenseCheck {
  isValid: boolean;
  expiresAt?: Date;
  maxUsers: number;
  currentUsers: number;
  message?: string;
}

export class LicenseService {
  private static LICENSE_API_URL = process.env.LICENSE_API_URL || "https://license-api.theprompt.store";
  private static COMPANY_ID = process.env.COMPANY_ID || "ITF-001";
  private static LICENSE_KEY = process.env.LICENSE_KEY;

  /**
   * Valida a licença junto ao servidor central
   */
  static async validateLicense(): Promise<LicenseCheck> {
    try {
      // Se não tem chave de licença configurada, permite acesso (modo dev)
      if (!this.LICENSE_KEY) {
        console.warn('⚠️ Sistema rodando sem validação de licença (modo desenvolvimento)');
        return {
          isValid: true,
          maxUsers: 999,
          currentUsers: 0,
          message: "Modo desenvolvimento - sem limite"
        };
      }

      // Contar usuários ativos no banco local
      const userCount = await db.execute(sql`SELECT COUNT(*) as count FROM users WHERE role != 'admin'`);
      const currentUsers = parseInt(userCount.rows[0]?.count as string || "0");

      // Fazer chamada para API de licenciamento
      const response = await fetch(`${this.LICENSE_API_URL}/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.LICENSE_KEY}`
        },
        body: JSON.stringify({
          companyId: this.COMPANY_ID,
          currentUsers: currentUsers,
          version: '1.0.0'
        })
      });

      if (!response.ok) {
        throw new Error('Falha na validação de licença');
      }

      const data = await response.json();

      return {
        isValid: data.isValid,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
        maxUsers: data.maxUsers || 0,
        currentUsers: currentUsers,
        message: data.message
      };

    } catch (error) {
      console.error('❌ Erro ao validar licença:', error);
      
      // Em caso de erro de conexão, verificar cache local
      return this.checkLocalLicenseCache();
    }
  }

  /**
   * Verifica cache local de licença (válido por 7 dias sem conexão)
   */
  private static async checkLocalLicenseCache(): Promise<LicenseCheck> {
    try {
      const cache = await db.execute(sql`
        SELECT * FROM license_cache 
        WHERE company_id = ${this.COMPANY_ID} 
        ORDER BY checked_at DESC 
        LIMIT 1
      `);

      if (!cache.rows.length) {
        return {
          isValid: false,
          maxUsers: 0,
          currentUsers: 0,
          message: "Licença não encontrada. Entre em contato com o suporte."
        };
      }

      const licenseCache = cache.rows[0] as any;
      const cacheAge = Date.now() - new Date(licenseCache.checked_at).getTime();
      const MAX_CACHE_AGE = 7 * 24 * 60 * 60 * 1000; // 7 dias

      if (cacheAge > MAX_CACHE_AGE) {
        return {
          isValid: false,
          maxUsers: 0,
          currentUsers: 0,
          message: "Licença expirada. Não foi possível validar há mais de 7 dias."
        };
      }

      return {
        isValid: licenseCache.is_valid,
        maxUsers: licenseCache.max_users,
        currentUsers: licenseCache.current_users,
        message: "⚠️ Usando cache local (sem conexão com servidor de licenças)"
      };

    } catch (error) {
      return {
        isValid: false,
        maxUsers: 0,
        currentUsers: 0,
        message: "Erro ao verificar licença. Entre em contato com o suporte."
      };
    }
  }

  /**
   * Salva resultado da validação em cache local
   */
  static async saveLicenseCache(result: LicenseCheck): Promise<void> {
    try {
      await db.execute(sql`
        INSERT INTO license_cache (company_id, is_valid, max_users, current_users, checked_at)
        VALUES (${this.COMPANY_ID}, ${result.isValid}, ${result.maxUsers}, ${result.currentUsers}, NOW())
      `);
    } catch (error) {
      console.error('Erro ao salvar cache de licença:', error);
    }
  }

  /**
   * Verifica se pode adicionar mais usuários
   */
  static async canAddUser(): Promise<{ allowed: boolean; message?: string }> {
    const license = await this.validateLicense();

    if (!license.isValid) {
      return {
        allowed: false,
        message: license.message || "Licença inválida"
      };
    }

    if (license.currentUsers >= license.maxUsers) {
      return {
        allowed: false,
        message: `Limite de ${license.maxUsers} usuários atingido. Faça upgrade do plano.`
      };
    }

    return { allowed: true };
  }
}
