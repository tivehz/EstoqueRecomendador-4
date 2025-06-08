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

      // Header section - adjusted for landscape
      doc.fontSize(18).font('Helvetica-Bold').text('Relatório da Recomendação', 30, 30);
      
      // Company header - centered for landscape
      doc.fontSize(16).font('Helvetica-Bold').text('ITF CHEMICAL', 350, 60);
      doc.fontSize(14).font('Helvetica-Bold').text('RECOMENDAÇÃO - EMPRESA1', 330, 80);

      // Info boxes
      let y = 140;
      doc.rect(50, y, 120, 40).stroke();
      doc.fontSize(10).font('Helvetica-Bold').text('DATA', 55, y + 5);
      doc.fontSize(9).font('Helvetica').text(recommendation.createdAt?.toLocaleDateString('pt-BR') || '', 55, y + 20);

      doc.rect(180, y, 120, 40).stroke();
      doc.fontSize(10).font('Helvetica-Bold').text('RUBRICA', 185, y + 5);
      doc.fontSize(9).font('Helvetica').text('Usuário Gestor', 185, y + 20);

      // Management table
      y = 200;
      const tableHeaders = ['ÓRGÃO EMITENTE', 'CENTRO DE CUSTO', 'INSPEÇÃO RECEBIMENTO', 'ACEITA SIMILAR'];
      const colWidths = [120, 120, 130, 100];
      let x = 50;

      // Table header
      tableHeaders.forEach((header, i) => {
        doc.rect(x, y, colWidths[i], 25).stroke();
        doc.fontSize(8).font('Helvetica-Bold').text(header, x + 2, y + 5);
        x += colWidths[i];
      });

      // Table data
      y += 25;
      x = 50;
      const tableData = [
        recommendation.costCenter || 'R5001 03',
        recommendation.costCenter || '31010',
        'SIM',
        'NÃO'
      ];

      tableData.forEach((data, i) => {
        doc.rect(x, y, colWidths[i], 25).stroke();
        doc.fontSize(8).font('Helvetica').text(data, x + 2, y + 5);
        x += colWidths[i];
      });

      // Items table - centered for landscape
      y += 50;
      const itemHeaders = ['ITEM', 'Nº ESTOQUE', 'DESCRIÇÃO DO MATERIAL', 'REFERÊNCIA', 'FABRICANTE', 'QUANT', 'QTD MIN', 'QTD MAX', 'OBS'];
      const itemWidths = [50, 90, 150, 90, 90, 60, 60, 60, 90];
      x = 30;

      // Items header
      itemHeaders.forEach((header, i) => {
        doc.rect(x, y, itemWidths[i], 25).stroke();
        doc.fontSize(7).font('Helvetica-Bold').text(header, x + 2, y + 2);
        x += itemWidths[i];
      });

      // Items data
      recommendation.items.forEach((recItem, index) => {
        y += 25;
        x = 50;
        

        
        const itemData = [
          (index + 1).toString(),                              // ITEM
          recItem.item.description.substring(0, 20),           // DESCRIÇÃO DO MATERIAL
          recItem.item.commercialReference || '',              // REFERÊNCIA
          recItem.item.materialType || 'equipamento',          // FABRICANTE
          recItem.suggestedQuantity.toString(),                // QUANT
          recItem.item.minQuantity?.toString() || '1',         // QTD MIN
          recItem.item.maxQuantity?.toString() || '2',         // QTD MAX
          recItem.item.erpCode || 'Pendente',                  // Nº ESTOQUE
          recItem.item.criticality || 'Média'                  // OBS
        ];



        // Render each column individually for better control
        for (let i = 0; i < itemData.length; i++) {
          doc.rect(x, y, itemWidths[i], 25).stroke();
          
          let textToRender = '';
          switch (i) {
            case 0: // ITEM
              textToRender = (index + 1).toString();
              break;
            case 1: // Nº ESTOQUE - MOVED TO POSITION 1
              textToRender = recItem.item.erpCode || 'Pendente';
              break;
            case 2: // DESCRIÇÃO DO MATERIAL
              textToRender = recItem.item.description.substring(0, 20);
              break;
            case 3: // REFERÊNCIA
              textToRender = recItem.item.commercialReference || '';
              break;
            case 4: // FABRICANTE
              textToRender = recItem.item.materialType || 'equipamento';
              break;
            case 5: // QUANT
              textToRender = recItem.suggestedQuantity.toString();
              break;
            case 6: // QTD MIN
              textToRender = recItem.item.minQuantity?.toString() || '1';
              break;
            case 7: // QTD MAX
              textToRender = recItem.item.maxQuantity?.toString() || '2';
              break;
            case 8: // OBS
              textToRender = recItem.item.criticality || 'Média';
              break;
            default:
              textToRender = '';
          }
          
          doc.fontSize(7).font('Helvetica').text(textToRender, x + 2, y + 2);
          x += itemWidths[i];
        }
      });

      // Bottom sections
      y += 50;
      
      // Material type checkboxes
      doc.fontSize(10).font('Helvetica-Bold').text('TIPO DO MATERIAL', 50, y);
      doc.fontSize(8).font('Helvetica').text('☐ SOBRESSALENTE', 50, y + 15);
      doc.text('☑ MAT. PADRONIZADO', 50, y + 30);
      doc.text('☐ MAT. TRANSFORMAÇÃO', 50, y + 45);
      doc.text('☑ MAT. DIVERSOS', 50, y + 60);

      // Procedência checkboxes
      doc.fontSize(10).font('Helvetica-Bold').text('PROCEDÊNCIA', 200, y);
      doc.fontSize(8).font('Helvetica').text('☐ NACIONAL', 200, y + 15);
      doc.text('☐ NACIONALIZADO', 200, y + 30);
      doc.text('☑ IMPORTADO', 200, y + 45);

      // Aplicação
      doc.fontSize(10).font('Helvetica-Bold').text('APLICAÇÃO', 350, y);
      doc.rect(350, y + 15, 150, 50).stroke();
      doc.fontSize(8).font('Helvetica').text('USO EXCLUSIVO ITF Chemical', 355, y + 30);

      // Signatures
      y += 100;
      doc.fontSize(10).font('Helvetica-Bold').text('SOLICITANTE', 50, y);
      doc.fontSize(8).font('Helvetica').text(`Usuário Solicitante - ${recommendation.createdAt?.toLocaleDateString('pt-BR')}`, 50, y + 15);

      doc.fontSize(10).font('Helvetica-Bold').text('GESTOR APROVADOR', 300, y);
      const approverText = recommendation.status === 'approved' && recommendation.approverId && recommendation.approvedAt
        ? `Usuário Gestor - ${new Date(recommendation.approvedAt).toLocaleDateString('pt-BR')}`
        : 'Usuário Gestor - 08/06/2025';
      doc.fontSize(8).font('Helvetica').text(approverText, 300, y + 15);

      // Footer
      y += 50;
      doc.fontSize(8).font('Helvetica').text('TheStock — um produto oficial da ThePrompt | A1620 Nº MGO-001', 50, y);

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
