import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertItemSchema, insertRecommendationSchema } from "@shared/schema";
import { z } from "zod";
import PDFDocument from "pdfkit";

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize demo users on startup
  await storage.initializeDemoUsers();

  // Authentication routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Username and password are required" });
      }

      const user = await storage.authenticateUser(username, password);
      
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // In production, use proper session management
      res.json({
        user: {
          id: user.id,
          username: user.username,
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
      const items = await storage.getItems();
      res.json(items);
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
    try {
      const id = parseInt(req.params.id);
      
      // Set headers to prevent caching
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      
      const recommendation = await storage.getRecommendation(id);
      
      if (!recommendation) {
        return res.status(404).json({ message: "Recommendation not found" });
      }



      // Create PDF with landscape layout for better table display
      const doc = new PDFDocument({ 
        margin: 30,
        size: 'A4',
        layout: 'landscape'
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="recomendacao-${id}.pdf"`);
      
      doc.pipe(res);

      // Professional header with logo space
      let y = 30;
      
      // Top border line
      doc.strokeColor('#2563eb').lineWidth(3).moveTo(30, y).lineTo(812, y).stroke();
      y += 10;
      
      // Header section with logo placeholder and company info
      doc.strokeColor('#000000').lineWidth(1);
      
      // Logo placeholder box
      doc.rect(30, y, 80, 60).stroke();
      doc.fontSize(8).fillColor('#666666').text('LOGO', 65, y + 26);
      doc.fillColor('#000000');
      
      // Company header
      doc.fontSize(20).font('Helvetica-Bold').text('ITF CHEMICAL', 130, y + 5);
      doc.fontSize(14).font('Helvetica').text('SISTEMA DE RECOMENDAÇÃO DE ESTOQUE', 130, y + 30);
      doc.fontSize(12).font('Helvetica-Bold').fillColor('#2563eb').text(`RECOMENDAÇÃO Nº ${recommendation.id}`, 130, y + 50);
      doc.fillColor('#000000');
      
      // Document info on the right
      doc.fontSize(10).font('Helvetica-Bold').text('Data de Emissão:', 650, y + 10);
      doc.fontSize(9).font('Helvetica').text(recommendation.createdAt?.toLocaleDateString('pt-BR') || '', 650, y + 25);
      
      doc.fontSize(10).font('Helvetica-Bold').text('Status:', 650, y + 40);
      doc.fontSize(9).font('Helvetica').text(recommendation.status === 'approved' ? 'APROVADO' : 'PENDENTE', 650, y + 55);
      
      y += 80;

      // Information section with modern styling
      doc.fontSize(14).font('Helvetica-Bold').fillColor('#2563eb').text('INFORMAÇÕES GERAIS', 30, y);
      doc.fillColor('#000000');
      y += 25;
      
      // Info grid with professional boxes
      const infoBoxes = [
        { label: 'CENTRO DE CUSTO', value: recommendation.costCenter || 'N/A' },
        { label: 'SOLICITANTE', value: recommendation.requesterId || 'N/A' },
        { label: 'INSPEÇÃO RECEBIMENTO', value: 'SIM' },
        { label: 'ACEITA SIMILAR', value: 'NÃO' }
      ];
      
      let x = 30;
      const boxWidth = 180;
      const boxHeight = 45;
      
      infoBoxes.forEach((info, i) => {
        if (i === 2) {
          x = 30;
          y += 55;
        }
        
        // Professional box with subtle background
        doc.fillColor('#f8fafc').rect(x, y, boxWidth, boxHeight).fill();
        doc.strokeColor('#e2e8f0').rect(x, y, boxWidth, boxHeight).stroke();
        
        // Label
        doc.fillColor('#64748b').fontSize(9).font('Helvetica-Bold').text(info.label, x + 8, y + 8);
        
        // Value
        doc.fillColor('#1e293b').fontSize(12).font('Helvetica').text(info.value, x + 8, y + 25);
        
        x += boxWidth + 20;
      });
      
      doc.fillColor('#000000').strokeColor('#000000');
      y += 70;

      // Items table with modern design
      doc.fontSize(14).font('Helvetica-Bold').fillColor('#2563eb').text('ITENS DA RECOMENDAÇÃO', 30, y);
      doc.fillColor('#000000');
      y += 30;
      
      const itemHeaders = ['ITEM', 'Nº ESTOQUE', 'DESCRIÇÃO DO MATERIAL', 'REFERÊNCIA', 'FABRICANTE', 'QUANT', 'QTD MIN', 'QTD MAX', 'OBS'];
      const itemWidths = [50, 90, 150, 90, 90, 60, 60, 60, 90];
      x = 30;

      // Table header with professional styling
      itemHeaders.forEach((header, i) => {
        doc.fillColor('#2563eb').rect(x, y, itemWidths[i], 30).fill();
        doc.strokeColor('#1e40af').rect(x, y, itemWidths[i], 30).stroke();
        doc.fillColor('#ffffff').fontSize(8).font('Helvetica-Bold').text(header, x + 4, y + 8);
        x += itemWidths[i];
      });
      
      doc.fillColor('#000000').strokeColor('#000000');

      // Items data with professional styling
      recommendation.items.forEach((recItem, index) => {
        y += 30;
        x = 30;
        
        // Alternating row background for better readability
        const isEvenRow = index % 2 === 0;
        if (isEvenRow) {
          doc.fillColor('#f8fafc').rect(x, y, itemWidths.reduce((a, b) => a + b, 0), 25).fill();
        }
        
        const itemData = [
          (index + 1).toString(),
          recItem.item.erpCode || 'Pendente',
          recItem.item.description.substring(0, 25),
          recItem.item.commercialReference || 'N/A',
          recItem.item.materialType || 'Equipamento',
          recItem.suggestedQuantity.toString(),
          recItem.item.minQuantity?.toString() || '1',
          recItem.item.maxQuantity?.toString() || '2',
          recItem.item.criticality || 'Média'
        ];

        for (let i = 0; i < itemData.length; i++) {
          doc.strokeColor('#e2e8f0').rect(x, y, itemWidths[i], 25).stroke();
          
          // Special styling for ERP code column
          if (i === 1 && recItem.item.erpCode) {
            doc.fillColor('#10b981').fontSize(8).font('Helvetica-Bold');
          } else {
            doc.fillColor('#1e293b').fontSize(8).font('Helvetica');
          }
          
          doc.text(itemData[i], x + 4, y + 8);
          x += itemWidths[i];
        }
        
        doc.fillColor('#000000').strokeColor('#000000');
      });

      // Professional footer section
      y += 50;
      
      // Section divider
      doc.strokeColor('#2563eb').lineWidth(2).moveTo(30, y).lineTo(812, y).stroke();
      y += 20;
      
      // Material classification section
      doc.fontSize(12).font('Helvetica-Bold').fillColor('#2563eb').text('CLASSIFICAÇÃO E PROCEDÊNCIA', 30, y);
      doc.fillColor('#000000');
      y += 25;
      
      // Professional classification boxes
      const classificationBoxes = [
        { title: 'TIPO DO MATERIAL', options: ['☐ SOBRESSALENTE', '☑ MAT. PADRONIZADO', '☐ MAT. TRANSFORMAÇÃO', '☐ MAT. DIVERSOS'] },
        { title: 'PROCEDÊNCIA', options: ['☐ NACIONAL', '☑ NACIONALIZADO', '☐ IMPORTADO'] },
        { title: 'APLICAÇÃO', content: 'USO EXCLUSIVO ITF Chemical' }
      ];
      
      let boxX = 30;
      classificationBoxes.forEach((box, index) => {
        // Background box
        doc.fillColor('#f8fafc').rect(boxX, y, 220, 80).fill();
        doc.strokeColor('#e2e8f0').rect(boxX, y, 220, 80).stroke();
        
        // Title
        doc.fillColor('#2563eb').fontSize(10).font('Helvetica-Bold').text(box.title, boxX + 8, y + 8);
        
        // Content
        if (box.options) {
          box.options.forEach((option, optIndex) => {
            const optY = y + 25 + (optIndex * 12);
            doc.fillColor('#1e293b').fontSize(8).font('Helvetica').text(option, boxX + 8, optY);
          });
        } else if (box.content) {
          doc.fillColor('#1e293b').fontSize(8).font('Helvetica').text(box.content, boxX + 8, y + 35);
        }
        
        boxX += 250;
      });
      
      y += 100;
      doc.fillColor('#000000').strokeColor('#000000');
      
      // Signature section with professional styling
      doc.fontSize(12).font('Helvetica-Bold').fillColor('#2563eb').text('ASSINATURAS E APROVAÇÃO', 30, y);
      doc.fillColor('#000000');
      y += 25;
      
      const sigBoxWidth = 240;
      const sigBoxHeight = 60;
      
      // Solicitante box
      doc.fillColor('#f8fafc').rect(30, y, sigBoxWidth, sigBoxHeight).fill();
      doc.strokeColor('#e2e8f0').rect(30, y, sigBoxWidth, sigBoxHeight).stroke();
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#2563eb').text('SOLICITANTE', 35, y + 8);
      doc.fillColor('#1e293b').fontSize(9).font('Helvetica').text('Usuario Solicitante', 35, y + 25);
      doc.text('Data: ' + (recommendation.createdAt?.toLocaleDateString('pt-BR') || ''), 35, y + 40);
      
      // Approval box
      doc.fillColor('#f8fafc').rect(300, y, sigBoxWidth, sigBoxHeight).fill();
      doc.strokeColor('#e2e8f0').rect(300, y, sigBoxWidth, sigBoxHeight).stroke();
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#2563eb').text('GESTOR APROVADOR', 305, y + 8);
      doc.fillColor('#1e293b').fontSize(9).font('Helvetica').text('Usuario Gestor', 305, y + 25);
      const approverDate = recommendation.status === 'approved' && recommendation.approvedAt
        ? new Date(recommendation.approvedAt).toLocaleDateString('pt-BR')
        : '__/__/____';
      doc.text('Data: ' + approverDate, 305, y + 40);
      
      y += 80;
      
      // Status indicator
      const statusColor = recommendation.status === 'approved' ? '#10b981' : '#f59e0b';
      const statusText = recommendation.status === 'approved' ? 'APROVADO' : 'PENDENTE DE APROVAÇÃO';
      doc.fillColor(statusColor).fontSize(12).font('Helvetica-Bold').text(`STATUS: ${statusText}`, 30, y);
      
      // Footer with company branding
      y += 40;
      doc.strokeColor('#2563eb').lineWidth(3).moveTo(30, y).lineTo(812, y).stroke();
      y += 15;
      
      doc.fillColor('#64748b').fontSize(8).font('Helvetica')
        .text('ITF CHEMICAL - Sistema de Recomendação de Estoque | Documento gerado automaticamente', 30, y)
        .text(`Página 1 de 1 | Recomendação #${recommendation.id} | ${new Date().toLocaleDateString('pt-BR')}`, 450, y);

      doc.end();
    } catch (error) {
      res.status(500).json({ message: "Failed to generate PDF" });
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

  // File upload functionality has been removed for better performance

  const httpServer = createServer(app);
  return httpServer;
}
