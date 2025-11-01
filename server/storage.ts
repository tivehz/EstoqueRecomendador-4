import { users, items, recommendations, recommendationItems, type User, type InsertUser, type Item, type Recommendation, type RecommendationItem, type InsertItem, type InsertRecommendation, type InsertRecommendationItem, type RecommendationWithItems } from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, or, and, ilike } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  initializeDemoUsers(): Promise<void>;
  authenticateUser(email: string, password: string): Promise<User | null>;
  createPasswordResetToken(email: string): Promise<string | null>;
  resetPassword(token: string, newPassword: string): Promise<boolean>;
  changePassword(email: string, currentPassword: string, newPassword: string): Promise<boolean>;
  
  // Items
  getItems(page?: number, limit?: number, search?: string, status?: string, materialType?: string): Promise<{ items: Item[]; total: number; page: number; totalPages: number }>;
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
  rejectRecommendation(id: number, approverId: string, rejectionReason?: string): Promise<Recommendation>;
  
  // Statistics
  getStats(): Promise<{
    totalItems: number;
    pendingRecommendations: number;
    approvedRecommendations: number;
    criticalItems: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async initializeDemoUsers(): Promise<void> {
    // Check if users already exist
    const existingUsers = await db.select().from(users);
    if (existingUsers.length > 0) return;

    // Create demo user
    await db.insert(users).values([
      {
        email: "steven_martins@live.com",
        password: "senha123", // In production, this should be hashed
        name: "Steven Martins",
        role: "solicitante"
      }
    ]);
  }

  async authenticateUser(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (user && user.password === password) {
      return user;
    }
    return null;
  }

  async createPasswordResetToken(email: string): Promise<string | null> {
    const user = await this.getUserByEmail(email);
    if (!user) return null;

    // Generate a random token
    const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const expiry = new Date(Date.now() + 3600000); // 1 hour from now

    await db
      .update(users)
      .set({
        resetToken: token,
        resetTokenExpiry: expiry
      })
      .where(eq(users.email, email));

    return token;
  }

  async resetPassword(token: string, newPassword: string): Promise<boolean> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.resetToken, token));

    if (!user || !user.resetTokenExpiry) return false;

    // Check if token has expired
    if (new Date() > user.resetTokenExpiry) {
      return false;
    }

    // Update password and clear reset token
    await db
      .update(users)
      .set({
        password: newPassword, // In production, hash this
        resetToken: null,
        resetTokenExpiry: null
      })
      .where(eq(users.id, user.id));

    return true;
  }

  async changePassword(email: string, currentPassword: string, newPassword: string): Promise<boolean> {
    const user = await this.getUserByEmail(email);
    if (!user) return false;

    // Verify current password
    if (user.password !== currentPassword) {
      return false;
    }

    // Update password
    await db
      .update(users)
      .set({
        password: newPassword // In production, hash this
      })
      .where(eq(users.email, email));

    return true;
  }

  async getItems(
    page: number = 1, 
    limit: number = 50, 
    search: string = "", 
    status: string = "", 
    materialType: string = ""
  ): Promise<{ items: Item[]; total: number; page: number; totalPages: number }> {
    const offset = (page - 1) * limit;
    
    // Build the query with filters
    let query = db.select().from(items);
    let countQuery = db.select({ count: sql<number>`count(*)` }).from(items);
    
    const conditions = [];
    
    if (search) {
      const searchCondition = or(
        ilike(items.description, `%${search}%`),
        ilike(items.code, `%${search}%`),
        ilike(items.commercialReference, `%${search}%`),
        ilike(items.erpCode, `%${search}%`)
      );
      if (searchCondition) conditions.push(searchCondition);
    }
    
    if (status) {
      conditions.push(eq(items.status, status));
    }
    
    if (materialType) {
      conditions.push(eq(items.materialType, materialType));
    }
    
    if (conditions.length > 0) {
      const whereCondition = conditions.length === 1 ? conditions[0] : and(...conditions);
      if (whereCondition) {
        query = query.where(whereCondition);
        countQuery = countQuery.where(whereCondition);
      }
    }
    
    // Execute queries
    const [itemsResult, countResult] = await Promise.all([
      query.orderBy(desc(items.createdAt)).limit(limit).offset(offset),
      countQuery
    ]);
    
    const total = countResult[0]?.count || 0;
    const totalPages = Math.ceil(total / limit);
    
    return {
      items: itemsResult,
      total,
      page,
      totalPages
    };
  }

  async getItem(id: number): Promise<Item | undefined> {
    const [item] = await db.select().from(items).where(eq(items.id, id));
    return item || undefined;
  }

  async createItem(insertItem: InsertItem): Promise<Item> {
    const [item] = await db
      .insert(items)
      .values({
        ...insertItem,
        code: insertItem.code || null,
        commercialReference: insertItem.commercialReference || null,
        city: insertItem.city || null,
        state: insertItem.state || null,
        status: insertItem.status || "em_uso",
      })
      .returning();
    return item;
  }

  async updateItem(id: number, updateData: Partial<InsertItem>): Promise<Item> {
    const [item] = await db
      .update(items)
      .set(updateData)
      .where(eq(items.id, id))
      .returning();
    if (!item) {
      throw new Error("Item not found");
    }
    return item;
  }

  async deleteItem(id: number): Promise<void> {
    await db.delete(items).where(eq(items.id, id));
  }

  async bulkCreateItems(itemsData: any[]): Promise<{ success: number; errors: any[] }> {
    const results = {
      success: 0,
      errors: [] as any[]
    };

    if (!Array.isArray(itemsData)) {
      results.errors.push({ error: 'Invalid input: expected array of items' });
      return results;
    }

    for (const itemData of itemsData) {
      try {
        // Check if item with same code already exists
        const existingItems = await db.select().from(items).where(eq(items.code, itemData.code)).limit(1);
        if (existingItems.length > 0) {
          results.errors.push({
            item: itemData,
            error: `Item with code ${itemData.code} already exists`
          });
          continue;
        }

        await this.createItem(itemData);
        results.success++;
      } catch (error) {
        results.errors.push({
          item: itemData,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return results;
  }

  async getRecommendations(): Promise<RecommendationWithItems[]> {
    const recommendationsWithItems = await db.query.recommendations.findMany({
      with: {
        items: {
          with: {
            item: true,
          },
        },
      },
      orderBy: desc(recommendations.createdAt),
    });

    return recommendationsWithItems.map(rec => ({
      ...rec,
      items: rec.items.map(ri => ({
        ...ri,
        item: ri.item!,
      })),
    }));
  }

  async getRecommendation(id: number): Promise<RecommendationWithItems | undefined> {
    const recommendation = await db.query.recommendations.findFirst({
      where: eq(recommendations.id, id),
      with: {
        items: {
          with: {
            item: true,
          },
        },
      },
    });

    if (!recommendation) return undefined;

    return {
      ...recommendation,
      items: recommendation.items.map(ri => ({
        ...ri,
        item: ri.item!,
      })),
    };
  }

  async createRecommendation(
    insertRecommendation: InsertRecommendation,
    items: InsertRecommendationItem[]
  ): Promise<RecommendationWithItems> {
    const [recommendation] = await db
      .insert(recommendations)
      .values({
        ...insertRecommendation,
        status: insertRecommendation.status || "pending",
        costCenter: insertRecommendation.costCenter || null,
        approverId: insertRecommendation.approverId || null,
        attachments: insertRecommendation.attachments || null,
      })
      .returning();

    const recommendationItemsData = items.map(item => ({
      recommendationId: recommendation.id,
      itemId: item.itemId!,
    }));

    await db
      .insert(recommendationItems)
      .values(recommendationItemsData);

    // Fetch the complete recommendation with items
    const completeRecommendation = await this.getRecommendation(recommendation.id);
    if (!completeRecommendation) {
      throw new Error("Failed to create recommendation");
    }
    
    return completeRecommendation;
  }

  async updateRecommendation(id: number, updateData: Partial<InsertRecommendation>): Promise<Recommendation> {
    const [recommendation] = await db
      .update(recommendations)
      .set(updateData)
      .where(eq(recommendations.id, id))
      .returning();
    if (!recommendation) {
      throw new Error("Recommendation not found");
    }
    return recommendation;
  }

  async approveRecommendation(id: number, approverId: string): Promise<Recommendation> {
    const [recommendation] = await db
      .update(recommendations)
      .set({
        status: "approved",
        approverId,
        approvedAt: new Date(),
      })
      .where(eq(recommendations.id, id))
      .returning();
    if (!recommendation) {
      throw new Error("Recommendation not found");
    }
    return recommendation;
  }

  async rejectRecommendation(id: number, approverId: string, rejectionReason?: string): Promise<Recommendation> {
    const [recommendation] = await db
      .update(recommendations)
      .set({
        status: "rejected",
        approverId,
        rejectionReason,
        approvedAt: new Date(),
      })
      .where(eq(recommendations.id, id))
      .returning();
    if (!recommendation) {
      throw new Error("Recommendation not found");
    }
    return recommendation;
  }

  async getStats(): Promise<{
    totalItems: number;
    pendingRecommendations: number;
    approvedRecommendations: number;
    criticalItems: number;
  }> {
    const [itemsCount] = await db.select({ count: sql<number>`count(*)` }).from(items);
    const [pendingCount] = await db.select({ count: sql<number>`count(*)` }).from(recommendations).where(eq(recommendations.status, "pending"));
    const [approvedCount] = await db.select({ count: sql<number>`count(*)` }).from(recommendations).where(eq(recommendations.status, "approved"));
    const [criticalCount] = await db.select({ count: sql<number>`count(*)` }).from(items).where(eq(items.criticality, "critica"));

    return {
      totalItems: itemsCount?.count || 0,
      pendingRecommendations: pendingCount?.count || 0,
      approvedRecommendations: approvedCount?.count || 0,
      criticalItems: criticalCount?.count || 0,
    };
  }
}

export const storage = new DatabaseStorage();