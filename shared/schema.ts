import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Municipios
export const municipalities = pgTable("municipalities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  photo: text("photo"), // URL de la foto del municipio
  createdAt: timestamp("created_at").defaultNow(),
});

// Usuarios principales (personas mayores)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email"),
  photo: text("photo"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  // Configuraciones de accesibilidad
  largeText: boolean("large_text").default(false),
  highContrast: boolean("high_contrast").default(false),
  voiceEnabled: boolean("voice_enabled").default(true),
  // Consentimientos RGPD
  familyConsent: boolean("family_consent").default(false),
  municipalConsent: boolean("municipal_consent").default(false),
  // Campos adicionales para soporte
  pin: text("pin"), // PIN para acceso rápido o confirmación
  adminId: varchar("admin_id"), // Referencia a un administrador si aplica
});

// Administradores del sistema
export const admins = pgTable("admins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  municipalityId: varchar("municipality_id").references(() => municipalities.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Recordatorios
export const reminders = pgTable("reminders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  dateTime: timestamp("date_time").notNull(),
  isCompleted: boolean("is_completed").default(false),
  completedAt: timestamp("completed_at"),
  category: text("category").default("general"), // medicina, cita, personal, etc.
  priority: text("priority").default("normal"), // high, normal, low
  recurrency: text("recurrency").default("none"), // none, daily, weekly, monthly
  createdAt: timestamp("created_at").defaultNow(),
});

// Puntuaciones de juegos
export const gameScores = pgTable("game_scores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  gameType: text("game_type").notNull(), // memory, puzzle, etc.
  score: integer("score").notNull(),
  timeSeconds: integer("time_seconds").notNull(),
  difficulty: text("difficulty").default("normal"),
  completedAt: timestamp("completed_at").defaultNow(),
});

// Archivos multimedia para la galería
export const mediaFiles = pgTable("media_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  size: integer("size").notNull(),
  url: text("url").notNull(),
  thumbnail: text("thumbnail"), // URL del thumbnail (especialmente para videos)
  title: text("title"),
  description: text("description"),
  isFavorite: boolean("is_favorite").default(false),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
});

// Conversaciones del asistente virtual
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  sender: text("sender").notNull(), // 'user' | 'assistant'
  timestamp: timestamp("timestamp").defaultNow(),
});

// Métricas de actividad diaria
export const dailyMetrics = pgTable("daily_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  date: timestamp("date").notNull(),
  minutesActive: integer("minutes_active").default(0),
  remindersViewed: integer("reminders_viewed").default(0),
  gamesPlayed: integer("games_played").default(0),
  chatMessages: integer("chat_messages").default(0),
  mediaViewed: integer("media_viewed").default(0),
});

// Tabla para personas de apoyo
export const supportPersons = pgTable("support_persons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(), // Almacenar hash de contraseña, no la contraseña en claro
  name: text("name").notNull(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }), // FK a la tabla de usuarios
  createdAt: timestamp("created_at").defaultNow(),
});

// Tabla para mensajes de soporte
export const supportMessages = pgTable("support_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fromSupportId: varchar("from_support_id").references(() => supportPersons.id, { onDelete: "set null" }), // Puede ser null si el mensaje es del usuario
  toUserId: varchar("to_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  type: text("type").notNull(), // 'text', 'image', 'video', 'audio'
  mediaUrl: text("media_url"), // URL del medio si el tipo no es 'text'
  seen: boolean("seen").default(false), // Indica si el mensaje ha sido visto por el destinatario
  createdAt: timestamp("created_at").defaultNow(),
});


// Esquemas de inserción y tipos
export const insertMunicipalitySchema = createInsertSchema(municipalities).omit({
  createdAt: true,
}).extend({
  id: z.string().optional(), // Permitir especificar ID personalizado
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertAdminSchema = createInsertSchema(admins).omit({
  id: true,
  createdAt: true,
});

// Esquema especial para crear admin con password en claro
export const adminCreateSchema = z.object({
  email: z.string().email('Email inválido'),
  name: z.string().min(1, 'Nombre requerido'),
  password: z.string().min(6, 'Contraseña debe tener al menos 6 caracteres')
});

// Esquema para login
export const adminLoginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Contraseña requerida')
});

export const insertReminderSchema = createInsertSchema(reminders).omit({
  id: true,
  createdAt: true,
  completedAt: true,
}).extend({
  dateTime: z.string().datetime().transform((str) => new Date(str))
});

export const insertGameScoreSchema = createInsertSchema(gameScores).omit({
  id: true,
  completedAt: true,
});

export const insertMediaFileSchema = createInsertSchema(mediaFiles).omit({
  id: true,
  uploadedAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  timestamp: true,
});

export const insertDailyMetricsSchema = createInsertSchema(dailyMetrics).omit({
  id: true,
});

// Esquemas de validación para nuevas tablas de soporte
export const insertSupportPersonSchema = createInsertSchema(supportPersons).omit({
  id: true,
  createdAt: true,
  passwordHash: true, // No se inserta directamente el hash, se genera en el servicio
}).extend({
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'), // Campo para la contraseña en claro
  userId: z.string().min(1, 'El ID de usuario es requerido'),
});

export const selectSupportPersonSchema = createSelectSchema(supportPersons);
export type SelectSupportPerson = typeof supportPersons.$inferSelect;
export type InsertSupportPerson = typeof supportPersons.$inferInsert; // Tipo para la inserción sin hash

// Esquema para la creación/actualización de mensajes de soporte
export const insertSupportMessageSchema = createInsertSchema(supportMessages).omit({
  id: true,
  createdAt: true,
  seen: true, // El campo 'seen' se maneja por separado o se establece a false por defecto
}).extend({
  fromSupportId: z.string().nullable(), // Permite que sea nulo si el remitente es el usuario
  toUserId: z.string().min(1, 'El ID de usuario es requerido'),
  content: z.string().min(1, 'El contenido del mensaje es requerido'),
  type: z.enum(['text', 'image', 'video', 'audio']), // Asegura que el tipo sea uno de los permitidos
  mediaUrl: z.string().nullable(), // URL opcional para medios
});

export const selectSupportMessageSchema = createSelectSchema(supportMessages);
export type SelectSupportMessage = typeof supportMessages.$inferSelect;
export type InsertSupportMessage = typeof supportMessages.$inferInsert; // Tipo para la inserción


// Tipos TypeScript
export type InsertMunicipality = z.infer<typeof insertMunicipalitySchema>;
export type Municipality = typeof municipalities.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertAdmin = z.infer<typeof insertAdminSchema>;
export type Admin = typeof admins.$inferSelect;
export type AdminCreate = z.infer<typeof adminCreateSchema>;
export type AdminLogin = z.infer<typeof adminLoginSchema>;

export type InsertReminder = z.infer<typeof insertReminderSchema>;
export type Reminder = typeof reminders.$inferSelect;

export type InsertGameScore = z.infer<typeof insertGameScoreSchema>;
export type GameScore = typeof gameScores.$inferSelect;

export type InsertMediaFile = z.infer<typeof insertMediaFileSchema>;
export type MediaFile = typeof mediaFiles.$inferSelect;

export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;

export type InsertDailyMetrics = z.infer<typeof insertDailyMetricsSchema>;
export type DailyMetrics = typeof dailyMetrics.$inferSelect;