import {
  type User, type InsertUser,
  type Admin, type InsertAdmin, type AdminCreate,
  type Reminder, type InsertReminder,
  type GameScore, type InsertGameScore,
  type MediaFile, type InsertMediaFile,
  type ChatMessage, type InsertChatMessage,
  type DailyMetrics, type InsertDailyMetrics,
  type Municipality, type InsertMunicipality
} from "@shared/schema";
import { db } from "./db";
import {
  municipalities,
  users,
  admins,
  reminders,
  gameScores,
  mediaFiles,
  chatMessages,
  dailyMetrics
} from "@shared/schema";
import { eq, desc, and, gte, lte, sql, lt } from "drizzle-orm";
import bcrypt from "bcrypt";
import { nanoid } from "nanoid";


export interface IStorage {
  // Usuarios
  getUser(id: string): Promise<User | undefined>;
  getUserByName(name: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  deleteUser(id: string): Promise<boolean>;

  // Administradores
  getAdminByEmail(email: string): Promise<Admin | undefined>;
  createAdmin(admin: AdminCreate & { municipalityId?: string }): Promise<Admin>;
  verifyAdminPassword(email: string, password: string): Promise<Admin | null>;

  // Municipios
  createMunicipality(data: InsertMunicipality): Promise<Municipality>;
  getMunicipality(id: string): Promise<Municipality | null>;
  getAllMunicipalities(): Promise<Municipality[]>;
  updateMunicipality(id: string, data: Partial<InsertMunicipality>): Promise<Municipality | null>;
  deleteMunicipality(id: string): Promise<boolean>;


  // Recordatorios
  getUserReminders(userId: string): Promise<Reminder[]>;
  getReminderById(id: string): Promise<Reminder | undefined>;
  createReminder(reminder: InsertReminder): Promise<Reminder>;
  updateReminder(id: string, updates: Partial<InsertReminder>): Promise<Reminder | undefined>;
  deleteReminder(id: string): Promise<boolean>;
  markReminderCompleted(id: string): Promise<Reminder | undefined>;
  getReminderStats(userId: string): Promise<{
    total: number;
    completed: number;
    pending: number;
    overdue: number;
    byCategory: { [key: string]: number };
    byPriority: { [key: string]: number };
  }>;
  getUpcomingReminders(userId: string): Promise<Reminder[]>;
  getOverdueReminders(userId: string): Promise<Reminder[]>;

  // Puntuaciones de juegos
  getUserGameScores(userId: string, gameType?: string): Promise<GameScore[]>;
  createGameScore(score: InsertGameScore): Promise<GameScore>;
  getUserBestScore(userId: string, gameType: string): Promise<GameScore | undefined>;

  // Archivos multimedia
  getUserMediaFiles(userId: string): Promise<MediaFile[]>;
  getMediaFileById(id: string): Promise<MediaFile | undefined>;
  createMediaFile(file: InsertMediaFile): Promise<MediaFile>;
  updateMediaFile(id: string, updates: Partial<InsertMediaFile>): Promise<MediaFile | undefined>;
  deleteMediaFile(id: string): Promise<boolean>;
  getUserFavoriteMedia(userId: string): Promise<MediaFile[]>;
  getMediaStats(userId: string): Promise<{
    total: number;
    images: number;
    videos: number;
    favorites: number;
    totalSize: number;
    byMimeType: { [key: string]: number };
  }>;
  searchUserMedia(userId: string, filters: {
    query?: string;
    mimeType?: string;
    isFavorite?: boolean;
  }): Promise<MediaFile[]>;

  // Chat
  getUserChatMessages(userId: string, limit?: number): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;

  // Métricas
  getUserMetrics(userId: string, startDate: Date, endDate: Date): Promise<any>;
  upsertDailyMetrics(metrics: InsertDailyMetrics): Promise<DailyMetrics>;
  incrementUserActivity(userId: string, activity: string): Promise<void>;
}

export class DbStorage implements IStorage {
  // Usuarios
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByName(name: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.name, name));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [created] = await db.insert(users).values(user).returning();
    return created;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.isActive, true));
  }

  async deleteUser(id: string): Promise<boolean> {
    try {
      // Delete user - cascade will handle related records automatically
      const result = await db.delete(users).where(eq(users.id, id));
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error('Error in deleteUser:', error);
      throw error;
    }
  }

  // Administradores
  async getAdminByEmail(email: string): Promise<Admin | undefined> {
    const [admin] = await db.select().from(admins).where(eq(admins.email, email));
    return admin;
  }

  async createAdmin(admin: AdminCreate & { municipalityId?: string | null }): Promise<Admin> {
    console.log('📝 Creating admin with data:', {
      email: admin.email,
      name: admin.name,
      municipalityId: admin.municipalityId
    });

    const hashedPassword = await bcrypt.hash(admin.password, 10);
    const [created] = await db
      .insert(admins)
      .values({
        email: admin.email,
        name: admin.name,
        passwordHash: hashedPassword,
        municipalityId: admin.municipalityId || null
      })
      .returning();
    
    console.log('✅ Admin created with municipalityId:', created.municipalityId);
    return created;
  }

  async verifyAdminPassword(email: string, password: string): Promise<Admin | null> {
    const admin = await this.getAdminByEmail(email);
    if (!admin) return null;

    const isValid = await bcrypt.compare(password, admin.passwordHash);
    return isValid ? admin : null;
  }

  // Municipios
  async createMunicipality(data: InsertMunicipality): Promise<Municipality> {
    const municipalityData = {
      ...data,
      id: data.id || nanoid(), // Usar ID proporcionado o generar uno nuevo
    };
    const [municipality] = await db.insert(municipalities).values(municipalityData).returning();
    return municipality;
  }

  async getMunicipality(id: string): Promise<Municipality | null> {
    const [municipality] = await db.select().from(municipalities).where(eq(municipalities.id, id)).limit(1);
    return municipality || null;
  }

  async getAllMunicipalities(): Promise<Municipality[]> {
    return db.select().from(municipalities).orderBy(desc(municipalities.createdAt));
  }

  async updateMunicipality(id: string, data: Partial<InsertMunicipality>): Promise<Municipality | null> {
    const [municipality] = await db.update(municipalities).set(data).where(eq(municipalities.id, id)).returning();
    return municipality || null;
  }

  async deleteMunicipality(id: string): Promise<boolean> {
    const result = await db.delete(municipalities).where(eq(municipalities.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Recordatorios
  async getUserReminders(userId: string): Promise<Reminder[]> {
    return await db
      .select()
      .from(reminders)
      .where(eq(reminders.userId, userId))
      .orderBy(desc(reminders.dateTime));
  }

  async getReminderById(id: string): Promise<Reminder | undefined> {
    const [reminder] = await db.select().from(reminders).where(eq(reminders.id, id));
    return reminder;
  }

  async createReminder(reminder: InsertReminder): Promise<Reminder> {
    const [created] = await db.insert(reminders).values(reminder).returning();
    return created;
  }

  async updateReminder(id: string, updates: Partial<InsertReminder>): Promise<Reminder | undefined> {
    const [updated] = await db
      .update(reminders)
      .set(updates)
      .where(eq(reminders.id, id))
      .returning();
    return updated;
  }



  async deleteReminder(id: string): Promise<boolean> {
    const result = await db.delete(reminders).where(eq(reminders.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async markReminderCompleted(id: string): Promise<Reminder | undefined> {
    const [updated] = await db
      .update(reminders)
      .set({ isCompleted: true, completedAt: new Date() })
      .where(eq(reminders.id, id))
      .returning();
    return updated;
  }

  async getReminderStats(userId: string): Promise<{
    total: number;
    completed: number;
    pending: number;
    overdue: number;
    byCategory: { [key: string]: number };
    byPriority: { [key: string]: number };
  }> {
    const userReminders = await this.getUserReminders(userId);
    const now = new Date();

    const stats = {
      total: userReminders.length,
      completed: 0,
      pending: 0,
      overdue: 0,
      byCategory: {} as { [key: string]: number },
      byPriority: {} as { [key: string]: number }
    };

    userReminders.forEach(reminder => {
      // Contadores básicos
      if (reminder.isCompleted) {
        stats.completed++;
      } else if (reminder.dateTime < now) {
        stats.overdue++;
      } else {
        stats.pending++;
      }

      // Por categoría
      const category = reminder.category || 'general';
      stats.byCategory[category] = (stats.byCategory[category] || 0) + 1;

      // Por prioridad
      const priority = reminder.priority || 'normal';
      stats.byPriority[priority] = (stats.byPriority[priority] || 0) + 1;
    });

    return stats;
  }

  async getOverdueReminders(userId: string): Promise<Reminder[]> {
    const now = new Date();

    return await db
      .select()
      .from(reminders)
      .where(
        and(
          eq(reminders.userId, userId),
          eq(reminders.isCompleted, false),
          sql`${reminders.dateTime} < ${now}`
        )
      )
      .orderBy(reminders.dateTime);
  }

  async getUpcomingReminders(userId: string): Promise<Reminder[]> {
    const now = new Date();
    const oneWeekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    return await db
      .select()
      .from(reminders)
      .where(
        and(
          eq(reminders.userId, userId),
          eq(reminders.isCompleted, false),
          gte(reminders.dateTime, now),
          lte(reminders.dateTime, oneWeekFromNow)
        )
      )
      .orderBy(reminders.dateTime);
  }

  // Puntuaciones de juegos
  async getUserGameScores(userId: string, gameType?: string): Promise<GameScore[]> {
    const conditions = [eq(gameScores.userId, userId)];

    if (gameType) {
      conditions.push(eq(gameScores.gameType, gameType));
    }

    return await db
      .select()
      .from(gameScores)
      .where(and(...conditions))
      .orderBy(desc(gameScores.completedAt));
  }

  async createGameScore(score: InsertGameScore): Promise<GameScore> {
    const [created] = await db.insert(gameScores).values(score).returning();
    return created;
  }

  async getUserBestScore(userId: string, gameType: string): Promise<GameScore | undefined> {
    const [best] = await db
      .select()
      .from(gameScores)
      .where(and(eq(gameScores.userId, userId), eq(gameScores.gameType, gameType)))
      .orderBy(desc(gameScores.score))
      .limit(1);
    return best;
  }

  // Archivos multimedia
  async getUserMediaFiles(userId: string): Promise<MediaFile[]> {
    return await db
      .select()
      .from(mediaFiles)
      .where(eq(mediaFiles.userId, userId))
      .orderBy(desc(mediaFiles.uploadedAt));
  }

  async getMediaFileById(id: string): Promise<MediaFile | undefined> {
    const [file] = await db.select().from(mediaFiles).where(eq(mediaFiles.id, id));
    return file;
  }

  async createMediaFile(file: InsertMediaFile): Promise<MediaFile> {
    const [created] = await db.insert(mediaFiles).values(file).returning();
    return created;
  }

  async updateMediaFile(id: string, updates: Partial<InsertMediaFile>): Promise<MediaFile | undefined> {
    const [updated] = await db
      .update(mediaFiles)
      .set(updates)
      .where(eq(mediaFiles.id, id))
      .returning();
    return updated;
  }

  async deleteMediaFile(id: string): Promise<boolean> {
    const result = await db.delete(mediaFiles).where(eq(mediaFiles.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getUserFavoriteMedia(userId: string): Promise<MediaFile[]> {
    return await db
      .select()
      .from(mediaFiles)
      .where(
        and(
          eq(mediaFiles.userId, userId),
          eq(mediaFiles.isFavorite, true)
        )
      )
      .orderBy(desc(mediaFiles.uploadedAt));
  }

  async getMediaStats(userId: string): Promise<{
    total: number;
    images: number;
    videos: number;
    favorites: number;
    totalSize: number;
    byMimeType: { [key: string]: number };
  }> {
    const userFiles = await this.getUserMediaFiles(userId);

    const stats = {
      total: userFiles.length,
      images: 0,
      videos: 0,
      favorites: 0,
      totalSize: 0,
      byMimeType: {} as { [key: string]: number }
    };

    userFiles.forEach(file => {
      // Contadores básicos
      if (file.isFavorite) {
        stats.favorites++;
      }

      stats.totalSize += file.size;

      // Por tipo de archivo
      if (file.mimeType.startsWith('image/')) {
        stats.images++;
      } else if (file.mimeType.startsWith('video/')) {
        stats.videos++;
      }

      // Por MIME type específico
      const mimeCategory = file.mimeType.split('/')[0] || 'otros';
      stats.byMimeType[mimeCategory] = (stats.byMimeType[mimeCategory] || 0) + 1;
    });

    return stats;
  }

  async searchUserMedia(userId: string, filters: {
    query?: string;
    mimeType?: string;
    isFavorite?: boolean;
  }): Promise<MediaFile[]> {
    const conditions = [eq(mediaFiles.userId, userId)];

    if (filters.query) {
      const searchTerm = `%${filters.query.toLowerCase()}%`;
      conditions.push(
        sql`LOWER(${mediaFiles.title}) LIKE ${searchTerm} OR LOWER(${mediaFiles.description}) LIKE ${searchTerm} OR LOWER(${mediaFiles.originalName}) LIKE ${searchTerm}`
      );
    }

    if (filters.mimeType) {
      if (filters.mimeType === 'image') {
        conditions.push(sql`${mediaFiles.mimeType} LIKE 'image/%'`);
      } else if (filters.mimeType === 'video') {
        conditions.push(sql`${mediaFiles.mimeType} LIKE 'video/%'`);
      } else {
        conditions.push(eq(mediaFiles.mimeType, filters.mimeType));
      }
    }

    if (filters.isFavorite !== undefined) {
      conditions.push(eq(mediaFiles.isFavorite, filters.isFavorite));
    }

    return await db
      .select()
      .from(mediaFiles)
      .where(and(...conditions))
      .orderBy(desc(mediaFiles.uploadedAt));
  }

  // Chat
  async getUserChatMessages(userId: string, limit: number = 50): Promise<ChatMessage[]> {
    return await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.userId, userId))
      .orderBy(desc(chatMessages.timestamp))
      .limit(limit);
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [created] = await db.insert(chatMessages).values(message).returning();
    return created;
  }

  // Métricas
  async getUserMetrics(userId: string, startDate: Date, endDate: Date): Promise<any> {
    const dailyData = await db
      .select()
      .from(dailyMetrics)
      .where(
        and(
          eq(dailyMetrics.userId, userId),
          gte(dailyMetrics.date, startDate),
          lte(dailyMetrics.date, endDate)
        )
      )
      .orderBy(dailyMetrics.date);

    // Calcular totales
    const totalMinutes = dailyData.reduce((sum, day) => sum + (day.minutesActive || 0), 0);
    const activeDays = dailyData.filter(day => (day.minutesActive || 0) > 0).length;
    const remindersViewed = dailyData.reduce((sum, day) => sum + (day.remindersViewed || 0), 0);
    const gamesPlayed = dailyData.reduce((sum, day) => sum + (day.gamesPlayed || 0), 0);
    const chatMessages = dailyData.reduce((sum, day) => sum + (day.chatMessages || 0), 0);

    // Formatear datos para el gráfico
    const dailyActivity = dailyData.map(day => ({
      day: new Date(day.date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }),
      minutes: day.minutesActive || 0
    }));

    return {
      dailyActivity,
      totalMinutes,
      activeDays,
      remindersViewed,
      gamesPlayed,
      chatMessages
    };
  }

  async upsertDailyMetrics(metrics: InsertDailyMetrics): Promise<DailyMetrics> {
    const [existing] = await db
      .select()
      .from(dailyMetrics)
      .where(
        and(
          eq(dailyMetrics.userId, metrics.userId),
          eq(sql`DATE(${dailyMetrics.date})`, sql`DATE(${metrics.date})`)
        )
      );

    if (existing) {
      const [updated] = await db
        .update(dailyMetrics)
        .set({
          minutesActive: metrics.minutesActive ?? existing.minutesActive,
          remindersViewed: metrics.remindersViewed ?? existing.remindersViewed,
          gamesPlayed: metrics.gamesPlayed ?? existing.gamesPlayed,
          chatMessages: metrics.chatMessages ?? existing.chatMessages,
          mediaViewed: metrics.mediaViewed ?? existing.mediaViewed,
        })
        .where(eq(dailyMetrics.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(dailyMetrics).values(metrics).returning();
      return created;
    }
  }

  async incrementUserActivity(userId: string, activity: string): Promise<void> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [existing] = await db
      .select()
      .from(dailyMetrics)
      .where(
        and(
          eq(dailyMetrics.userId, userId),
          eq(sql`DATE(${dailyMetrics.date})`, sql`DATE(${today})`)
        )
      );

    const increments: Partial<InsertDailyMetrics> = {};
    switch (activity) {
      case 'reminder_viewed':
        increments.remindersViewed = (existing?.remindersViewed ?? 0) + 1;
        break;
      case 'game_played':
        increments.gamesPlayed = (existing?.gamesPlayed ?? 0) + 1;
        break;
      case 'chat_message':
        increments.chatMessages = (existing?.chatMessages ?? 0) + 1;
        break;
      case 'media_viewed':
        increments.mediaViewed = (existing?.mediaViewed ?? 0) + 1;
        break;
      case 'minute_active':
        increments.minutesActive = (existing?.minutesActive ?? 0) + 1;
        break;
    }

    if (existing) {
      await db
        .update(dailyMetrics)
        .set(increments)
        .where(eq(dailyMetrics.id, existing.id));
    } else {
      await db.insert(dailyMetrics).values({
        userId,
        date: today,
        minutesActive: 0,
        remindersViewed: 0,
        gamesPlayed: 0,
        chatMessages: 0,
        mediaViewed: 0,
        ...increments
      });
    }
  }

}

export const storage = new DbStorage();