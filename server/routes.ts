import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertItemSchema, insertRecommendationSchema } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import PDFDocument from "pdfkit";

// Configure multer for file uploads
const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});

export async function registerRoutes(app: Express): Promise<Server> {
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

  app.post("/api/items", upload.single('photo'), async (req, res) => {
    try {
      const parsedData = insertItemSchema.parse(req.body);
      
      // Handle file upload
      let photoUrl = null;
      if (req.file) {
        const fileName = `${Date.now()}-${req.file.originalname}`;
        const filePath = path.join('uploads', fileName);
        fs.renameSync(req.file.path, filePath);
        photoUrl = `/uploads/${fileName}`;
      }

      const item = await storage.createItem({
        ...parsedData,
        photoUrl,
      });
      
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create item" });
    }
  });

  app.put("/api/items/:id", upload.single('photo'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const parsedData = insertItemSchema.partial().parse(req.body);
      
      // Handle file upload
      if (req.file) {
        const fileName = `${Date.now()}-${req.file.originalname}`;
        const filePath = path.join('uploads', fileName);
        fs.renameSync(req.file.path, filePath);
        parsedData.photoUrl = `/uploads/${fileName}`;
      }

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

  app.post("/api/recommendations", upload.array('attachments'), async (req, res) => {
    try {
      const { items, ...recommendationData } = req.body;
      const parsedRecommendation = insertRecommendationSchema.parse(recommendationData);
      const parsedItems = JSON.parse(items || "[]");

      // Handle file uploads
      let attachments: string[] = [];
      if (req.files && Array.isArray(req.files)) {
        attachments = req.files.map(file => {
          const fileName = `${Date.now()}-${file.originalname}`;
          const filePath = path.join('uploads', fileName);
          fs.renameSync(file.path, filePath);
          return `/uploads/${fileName}`;
        });
      }

      const recommendation = await storage.createRecommendation(
        { ...parsedRecommendation, attachments },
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
      const { approverId } = req.body;
      
      if (!approverId) {
        return res.status(400).json({ message: "Approver ID is required" });
      }

      const recommendation = await storage.rejectRecommendation(id, approverId);
      res.json(recommendation);
    } catch (error) {
      res.status(500).json({ message: "Failed to reject recommendation" });
    }
  });

  // PDF generation route
  app.get("/api/recommendations/:id/pdf", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const recommendation = await storage.getRecommendation(id);
      
      if (!recommendation) {
        return res.status(404).json({ message: "Recommendation not found" });
      }

      // Create PDF
      const doc = new PDFDocument();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="recomendacao-${id}.pdf"`);
      
      doc.pipe(res);

      // Header
      doc.fontSize(20).text('ITF CHEMICAL', 50, 50);
      doc.fontSize(16).text('RECOMENDAÇÃO - EMPRESA1', 50, 80);
      
      // Date and info
      doc.fontSize(12);
      doc.text(`DATA: ${recommendation.createdAt?.toLocaleDateString('pt-BR')}`, 50, 120);
      doc.text(`SUBSCA: Usuário Gestor`, 200, 120);
      
      // Recommendation details
      doc.text(`Gestão Emitente: ${recommendation.costCenter || 'N/A'}`, 50, 160);
      doc.text(`Centro de Custo: ${recommendation.costCenter || 'N/A'}`, 200, 160);
      doc.text(`Inspeção Recebimento: SIM`, 350, 160);
      doc.text(`Aceita Similar: NÃO`, 450, 160);

      // Items table
      let yPosition = 200;
      doc.text('ITEM', 50, yPosition);
      doc.text('DESCRIÇÃO DO MATERIAL', 100, yPosition);
      doc.text('REFERÊNCIA', 250, yPosition);
      doc.text('FABRICANTE', 350, yPosition);
      doc.text('QTD', 450, yPosition);

      yPosition += 20;
      recommendation.items.forEach((recItem, index) => {
        doc.text((index + 1).toString(), 50, yPosition);
        doc.text(recItem.item.description, 100, yPosition);
        doc.text(recItem.item.commercialReference || 'N/A', 250, yPosition);
        doc.text(recItem.item.materialType, 350, yPosition);
        doc.text(recItem.suggestedQuantity.toString(), 450, yPosition);
        yPosition += 20;
      });

      // Footer
      yPosition += 40;
      doc.text('SOLICITANTE', 50, yPosition);
      doc.text(`${recommendation.requesterId} - ${recommendation.createdAt?.toLocaleDateString('pt-BR')}`, 50, yPosition + 20);
      
      doc.text('GESTOR APROVADOR', 300, yPosition);
      if (recommendation.status === 'approved') {
        doc.text(`${recommendation.approverId} - ${recommendation.approvedAt?.toLocaleDateString('pt-BR')}`, 300, yPosition + 20);
      }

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

  // Serve uploaded files
  app.use('/uploads', (req, res, next) => {
    const filePath = path.join(process.cwd(), 'uploads', req.path);
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      res.status(404).json({ message: "File not found" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
