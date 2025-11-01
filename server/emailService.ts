import { Resend } from 'resend';

let connectionSettings: any;

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=resend',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.api_key)) {
    throw new Error('Resend not connected');
  }
  return {
    apiKey: connectionSettings.settings.api_key, 
    fromEmail: connectionSettings.settings.from_email
  };
}

async function getResendClient() {
  const { apiKey, fromEmail } = await getCredentials();
  return {
    client: new Resend(apiKey),
    fromEmail: fromEmail || 'noreply@yourdomain.com'
  };
}

interface EmailRecipient {
  email: string;
  name?: string;
}

interface EmailData {
  to: EmailRecipient[];
  subject: string;
  htmlContent: string;
  textContent?: string;
  from?: EmailRecipient;
}

export class EmailService {
  static async sendEmail(data: EmailData): Promise<boolean> {
    try {
      const { client, fromEmail } = await getResendClient();

      console.log('Preparando email para:', data.to.map(r => r.email).join(', '));

      const result = await client.emails.send({
        from: data.from?.email || fromEmail,
        to: data.to.map(r => r.email),
        subject: data.subject,
        html: data.htmlContent,
        text: data.textContent
      });

      console.log('Email enviado com sucesso:', result);
      return true;
    } catch (error: any) {
      console.error('Erro detalhado ao enviar email:', {
        message: error.message,
        details: error
      });
      return false;
    }
  }

  static async sendRecommendationNotification(recommendationId: number, managerEmails: string[]): Promise<boolean> {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; color: #333; }
          .header { background-color: #F47B21; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; }
          .button { 
            background-color: #F47B21; 
            color: white; 
            padding: 12px 24px; 
            text-decoration: none; 
            border-radius: 4px; 
            display: inline-block; 
            margin: 10px 0;
          }
          .footer { background-color: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Sistema de Estoque - Nova Recomendação</h1>
        </div>
        <div class="content">
          <h2>Nova Recomendação Aguardando Aprovação</h2>
          <p>Uma nova recomendação de estoque foi criada e está aguardando sua aprovação.</p>
          
          <p><strong>Número da Recomendação:</strong> #${recommendationId}</p>
          <p><strong>Status:</strong> Pendente</p>
          <p><strong>Data:</strong> ${new Date().toLocaleDateString('pt-BR')}</p>
          
          <p>Para revisar e aprovar esta recomendação, acesse o sistema:</p>
          <a href="${process.env.REPLIT_DOMAINS?.split(',')[0] || 'localhost:5000'}/recommendations/${recommendationId}" class="button">
            Revisar Recomendação
          </a>
          
          <p>Por favor, revise a recomendação o mais breve possível para garantir a continuidade das operações.</p>
        </div>
        <div class="footer">
          <p>Sistema de Recomendações de Estoque</p>
          <p>Criado e Desenvolvido por Steven Robert</p>
        </div>
      </body>
      </html>
    `;

    const recipients = managerEmails.map(email => ({ email }));

    return this.sendEmail({
      to: recipients,
      subject: `Nova Recomendação de Estoque #${recommendationId} - Aguardando Aprovação`,
      htmlContent
    });
  }

  static async sendPurchaseNotification(recommendationId: number, purchaseEmails: string[]): Promise<boolean> {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; color: #333; }
          .header { background-color: #F47B21; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; }
          .button { 
            background-color: #F47B21; 
            color: white; 
            padding: 12px 24px; 
            text-decoration: none; 
            border-radius: 4px; 
            display: inline-block; 
            margin: 10px 0;
          }
          .footer { background-color: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; color: #666; }
          .highlight { background-color: #fff3cd; padding: 10px; border-left: 4px solid #F47B21; margin: 10px 0; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Sistema de Estoque - Recomendação Aprovada</h1>
        </div>
        <div class="content">
          <h2>Nova Solicitação de Compra</h2>
          <p>Uma recomendação de estoque foi aprovada e está pronta para processamento de compra.</p>
          
          <div class="highlight">
            <p><strong>Número da Recomendação:</strong> #${recommendationId}</p>
            <p><strong>Status:</strong> Aprovada</p>
            <p><strong>Data de Aprovação:</strong> ${new Date().toLocaleDateString('pt-BR')}</p>
          </div>
          
          <p>Para processar esta solicitação de compra, acesse o sistema e baixe o PDF com os detalhes:</p>
          <a href="${process.env.REPLIT_DOMAINS?.split(',')[0] || 'localhost:5000'}/recommendations/${recommendationId}" class="button">
            Acessar Recomendação
          </a>
          
          <p><strong>Próximos passos:</strong></p>
          <ul>
            <li>Revisar os itens e quantidades solicitadas</li>
            <li>Verificar fornecedores e preços</li>
            <li>Processar as cotações necessárias</li>
            <li>Efetuar as compras conforme procedimento interno</li>
          </ul>
        </div>
        <div class="footer">
          <p>Sistema de Recomendações de Estoque</p>
          <p>Criado e Desenvolvido por Steven Robert</p>
        </div>
      </body>
      </html>
    `;

    const recipients = purchaseEmails.map(email => ({ email }));

    return this.sendEmail({
      to: recipients,
      subject: `Recomendação #${recommendationId} Aprovada - Processar Compra`,
      htmlContent
    });
  }

  static async sendPasswordResetEmail(email: string, resetLink: string): Promise<boolean> {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; color: #333; }
          .header { background-color: #F47B21; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; }
          .button { 
            background-color: #F47B21; 
            color: white; 
            padding: 12px 24px; 
            text-decoration: none; 
            border-radius: 4px; 
            display: inline-block; 
            margin: 10px 0;
          }
          .footer { background-color: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Redefinir Senha</h1>
        </div>
        <div class="content">
          <h2>Solicitação de Redefinição de Senha</h2>
          <p>Você solicitou a redefinição de senha para sua conta.</p>
          
          <p>Clique no botão abaixo para criar uma nova senha:</p>
          <a href="${resetLink}" class="button">
            Redefinir Senha
          </a>
          
          <p>Este link expira em 1 hora.</p>
          <p>Se você não solicitou essa redefinição, ignore este email.</p>
        </div>
        <div class="footer">
          <p>Sistema de Recomendações de Estoque</p>
          <p>Criado e Desenvolvido por Steven Robert</p>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({
      to: [{ email }],
      subject: 'Redefinir Senha - Sistema de Estoque',
      htmlContent
    });
  }
}
