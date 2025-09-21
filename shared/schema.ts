import { sql } from "drizzle-orm";
import { pgTable, text, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Tuner settings interface (moved here to break circular dependency)
export interface TuningPreset {
  id: string;
  name: string;
  strings: string[];
  instrument: "guitar" | "bass";
}

export interface TunerSettings {
  referenceA: number;
  tuningPreset: TuningPreset;
  noiseGate: number;
  hapticFeedback: boolean;
  instrument: "guitar" | "bass";
  selectedString: number;
}

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
