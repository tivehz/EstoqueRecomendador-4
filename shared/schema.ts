import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  code: text("code").unique(),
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
  attachments: text("attachments").array(),
  createdAt: timestamp("created_at").defaultNow(),
  approvedAt: timestamp("approved_at"),
});

export const recommendationItems = pgTable("recommendation_items", {
  id: serial("id").primaryKey(),
  recommendationId: integer("recommendation_id").references(() => recommendations.id),
  itemId: integer("item_id").references(() => items.id),
  suggestedQuantity: integer("suggested_quantity").notNull(),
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
