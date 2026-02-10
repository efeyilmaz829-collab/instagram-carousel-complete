import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Table pour stocker l'historique des carrousels générés
 */
export const carousels = mysqlTable("carousels", {
  id: int("id").autoincrement().primaryKey(),
  subject: text("subject").notNull(), // Sujet du carrousel (ex: "Meta Metaverse 88 milliards")
  topic: text("topic").notNull(), // Catégorie (ex: "business", "ecommerce", "success_story")
  slides: json("slides").$type<string[]>().notNull(), // URLs des 8 images sur S3
  keywords: json("keywords").$type<string[]>(), // Mots-clés en OR utilisés
  sourceUrl: text("sourceUrl"), // URL de l'article source si applicable
  status: mysqlEnum("status", ["generated", "uploaded", "published", "failed"]).default("generated").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Carousel = typeof carousels.$inferSelect;
export type InsertCarousel = typeof carousels.$inferInsert;

/**
 * Table pour stocker les feedbacks utilisateur sur les carrousels
 */
export const feedbacks = mysqlTable("feedbacks", {
  id: int("id").autoincrement().primaryKey(),
  carouselId: int("carouselId").notNull(), // Référence au carrousel évalué
  rating: int("rating").notNull(), // Note de 1 à 5
  comment: text("comment"), // Commentaire général
  storytellingIssues: text("storytellingIssues"), // Problèmes de storytelling identifiés
  copywritingIssues: text("copywritingIssues"), // Problèmes de copywriting
  keywordIssues: text("keywordIssues"), // Problèmes de sélection des mots-clés
  suggestions: text("suggestions"), // Suggestions d'amélioration
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Feedback = typeof feedbacks.$inferSelect;
export type InsertFeedback = typeof feedbacks.$inferInsert;

/**
 * Table pour tracker l'évolution du prompt LLM au fil du temps
 */
export const promptHistory = mysqlTable("promptHistory", {
  id: int("id").autoincrement().primaryKey(),
  version: int("version").notNull(), // Numéro de version du prompt
  systemPrompt: text("systemPrompt").notNull(), // Prompt système complet
  userPromptTemplate: text("userPromptTemplate").notNull(), // Template du prompt utilisateur
  improvements: text("improvements"), // Description des améliorations apportées
  basedOnFeedbacks: json("basedOnFeedbacks").$type<number[]>(), // IDs des feedbacks qui ont motivé ce changement
  avgRatingBefore: int("avgRatingBefore"), // Note moyenne avant ce changement
  avgRatingAfter: int("avgRatingAfter"), // Note moyenne après ce changement
  isActive: mysqlEnum("isActive", ["yes", "no"]).default("no").notNull(), // Version actuellement utilisée
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PromptHistory = typeof promptHistory.$inferSelect;
export type InsertPromptHistory = typeof promptHistory.$inferInsert;