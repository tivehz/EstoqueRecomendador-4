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
      const fs = require("fs");
      const path = require("path");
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

      // Compact professional header
      let y = 25;
      
      // Top border
      doc.strokeColor('#2563eb').lineWidth(2).moveTo(30, y).lineTo(812, y).stroke();
      y += 15;
      
      // Header with logo space - more compact
      doc.strokeColor('#000000').lineWidth(1);
      
      // Logo placeholder
      doc.rect(30, y, 60, 45).stroke();
      doc.fontSize(7).fillColor('#666666').text('LOGO', 55, y + 18);
      doc.fillColor('#000000');
      
      // Company info - compact
      doc.fontSize(16).font('Helvetica-Bold').text('ITF CHEMICAL', 110, y + 5);
      doc.fontSize(10).font('Helvetica').text('RECOMENDAÇÃO DE ESTOQUE', 110, y + 25);
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#2563eb').text(`Nº ${recommendation.id}`, 110, y + 40);
      doc.fillColor('#000000');
      
      // Date and status - compact
      doc.fontSize(8).font('Helvetica-Bold').text('Data:', 680, y + 5);
      doc.fontSize(8).font('Helvetica').text(recommendation.createdAt?.toLocaleDateString('pt-BR') || '', 680, y + 18);
      doc.fontSize(8).font('Helvetica-Bold').text('Status:', 680, y + 30);
      doc.fontSize(8).font('Helvetica').text(recommendation.status === 'approved' ? 'APROVADO' : 'PENDENTE', 680, y + 43);
      
      y += 60;

      // Compact info table
      const infoData = [
        ['CENTRO DE CUSTO', recommendation.costCenter || '31010'],
        ['SOLICITANTE', 'Usuario Solicitante'],
        ['INSPEÇÃO RECEBIMENTO', 'SIM'],
        ['ACEITA SIMILAR', 'NÃO']
      ];
      
      let x = 30;
      const colWidth = 190;
      
      // Single row info table
      infoData.forEach((info, i) => {
        doc.strokeColor('#e2e8f0').rect(x, y, colWidth, 30).stroke();
        doc.fontSize(8).font('Helvetica-Bold').fillColor('#2563eb').text(info[0], x + 5, y + 5);
        doc.fontSize(9).font('Helvetica').fillColor('#000000').text(info[1], x + 5, y + 18);
        x += colWidth;
      });
      
      y += 40;

      // Compact items table
      const itemHeaders = ['ITEM', 'Nº ESTOQUE', 'DESCRIÇÃO DO MATERIAL', 'REFERÊNCIA', 'FABRICANTE', 'QUANT', 'QTD MIN', 'QTD MAX', 'OBS'];
      const itemWidths = [40, 80, 140, 80, 80, 50, 50, 50, 80];
      x = 30;

      // Compact header
      itemHeaders.forEach((header, i) => {
        doc.fillColor('#2563eb').rect(x, y, itemWidths[i], 20).fill();
        doc.strokeColor('#1e40af').rect(x, y, itemWidths[i], 20).stroke();
        doc.fillColor('#ffffff').fontSize(7).font('Helvetica-Bold').text(header, x + 2, y + 6);
        x += itemWidths[i];
      });
      
      doc.fillColor('#000000').strokeColor('#000000');

      // Compact items data
      recommendation.items.forEach((recItem, index) => {
        y += 20;
        x = 30;
        
        const itemData = [
          (index + 1).toString(),
          recItem.item.erpCode || 'Pendente',
          recItem.item.description.substring(0, 20),
          recItem.item.commercialReference || 'N/A',
          recItem.item.materialType || 'Equipamento',
          recItem.suggestedQuantity.toString(),
          recItem.item.minQuantity?.toString() || '1',
          recItem.item.maxQuantity?.toString() || '2',
          recItem.item.criticality || 'Média'
        ];

        for (let i = 0; i < itemData.length; i++) {
          doc.strokeColor('#e2e8f0').rect(x, y, itemWidths[i], 18).stroke();
          
          if (i === 1 && recItem.item.erpCode) {
            doc.fillColor('#10b981').fontSize(7).font('Helvetica-Bold');
          } else {
            doc.fillColor('#1e293b').fontSize(7).font('Helvetica');
          }
          
          doc.text(itemData[i], x + 2, y + 5);
          x += itemWidths[i];
        }
        
        doc.fillColor('#000000').strokeColor('#000000');
      });

      // Compact footer
      y += 30;
      
      // Classification in single row
      const classData = [
        ['TIPO DO MATERIAL', '☑ MAT. PADRONIZADO'],
        ['PROCEDÊNCIA', '☑ NACIONALIZADO'],
        ['APLICAÇÃO', 'USO EXCLUSIVO ITF Chemical']
      ];
      
      x = 30;
      const footerColWidth = 250;
      
      classData.forEach((data, i) => {
        doc.strokeColor('#e2e8f0').rect(x, y, footerColWidth, 35).stroke();
        doc.fontSize(8).font('Helvetica-Bold').fillColor('#2563eb').text(data[0], x + 5, y + 5);
        doc.fontSize(8).font('Helvetica').fillColor('#000000').text(data[1], x + 5, y + 20);
        x += footerColWidth;
      });
      
      y += 45;
      
      // Compact signatures
      doc.fontSize(8).font('Helvetica-Bold').text('SOLICITANTE:', 30, y);
      doc.fontSize(8).font('Helvetica').text('Usuario Solicitante - ' + (recommendation.createdAt?.toLocaleDateString('pt-BR') || ''), 30, y + 12);
      
      doc.fontSize(8).font('Helvetica-Bold').text('GESTOR APROVADOR:', 400, y);
      const approverText = recommendation.status === 'approved' && recommendation.approvedAt
        ? 'Usuario Gestor - ' + new Date(recommendation.approvedAt).toLocaleDateString('pt-BR')
        : 'Usuario Gestor - __/__/____';
      doc.fontSize(8).font('Helvetica').text(approverText, 400, y + 12);
      
      y += 35;
      
      // Simple footer
      doc.strokeColor('#2563eb').lineWidth(1).moveTo(30, y).lineTo(812, y).stroke();
      y += 10;
      doc.fillColor('#64748b').fontSize(7).font('Helvetica')
        .text(`ITF CHEMICAL - Recomendação #${recommendation.id} | ${new Date().toLocaleDateString('pt-BR')}`, 30, y);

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
