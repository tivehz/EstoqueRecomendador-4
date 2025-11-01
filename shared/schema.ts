import { pgTable, text, serial, integer, boolean, timestamp, varchar } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table for authentication
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  role: varchar("role", { length: 20 }).notNull().default("solicitante"), // "solicitante" or "gestor"
  resetToken: varchar("reset_token", { length: 255 }),
  resetTokenExpiry: timestamp("reset_token_expiry"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  code: text("code").unique(),
  erpCode: text("erp_code"),
  description: text("description").notNull(),
  commercialReference: text("commercial_reference"),
  unitOfMeasure: text("unit_of_measure").notNull(),
  minQuantity: integer("min_quantity").notNull(),
  maxQuantity: integer("max_quantity").notNull(),
  materialType: text("material_type").notNull(),
  origin: text("origin").notNull(),
  usageArea: text("usage_area").notNull(),
  purpose: text("purpose").notNull(),
  criticality: text("criticality").notNull(),
  status: text("status").notNull().default("em_uso"),
  city: text("city"),
  state: text("state"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const recommendations = pgTable("recommendations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  costCenter: text("cost_center"),
  type: text("type").notNull(),
  justification: text("justification").notNull(),
  status: text("status").notNull().default("pending"),
  requesterId: text("requester_id").notNull(),
  approverId: text("approver_id"),
  rejectionReason: text("rejection_reason"),
  attachments: text("attachments").array(),
  createdAt: timestamp("created_at").defaultNow(),
  approvedAt: timestamp("approved_at"),
});

export const recommendationItems = pgTable("recommendation_items", {
  id: serial("id").primaryKey(),
  recommendationId: integer("recommendation_id").references(() => recommendations.id),
  itemId: integer("item_id").references(() => items.id),
});

// Relations
export const itemsRelations = relations(items, ({ many }) => ({
  recommendationItems: many(recommendationItems),
}));

export const recommendationsRelations = relations(recommendations, ({ many }) => ({
  items: many(recommendationItems),
}));

export const recommendationItemsRelations = relations(recommendationItems, ({ one }) => ({
  recommendation: one(recommendations, {
    fields: [recommendationItems.recommendationId],
    references: [recommendations.id],
  }),
  item: one(items, {
    fields: [recommendationItems.itemId],
    references: [items.id],
  }),
}));

export const insertItemSchema = createInsertSchema(items).omit({
  id: true,
  createdAt: true,
});

export const insertRecommendationSchema = createInsertSchema(recommendations).omit({
  id: true,
  createdAt: true,
  approvedAt: true,
});

export const insertRecommendationItemSchema = createInsertSchema(recommendationItems).omit({
  id: true,
});

export type Item = typeof items.$inferSelect;
export type InsertItem = z.infer<typeof insertItemSchema>;
export type Recommendation = typeof recommendations.$inferSelect;
export type InsertRecommendation = z.infer<typeof insertRecommendationSchema>;
export type RecommendationItem = typeof recommendationItems.$inferSelect;
export type InsertRecommendationItem = z.infer<typeof insertRecommendationItemSchema>;

export interface RecommendationWithItems extends Recommendation {
  items: (RecommendationItem & { item: Item })[];
}

// User schemas and types
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;


// License cache table
export const licenseCache = pgTable("license_cache", {
  id: serial("id").primaryKey(),
  companyId: varchar("company_id", { length: 50 }).notNull(),
  isValid: boolean("is_valid").notNull(),
  maxUsers: integer("max_users").notNull(),
  currentUsers: integer("current_users").notNull(),
  checkedAt: timestamp("checked_at").defaultNow().notNull(),
});
