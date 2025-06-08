import { 
  items, 
  recommendations, 
  recommendationItems,
  type Item, 
  type InsertItem,
  type Recommendation,
  type InsertRecommendation,
  type RecommendationItem,
  type InsertRecommendationItem,
  type RecommendationWithItems
} from "@shared/schema";

export interface IStorage {
  // Items
  getItems(): Promise<Item[]>;
  getItem(id: number): Promise<Item | undefined>;
  createItem(item: InsertItem): Promise<Item>;
  updateItem(id: number, item: Partial<InsertItem>): Promise<Item>;
  deleteItem(id: number): Promise<void>;
  
  // Recommendations
  getRecommendations(): Promise<RecommendationWithItems[]>;
  getRecommendation(id: number): Promise<RecommendationWithItems | undefined>;
  createRecommendation(recommendation: InsertRecommendation, items: InsertRecommendationItem[]): Promise<RecommendationWithItems>;
  updateRecommendation(id: number, recommendation: Partial<InsertRecommendation>): Promise<Recommendation>;
  approveRecommendation(id: number, approverId: string): Promise<Recommendation>;
  rejectRecommendation(id: number, approverId: string): Promise<Recommendation>;
  
  // Statistics
  getStats(): Promise<{
    totalItems: number;
    pendingRecommendations: number;
    approvedRecommendations: number;
    criticalItems: number;
  }>;
}

export class MemStorage implements IStorage {
  private items: Map<number, Item>;
  private recommendations: Map<number, Recommendation>;
  private recommendationItems: Map<number, RecommendationItem>;
  private currentItemId: number;
  private currentRecommendationId: number;
  private currentRecommendationItemId: number;

  constructor() {
    this.items = new Map();
    this.recommendations = new Map();
    this.recommendationItems = new Map();
    this.currentItemId = 1;
    this.currentRecommendationId = 1;
    this.currentRecommendationItemId = 1;
    
    // Initialize with sample data
    this.initializeSampleData();
  }

  private initializeSampleData() {
    // Sample items
    const sampleItems: Item[] = [
      {
        id: 1,
        code: "IT001",
        description: "Parafuso Sextavado M8",
        commercialReference: "REF-6876-A",
        unitOfMeasure: "Unidade",
        minQuantity: 50,
        maxQuantity: 200,
        materialType: "sobressalente",
        origin: "nacional",
        usageArea: "Manutenção",
        purpose: "Fixação de equipamentos",
        criticality: "media",
        status: "em_uso",
        city: "Maceió",
        state: "AL",
        createdAt: new Date(),
      },
      {
        id: 2,
        code: "IT002",
        description: "Arruela Lisa M8",
        commercialReference: "REF-5433-B",
        unitOfMeasure: "Unidade",
        minQuantity: 100,
        maxQuantity: 500,
        materialType: "sobressalente",
        origin: "nacional",
        usageArea: "Manutenção",
        purpose: "Vedação de parafusos",
        criticality: "baixa",
        status: "em_uso",
        city: "Maceió",
        state: "AL",
        createdAt: new Date(),
      },
      {
        id: 3,
        code: "5001",
        description: "Reator 5001",
        commercialReference: "Exemplo",
        unitOfMeasure: "UND",
        minQuantity: 1,
        maxQuantity: 2,
        materialType: "equipamento",
        origin: "importado",
        usageArea: "PRODUÇÃO",
        purpose: "Processamento químico",
        criticality: "alta",
        status: "em_uso",
        city: "Maceió",
        state: "AL",
        createdAt: new Date(),
      },
    ];

    sampleItems.forEach(item => {
      this.items.set(item.id, item);
    });
    this.currentItemId = 4;

    // Sample recommendation
    const sampleRecommendation: Recommendation = {
      id: 1,
      name: "Novo reator",
      costCenter: "31010",
      type: "reposicao",
      justification: "Reposição do reator para manutenção preventiva",
      status: "pending",
      requesterId: "usuario_solicitante",
      approverId: null,
      attachments: [],
      createdAt: new Date("2025-06-06T10:06:52"),
      approvedAt: null,
    };

    this.recommendations.set(1, sampleRecommendation);
    this.currentRecommendationId = 2;

    // Sample recommendation item
    const sampleRecommendationItem: RecommendationItem = {
      id: 1,
      recommendationId: 1,
      itemId: 3,
      suggestedQuantity: 1,
    };

    this.recommendationItems.set(1, sampleRecommendationItem);
    this.currentRecommendationItemId = 2;
  }

  async getItems(): Promise<Item[]> {
    return Array.from(this.items.values());
  }

  async getItem(id: number): Promise<Item | undefined> {
    return this.items.get(id);
  }

  async createItem(insertItem: InsertItem): Promise<Item> {
    const id = this.currentItemId++;
    const item: Item = {
      ...insertItem,
      id,
      code: insertItem.code || null,
      commercialReference: insertItem.commercialReference || null,
      city: insertItem.city || null,
      state: insertItem.state || null,
      status: insertItem.status || "em_uso",
      createdAt: new Date(),
    };
    this.items.set(id, item);
    return item;
  }

  async updateItem(id: number, updateData: Partial<InsertItem>): Promise<Item> {
    const existingItem = this.items.get(id);
    if (!existingItem) {
      throw new Error("Item not found");
    }
    
    const updatedItem = { ...existingItem, ...updateData };
    this.items.set(id, updatedItem);
    return updatedItem;
  }

  async deleteItem(id: number): Promise<void> {
    this.items.delete(id);
  }

  async getRecommendations(): Promise<RecommendationWithItems[]> {
    const recommendationsArray = Array.from(this.recommendations.values());
    
    return recommendationsArray.map(rec => ({
      ...rec,
      items: Array.from(this.recommendationItems.values())
        .filter(ri => ri.recommendationId === rec.id)
        .map(ri => {
          const item = this.items.get(ri.itemId!);
          return {
            ...ri,
            item: item!,
          };
        }),
    }));
  }

  async getRecommendation(id: number): Promise<RecommendationWithItems | undefined> {
    const recommendation = this.recommendations.get(id);
    if (!recommendation) return undefined;

    return {
      ...recommendation,
      items: Array.from(this.recommendationItems.values())
        .filter(ri => ri.recommendationId === id)
        .map(ri => {
          const item = this.items.get(ri.itemId!);
          return {
            ...ri,
            item: item!,
          };
        }),
    };
  }

  async createRecommendation(
    insertRecommendation: InsertRecommendation,
    items: InsertRecommendationItem[]
  ): Promise<RecommendationWithItems> {
    const id = this.currentRecommendationId++;
    const recommendation: Recommendation = {
      ...insertRecommendation,
      id,
      status: insertRecommendation.status || "pending",
      costCenter: insertRecommendation.costCenter || null,
      approverId: insertRecommendation.approverId || null,
      attachments: insertRecommendation.attachments || null,
      createdAt: new Date(),
      approvedAt: null,
    };
    
    this.recommendations.set(id, recommendation);

    const recommendationItemsWithIds = items.map(item => {
      const itemId = this.currentRecommendationItemId++;
      const recItem: RecommendationItem = {
        ...item,
        id: itemId,
        recommendationId: id,
        itemId: item.itemId || null,
      };
      this.recommendationItems.set(itemId, recItem);
      return recItem;
    });

    return {
      ...recommendation,
      items: recommendationItemsWithIds.map(ri => ({
        ...ri,
        item: this.items.get(ri.itemId!)!,
      })),
    };
  }

  async updateRecommendation(id: number, updateData: Partial<InsertRecommendation>): Promise<Recommendation> {
    const existingRecommendation = this.recommendations.get(id);
    if (!existingRecommendation) {
      throw new Error("Recommendation not found");
    }
    
    const updatedRecommendation = { ...existingRecommendation, ...updateData };
    this.recommendations.set(id, updatedRecommendation);
    return updatedRecommendation;
  }

  async approveRecommendation(id: number, approverId: string): Promise<Recommendation> {
    const recommendation = this.recommendations.get(id);
    if (!recommendation) {
      throw new Error("Recommendation not found");
    }

    const updatedRecommendation = {
      ...recommendation,
      status: "approved" as const,
      approverId,
      approvedAt: new Date(),
    };
    
    this.recommendations.set(id, updatedRecommendation);
    return updatedRecommendation;
  }

  async rejectRecommendation(id: number, approverId: string): Promise<Recommendation> {
    const recommendation = this.recommendations.get(id);
    if (!recommendation) {
      throw new Error("Recommendation not found");
    }

    const updatedRecommendation = {
      ...recommendation,
      status: "rejected" as const,
      approverId,
    };
    
    this.recommendations.set(id, updatedRecommendation);
    return updatedRecommendation;
  }

  async getStats(): Promise<{
    totalItems: number;
    pendingRecommendations: number;
    approvedRecommendations: number;
    criticalItems: number;
  }> {
    const totalItems = this.items.size;
    const recommendations = Array.from(this.recommendations.values());
    const pendingRecommendations = recommendations.filter(r => r.status === "pending").length;
    const approvedRecommendations = recommendations.filter(r => r.status === "approved").length;
    const criticalItems = Array.from(this.items.values()).filter(item => item.criticality === "alta" || item.criticality === "critica").length;

    return {
      totalItems,
      pendingRecommendations,
      approvedRecommendations,
      criticalItems,
    };
  }
}

export const storage = new MemStorage();
