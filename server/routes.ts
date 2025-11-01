import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertItemSchema, insertRecommendationSchema } from "@shared/schema";
import { z } from "zod";
import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { EmailService } from "./emailService";
import { LicenseService } from "./licenseService";

export async function registerRoutes(app: Express): Promise<Server> {
  // Verificar licença a cada 24 horas
  setInterval(async () => {
    const license = await LicenseService.validateLicense();
    await LicenseService.saveLicenseCache(license);
    console.log('🔐 Licença validada:', license);
  }, 24 * 60 * 60 * 1000);

  // Validar licença na inicialização
  const initialLicense = await LicenseService.validateLicense();
  console.log('🔐 Status da licença:', initialLicense);

  // Middleware para verificar licença em todas as rotas (exceto login)
  app.use(async (req, res, next) => {
    // Permitir rotas públicas
    if (req.path.startsWith('/api/auth/login') || req.path.startsWith('/api/license')) {
      return next();
    }

    // Verificar licença
    const license = await LicenseService.validateLicense();
    
    if (!license.isValid) {
      return res.status(403).json({ 
        message: "Sistema bloqueado - Licença inválida",
        details: license.message,
        contact: "steven_martins@live.com"
      });
    }

    next();
  });

  // Initialize demo users on startup
  await storage.initializeDemoUsers();

  // Authentication routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      // Verificar licença antes de permitir login
      const license = await LicenseService.validateLicense();
      
      if (!license.isValid) {
        return res.status(403).json({ 
          message: "Sistema bloqueado - Licença inválida",
          details: license.message,
          contact: "steven_martins@live.com"
        });
      }

      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      const user = await storage.authenticateUser(email, password);
      
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // In production, use proper session management
      res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role
        },
        token: `user_${user.id}` // Simple token for demo
      });
    } catch (error) {
      res.status(500).json({ message: "Authentication failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    res.json({ message: "Logged out successfully" });
  });

  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      const token = await storage.createPasswordResetToken(email);
      
      if (!token) {
        // Don't reveal if email exists or not for security
        return res.json({ message: "Email não encontrado no sistema" });
      }

      // Generate reset link
      const resetLink = `/reset-password?token=${token}`;
      
      // For development: return the link directly instead of sending email
      console.log(`[RESET PASSWORD] Link for ${email}: ${resetLink}`);
      
      res.json({ 
        message: "Link de recuperação gerado com sucesso",
        resetLink: resetLink
      });
    } catch (error) {
      console.error('Error in forgot-password:', error);
      res.status(500).json({ message: "Failed to process request" });
    }
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { token, password } = req.body;
      
      if (!token || !password) {
        return res.status(400).json({ message: "Token and password are required" });
      }

      const success = await storage.resetPassword(token, password);
      
      if (!success) {
        return res.status(400).json({ message: "Invalid or expired reset token" });
      }

      res.json({ message: "Password reset successfully" });
    } catch (error) {
      console.error('Error in reset-password:', error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  app.post("/api/auth/change-password", async (req, res) => {
    try {
      const { email, currentPassword, newPassword } = req.body;
      
      if (!email || !currentPassword || !newPassword) {
        return res.status(400).json({ message: "Email, current password, and new password are required" });
      }

      const success = await storage.changePassword(email, currentPassword, newPassword);
      
      if (!success) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }

      res.json({ message: "Password changed successfully" });
    } catch (error) {
      console.error('Error in change-password:', error);
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  app.get("/api/auth/user", (req, res) => {
    // Simple demo auth check - in production use proper session validation
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    // Extract user ID from token (demo implementation)
    const userId = authHeader.replace('Bearer user_', '');
    res.json({ id: userId, authenticated: true });
  });

  // Items routes
  app.get("/api/items", async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const search = req.query.search as string || "";
      const status = req.query.status as string || "";
      const materialType = req.query.materialType as string || "";

      const result = await storage.getItems(page, limit, search, status, materialType);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch items" });
    }
  });

  app.get("/api/items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const item = await storage.getItem(id);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }
      res.json(item);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch item" });
    }
  });

  app.post("/api/items", async (req, res) => {
    try {
      const parsedData = insertItemSchema.parse(req.body);
      const item = await storage.createItem(parsedData);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create item" });
    }
  });

  app.post("/api/items/bulk-import", async (req, res) => {
    try {
      const { items } = req.body;
      if (!Array.isArray(items)) {
        return res.status(400).json({ message: "Items must be an array" });
      }

      const results = await storage.bulkCreateItems(items);
      res.json({
        message: `Successfully imported ${results.success} items`,
        success: results.success,
        errors: results.errors,
        total: items.length
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to bulk import items" });
    }
  });

  app.get("/api/erp-items", async (req, res) => {
    try {
      const erpItemsPath = path.join(process.cwd(), "erp_items_converted.json");
      
      if (!fs.existsSync(erpItemsPath)) {
        return res.status(404).json({ message: "ERP items file not found" });
      }
      
      const erpItems = JSON.parse(fs.readFileSync(erpItemsPath, 'utf8'));
      res.json(erpItems);
    } catch (error) {
      res.status(500).json({ message: "Failed to load ERP items" });
    }
  });

  app.put("/api/items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const parsedData = insertItemSchema.partial().parse(req.body);
      const item = await storage.updateItem(id, parsedData);
      res.json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update item" });
    }
  });

  app.patch("/api/items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const parsedData = insertItemSchema.partial().parse(req.body);
      const item = await storage.updateItem(id, parsedData);
      res.json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update item" });
    }
  });

  app.delete("/api/items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteItem(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete item" });
    }
  });

  // Recommendations routes
  app.get("/api/recommendations", async (req, res) => {
    try {
      const recommendations = await storage.getRecommendations();
      res.json(recommendations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch recommendations" });
    }
  });

  app.get("/api/recommendations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const recommendation = await storage.getRecommendation(id);
      if (!recommendation) {
        return res.status(404).json({ message: "Recommendation not found" });
      }
      res.json(recommendation);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch recommendation" });
    }
  });

  app.post("/api/recommendations", async (req, res) => {
    try {
      const { items, ...recommendationData } = req.body;
      const parsedRecommendation = insertRecommendationSchema.parse(recommendationData);
      const parsedItems = items || [];

      const recommendation = await storage.createRecommendation(
        parsedRecommendation,
        parsedItems
      );

      // Enviar notificação por email para gestores
      if (recommendation.id) {
        try {
          const managerEmails = [
            'gestor@itfchemical.com',
            'aprovacao@itfchemical.com'
          ];
          await EmailService.sendRecommendationNotification(recommendation.id, managerEmails);
        } catch (emailError) {
          console.error('Erro ao enviar email de notificação:', emailError);
          // Não falha a criação da recomendação se o email falhar
        }
      }
      
      res.status(201).json(recommendation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create recommendation" });
    }
  });

  app.post("/api/recommendations/:id/approve", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { approverId } = req.body;
      
      if (!approverId) {
        return res.status(400).json({ message: "Approver ID is required" });
      }

      const recommendation = await storage.approveRecommendation(id, approverId);

      // Enviar notificação por email para equipe de compras
      if (recommendation) {
        try {
          const purchaseEmails = [
            'compras@itfchemical.com',
            'suprimentos@itfchemical.com',
            'compradora@itfchemical.com'
          ];
          await EmailService.sendPurchaseNotification(id, purchaseEmails);
        } catch (emailError) {
          console.error('Erro ao enviar email para equipe de compras:', emailError);
          // Não falha a aprovação se o email falhar
        }
      }

      res.json(recommendation);
    } catch (error) {
      res.status(500).json({ message: "Failed to approve recommendation" });
    }
  });

  app.post("/api/recommendations/:id/reject", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { approverId, rejectionReason } = req.body;
      
      if (!approverId) {
        return res.status(400).json({ message: "Approver ID is required" });
      }

      const recommendation = await storage.rejectRecommendation(id, approverId, rejectionReason);
      res.json(recommendation);
    } catch (error) {
      res.status(500).json({ message: "Failed to reject recommendation" });
    }
  });

  // PDF generation route
  app.get("/api/recommendations/:id/pdf", async (req, res) => {
    let docPiped = false;
    
    try {
      const id = parseInt(req.params.id);
      
      const recommendation = await storage.getRecommendation(id);
      
      if (!recommendation) {
        return res.status(404).json({ message: "Recommendation not found" });
      }

      // Set headers to prevent caching
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="recomendacao-${id}.pdf"`);

      // Create PDF with landscape layout for better table display
      const doc = new PDFDocument({ 
        margin: 30,
        size: 'A4',
        layout: 'landscape'
      });
      
      // Handle doc errors
      doc.on('error', (err) => {
        console.error('PDF generation error:', err);
        if (!res.headersSent && !docPiped) {
          res.status(500).json({ message: "Failed to generate PDF" });
        }
      });
      
      // Pipe the document to response
      doc.pipe(res);
      docPiped = true;

      // Define ITF Chemical colors (matching the PNG)
      const itfOrange = '#F47B21'; // Extracted from ITF Chemical logo - exact orange color
      const itfBlack = '#1A1A1A';
      const itfGray = '#666666';
      
      // Professional header with ITF branding
      let y = 20;
      
      // Top orange border
      doc.strokeColor(itfOrange).lineWidth(3).moveTo(30, y).lineTo(812, y).stroke();
      y += 8;
      
      // Header background with subtle orange tint
      doc.fillColor('#FFF8F5').rect(30, y, 782, 60).fill();
      doc.strokeColor('#E5E5E5').rect(30, y, 782, 60).stroke();
      
      // Logo placeholder area
      
      // White background for the logo area
      doc.fillColor('#FFFFFF').rect(40, y + 8, 120, 45).fill();
      doc.strokeColor(itfOrange).lineWidth(1).rect(40, y + 8, 120, 45).stroke();
      
      // Display logo placeholder text
      doc.fillColor('#666666').fontSize(10).font('Helvetica');
      doc.text('(LOGO AQUI)', 60, y + 25);
      
      // Company info with ITF branding  
      doc.fillColor(itfBlack).fontSize(16).font('Helvetica-Bold');
      doc.text('ITF CHEMICAL', 180, y + 6);
      doc.fillColor(itfOrange).fontSize(11).font('Helvetica-Bold');
      doc.text('RECOMENDAÇÃO DE ESTOQUE', 180, y + 25);
      doc.fillColor(itfBlack).fontSize(11).font('Helvetica-Bold');
      doc.text(`Nº ${recommendation.id}`, 180, y + 42);
      
      // Date and status info with ITF styling
      doc.fillColor(itfBlack).fontSize(9).font('Helvetica-Bold');
      doc.text('Data:', 680, y + 8);
      doc.fillColor(itfGray).fontSize(9).font('Helvetica');
      doc.text(recommendation.createdAt?.toLocaleDateString('pt-BR') || '', 680, y + 20);
      doc.fillColor(itfBlack).fontSize(9).font('Helvetica-Bold');
      doc.text('Status:', 680, y + 35);
      const statusText = recommendation.status === 'approved' ? 'APROVADO' : 'PENDENTE';
      const statusColor = recommendation.status === 'approved' ? '#10B981' : itfOrange;
      doc.fillColor(statusColor).fontSize(9).font('Helvetica-Bold');
      doc.text(statusText, 680, y + 47);
      
      y += 70;

      // Info table with ITF styling
      const infoData = [
        ['CENTRO DE CUSTO', recommendation.costCenter || '11050 - 31010'],
        ['SOLICITANTE', 'Usuario Solicitante'],
        ['INSPEÇÃO RECEBIMENTO', 'SIM'],
        ['ACEITA SIMILAR', 'NÃO']
      ];
      
      let x = 30;
      const colWidth = 190;
      
      // Header row with ITF orange
      doc.fillColor(itfOrange).rect(30, y, 760, 25).fill();
      doc.strokeColor(itfBlack).rect(30, y, 760, 25).stroke();
      doc.fillColor('#FFFFFF').fontSize(10).font('Helvetica-Bold');
      doc.text('INFORMAÇÕES DA SOLICITAÇÃO', 35, y + 8);
      y += 25;
      
      // Info data with improved styling
      x = 30;
      infoData.forEach((info, i) => {
        const bgColor = i % 2 === 0 ? '#F8F9FA' : '#FFFFFF';
        doc.fillColor(bgColor).rect(x, y, colWidth, 30).fill();
        doc.strokeColor('#E5E5E5').rect(x, y, colWidth, 30).stroke();
        doc.fillColor(itfOrange).fontSize(8).font('Helvetica-Bold').text(info[0], x + 8, y + 4);
        doc.fillColor(itfBlack).fontSize(9).font('Helvetica').text(info[1], x + 8, y + 17);
        x += colWidth;
      });
      
      y += 35;

      // Items table with ITF styling and better description display
      const itemHeaders = ['ITEM', 'Nº ESTOQUE', 'DESCRIÇÃO DO MATERIAL', 'REFERÊNCIA', 'FABRICANTE', 'QTD MIN', 'QTD MAX', 'OBS'];
      const itemWidths = [30, 70, 220, 90, 90, 60, 60, 70]; // Optimized widths for better alignment
      x = 30;

      // Table header with ITF orange styling
      itemHeaders.forEach((header, i) => {
        doc.fillColor(itfOrange).rect(x, y, itemWidths[i], 25).fill();
        doc.strokeColor(itfBlack).rect(x, y, itemWidths[i], 25).stroke();
        doc.fillColor('#FFFFFF').fontSize(8).font('Helvetica-Bold');
        
        // Handle text wrapping for longer headers
        if (header.length > 12) {
          const words = header.split(' ');
          if (words.length > 1) {
            doc.text(words[0], x + 3, y + 3);
            doc.text(words.slice(1).join(' '), x + 3, y + 13);
          } else {
            doc.text(header, x + 3, y + 8);
          }
        } else {
          doc.text(header, x + 3, y + 8);
        }
        x += itemWidths[i];
      });
      
      y += 25;

      // Items data with alternating colors and full descriptions
      recommendation.items.forEach((recItem, index) => {
        x = 30;
        const rowHeight = 36; // Increased height to accommodate 3 lines of description
        const bgColor = index % 2 === 0 ? '#F8F9FA' : '#FFFFFF';
        
        // Draw row background with correct total width
        const totalTableWidth = itemWidths.reduce((sum, width) => sum + width, 0);
        doc.fillColor(bgColor).rect(30, y, totalTableWidth, rowHeight).fill();
        
        const itemData = [
          (index + 1).toString(),
          recItem.item.erpCode || 'Pendente',
          recItem.item.description || 'Sem descrição', // Full description
          recItem.item.commercialReference || 'N/A',
          recItem.item.materialType || 'Equipamento',
          recItem.item.minQuantity?.toString() || '1',
          recItem.item.maxQuantity?.toString() || '2',
          recItem.item.criticality || 'Média'
        ];

        for (let i = 0; i < itemData.length; i++) {
          // Draw cell border with stronger stroke
          doc.strokeColor(itfBlack).lineWidth(0.5).rect(x, y, itemWidths[i], rowHeight).stroke();
          
          // Set color based on content
          if (i === 1 && recItem.item.erpCode) {
            doc.fillColor('#10B981').fontSize(8).font('Helvetica-Bold');
          } else if (i === 7) { // Criticality column
            const criticalityColors: { [key: string]: string } = {
              'baixa': '#10B981',
              'media': itfOrange,
              'alta': '#EF4444',
              'critica': '#DC2626'
            };
            doc.fillColor(criticalityColors[itemData[i].toLowerCase()] || itfBlack);
            doc.fontSize(8).font('Helvetica-Bold');
          } else {
            doc.fillColor(itfBlack).fontSize(8).font('Helvetica');
          }
          
          // Create a clipping path to prevent text overflow
          doc.save();
          doc.rect(x + 2, y + 2, itemWidths[i] - 4, rowHeight - 4).clip();
          
          // Handle description text wrapping with better space usage
          if (i === 2) {
            const description = itemData[i];
            const maxWidth = itemWidths[i] - 8;
            const maxLines = 3; // Allow more lines for description
            const lineHeight = 9;
            const lines = [];
            let currentLine = '';
            const words = description.split(' ');
            
            // Set font before measuring text width
            doc.fontSize(7).font('Helvetica');
            
            words.forEach(word => {
              const testLine = currentLine + (currentLine ? ' ' : '') + word;
              const textWidth = doc.widthOfString(testLine);
              
              if (textWidth > maxWidth && currentLine) {
                lines.push(currentLine);
                currentLine = word;
              } else {
                currentLine = testLine;
              }
            });
            
            if (currentLine) lines.push(currentLine);
            
            // Display all lines that fit, prioritizing complete description
            const startY = y + 3;
            const linesToShow = Math.min(lines.length, maxLines);
            
            for (let lineIndex = 0; lineIndex < linesToShow; lineIndex++) {
              let finalLine = lines[lineIndex];
              
              // Only truncate the last line if there are more lines
              if (lineIndex === maxLines - 1 && lines.length > maxLines) {
                // Truncate last visible line and add ellipsis
                while (doc.widthOfString(finalLine + '...') > maxWidth && finalLine.length > 0) {
                  finalLine = finalLine.slice(0, -1);
                }
                finalLine += '...';
              }
              
              doc.text(finalLine, x + 4, startY + (lineIndex * lineHeight));
            }
          } else {
            // Handle all other columns with strict text bounds
            const textY = y + (rowHeight / 2) - 3;
            const maxTextWidth = itemWidths[i] - 8;
            let displayText = itemData[i];
            
            // Set appropriate font size for different columns
            if (i === 0) { // Item number
              doc.fontSize(8).font('Helvetica-Bold');
            } else {
              doc.fontSize(7).font('Helvetica');
            }
            
            // Truncate text if too long for the cell
            while (doc.widthOfString(displayText) > maxTextWidth && displayText.length > 0) {
              displayText = displayText.slice(0, -1);
            }
            
            doc.text(displayText, x + 4, textY);
          }
          
          doc.restore(); // Restore to remove clipping path
          x += itemWidths[i];
        }
        
        y += rowHeight;
      });

      // Footer section with ITF styling  
      y += 20;
      
      // Classification section with ITF branding
      const classData = [
        ['TIPO DO MATERIAL', '☑ MAT. PADRONIZADO'],
        ['PROCEDÊNCIA', '☑ NACIONALIZADO'],
        ['APLICAÇÃO', 'USO EXCLUSIVO ITF Chemical']
      ];
      
      x = 30;
      const footerColWidth = 250;
      
      // Classification header
      doc.fillColor(itfOrange).rect(30, y, 750, 18).fill();
      doc.strokeColor(itfBlack).rect(30, y, 750, 18).stroke();
      doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold');
      doc.text('CLASSIFICAÇÃO E PROCEDÊNCIA', 35, y + 5);
      y += 18;
      
      classData.forEach((data, i) => {
        doc.fillColor('#F8F9FA').rect(x, y, footerColWidth, 28).fill();
        doc.strokeColor('#E5E5E5').rect(x, y, footerColWidth, 28).stroke();
        doc.fillColor(itfOrange).fontSize(8).font('Helvetica-Bold').text(data[0], x + 8, y + 4);
        doc.fillColor(itfBlack).fontSize(9).font('Helvetica').text(data[1], x + 8, y + 16);
        x += footerColWidth;
      });
      
      y += 35;
      
      // Signatures section with ITF styling
      doc.fillColor(itfOrange).rect(30, y, 750, 18).fill();
      doc.strokeColor(itfBlack).rect(30, y, 750, 18).stroke();
      doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold');
      doc.text('APROVAÇÕES E ASSINATURAS', 35, y + 5);
      y += 22;
      
      // Signature boxes
      doc.fillColor('#F8F9FA').rect(30, y, 360, 32).fill();
      doc.strokeColor('#E5E5E5').rect(30, y, 360, 32).stroke();
      doc.fillColor(itfOrange).fontSize(8).font('Helvetica-Bold');
      doc.text('SOLICITANTE:', 35, y + 4);
      doc.fillColor(itfBlack).fontSize(8).font('Helvetica');
      doc.text('Usuario Solicitante - ' + (recommendation.createdAt?.toLocaleDateString('pt-BR') || ''), 35, y + 16);
      
      doc.fillColor('#F8F9FA').rect(420, y, 360, 32).fill();
      doc.strokeColor('#E5E5E5').rect(420, y, 360, 32).stroke();
      doc.fillColor(itfOrange).fontSize(8).font('Helvetica-Bold');
      doc.text('GESTOR APROVADOR:', 425, y + 4);
      const approverText = recommendation.status === 'approved' && recommendation.approvedAt
        ? 'Usuario Gestor - ' + new Date(recommendation.approvedAt).toLocaleDateString('pt-BR')
        : 'Usuario Gestor - __/__/____';
      doc.fillColor(itfBlack).fontSize(8).font('Helvetica');
      doc.text(approverText, 425, y + 16);
      
      y += 40;
      
      // ITF branded footer
      doc.strokeColor(itfOrange).lineWidth(2).moveTo(30, y).lineTo(812, y).stroke();
      y += 8;
      doc.fillColor(itfGray).fontSize(8).font('Helvetica');
      doc.text(`ITF CHEMICAL - TALFARMACO GROUP | Recomendação #${recommendation.id} | ${new Date().toLocaleDateString('pt-BR')}`, 30, y);
      doc.fillColor(itfOrange).fontSize(8).font('Helvetica-Bold');
      doc.text('www.itfchemical.com', 650, y);

      doc.end();
    } catch (error) {
      console.error('PDF generation error:', error);
      // Only send error response if headers haven't been sent and doc hasn't been piped
      if (!res.headersSent && !docPiped) {
        res.status(500).json({ message: "Failed to generate PDF" });
      } else {
        // If stream is already established, just end the response
        if (!res.destroyed) {
          res.end();
        }
      }
    }
  });

  // Statistics route
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  // License management routes
  app.get("/api/license/status", async (req, res) => {
    try {
      const license = await LicenseService.validateLicense();
      res.json({
        isValid: license.isValid,
        expiresAt: license.expiresAt,
        maxUsers: license.maxUsers,
        currentUsers: license.currentUsers,
        message: license.message,
        remainingUsers: license.maxUsers - license.currentUsers
      });
    } catch (error) {
      res.status(500).json({ message: "Erro ao verificar licença" });
    }
  });

  app.get("/api/license/validate", async (req, res) => {
    try {
      const license = await LicenseService.validateLicense();
      await LicenseService.saveLicenseCache(license);
      
      res.json({
        valid: license.isValid,
        message: license.message
      });
    } catch (error) {
      res.status(500).json({ message: "Erro ao validar licença" });
    }
  });

  // Email notification routes
  app.post("/api/email/test", async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ message: "Email é obrigatório" });
      }

      const success = await EmailService.sendEmail({
        to: [{ email }],
        subject: "Teste - Sistema ITF Chemical",
        htmlContent: `
          <h1>Teste de Email</h1>
          <p>Este é um email de teste do Sistema de Recomendações de Estoque da ITF Chemical.</p>
          <p>Data: ${new Date().toLocaleDateString('pt-BR')}</p>
          <p>Se você recebeu este email, a configuração está funcionando corretamente!</p>
        `
      });

      if (success) {
        res.json({ message: "Email de teste enviado com sucesso!" });
      } else {
        res.status(500).json({ message: "Falha ao enviar email de teste" });
      }
    } catch (error) {
      console.error('Erro no teste de email:', error);
      res.status(500).json({ message: "Erro interno ao enviar email" });
    }
  });

  app.post("/api/email/notify-managers", async (req, res) => {
    try {
      const { recommendationId, emails } = req.body;
      
      if (!recommendationId || !emails || !Array.isArray(emails) || emails.length === 0) {
        return res.status(400).json({ message: "ID da recomendação e lista de emails são obrigatórios" });
      }

      const success = await EmailService.sendRecommendationNotification(recommendationId, emails);
      
      if (success) {
        res.json({ message: "Notificação enviada para gestores com sucesso!" });
      } else {
        res.status(500).json({ message: "Falha ao enviar notificação para gestores" });
      }
    } catch (error) {
      console.error('Erro ao notificar gestores:', error);
      res.status(500).json({ message: "Erro interno ao enviar notificação" });
    }
  });

  app.post("/api/email/notify-purchase", async (req, res) => {
    try {
      const { recommendationId, emails } = req.body;
      
      if (!recommendationId || !emails || !Array.isArray(emails) || emails.length === 0) {
        return res.status(400).json({ message: "ID da recomendação e lista de emails são obrigatórios" });
      }

      const success = await EmailService.sendPurchaseNotification(recommendationId, emails);
      
      if (success) {
        res.json({ message: "Notificação enviada para equipe de compras com sucesso!" });
      } else {
        res.status(500).json({ message: "Falha ao enviar notificação para equipe de compras" });
      }
    } catch (error) {
      console.error('Erro ao notificar equipe de compras:', error);
      res.status(500).json({ message: "Erro interno ao enviar notificação" });
    }
  });

  // Protheus integration routes
  app.get("/api/protheus/status", async (req, res) => {
    try {
      const { protheusService } = await import("./protheusService");
      const isConnected = await protheusService.checkConnection();
      
      res.json({ 
        connected: isConnected,
        configured: !!process.env.PROTHEUS_API_URL
      });
    } catch (error) {
      res.status(500).json({ 
        connected: false,
        configured: !!process.env.PROTHEUS_API_URL,
        error: "Erro ao verificar conexão"
      });
    }
  });

  app.get("/api/protheus/products/:code", async (req, res) => {
    try {
      const { protheusService } = await import("./protheusService");
      const product = await protheusService.syncItemWithProtheus(req.params.code);
      
      if (product) {
        res.json(product);
      } else {
        res.status(404).json({ message: "Produto não encontrado no Protheus" });
      }
    } catch (error) {
      res.status(500).json({ message: "Erro ao buscar produto no Protheus" });
    }
  });

  app.get("/api/protheus/stock/:code", async (req, res) => {
    try {
      const { protheusService } = await import("./protheusService");
      const stock = await protheusService.getStock(req.params.code);
      res.json(stock);
    } catch (error) {
      res.status(500).json({ message: "Erro ao buscar saldo no Protheus" });
    }
  });

  app.post("/api/protheus/purchase-request", async (req, res) => {
    try {
      const { items } = req.body;
      const { protheusService } = await import("./protheusService");
      
      const requestNumber = await protheusService.createPurchaseRequest(items);
      
      if (requestNumber) {
        res.json({ 
          success: true, 
          requestNumber,
          message: `Solicitação ${requestNumber} criada no Protheus` 
        });
      } else {
        res.status(500).json({ message: "Erro ao criar solicitação no Protheus" });
      }
    } catch (error) {
      res.status(500).json({ message: "Erro ao criar solicitação no Protheus" });
    }
  });

  // File upload functionality has been removed for better performance

  const httpServer = createServer(app);
  return httpServer;
}
