import * as brevo from '@getbrevo/brevo';

// Configure Brevo API
const apiInstance = new brevo.TransactionalEmailsApi();
apiInstance.setApiKey(brevo.TransactionalEmailsApiApiKeys.apiKey, process.env.BREVO_API_KEY || '');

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
  private static defaultFrom: EmailRecipient = {
    email: 'noreply@brevo.com',
    name: 'ITF Chemical - Sistema de Estoque'
  };

  static async sendEmail(data: EmailData): Promise<boolean> {
    try {
      if (!process.env.BREVO_API_KEY) {
        console.error('BREVO_API_KEY não configurado');
        return false;
      }

      console.log('Preparando email para:', data.to.map(r => r.email).join(', '));

      const sendSmtpEmail = new brevo.SendSmtpEmail();
      sendSmtpEmail.to = data.to;
      sendSmtpEmail.subject = data.subject;
      sendSmtpEmail.htmlContent = data.htmlContent;
      sendSmtpEmail.textContent = data.textContent || data.htmlContent.replace(/<[^>]*>/g, '');
      sendSmtpEmail.sender = data.from || this.defaultFrom;

      console.log('Dados do email:', {
        to: sendSmtpEmail.to,
        subject: sendSmtpEmail.subject,
        sender: sendSmtpEmail.sender
      });

      const result = await apiInstance.sendTransacEmail(sendSmtpEmail);
      console.log('Email enviado com sucesso:', {
        messageId: result.body?.messageId,
        statusCode: result.response?.statusCode
      });
      return true;
    } catch (error: any) {
      console.error('Erro detalhado ao enviar email:', {
        message: error.message,
        status: error.status,
        body: error.body,
        response: error.response?.text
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
          <h1>ITF Chemical - Nova Recomendação de Estoque</h1>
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
          <p>ITF Chemical - Talfarmaco Group</p>
          <p>Sistema de Recomendações de Estoque</p>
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
          <h1>ITF Chemical - Recomendação Aprovada para Compra</h1>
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
          <p>ITF Chemical - Talfarmaco Group</p>
          <p>Sistema de Recomendações de Estoque</p>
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
}