import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  insertUserSchema,
  adminCreateSchema,
  adminLoginSchema,
  insertReminderSchema,
  insertGameScoreSchema,
  insertMediaFileSchema,
  insertChatMessageSchema,
  admins,
  municipalities // Importar el esquema de municipios
} from "@shared/schema";
import { z } from "zod";
import { ObjectStorageService, ObjectNotFoundError, objectStorageClient } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import express from "express";
import OpenAI from "openai";
import { db } from "./db";
import { users, reminders, gameScores, chatMessages, mediaFiles, supportPersons, supportMessages } from "../shared/schema";
import { eq, desc, and, sql, inArray } from "drizzle-orm";
import { nanoid } from "nanoid";
import bcrypt from "bcrypt";
import multer from "multer";
import path from "path";
import fs from "fs/promises";

import { requireAdmin, validateUser, requireUserOwnership, validateKioskAccess, logUserActivity } from "./middleware/auth";

// Configuración de OpenAI (opcional)
const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
}) : null;

// Servir archivos públicos del object storage
export function setupStaticRoutes(app: Express) {
  app.get("/public-objects/:filePath(*)", async (req, res) => {
    const filePath = req.params.filePath;
    const objectStorageService = new ObjectStorageService();
    try {
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        return res.status(404).json({ error: "Archivo no encontrado" });
      }
      objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error("Error buscando archivo público:", error);
      return res.status(500).json({ error: "Error interno del servidor" });
    }
  });

  // Servir archivos privados del object storage (bajo ruta de usuario para autenticación)
  app.get("/api/users/:userId/objects/:objectPath(*)", validateUser, requireUserOwnership, async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      // Construir la ruta completa del objeto - eliminar duplicación de /objects/
      const objectPath = req.params.objectPath;
      const fullObjectPath = objectPath.startsWith('objects/') ? `/${objectPath}` : `/objects/${objectPath}`;
      const objectFile = await objectStorageService.getObjectEntityFile(fullObjectPath);

      // Usar el userId del contexto de autenticación establecido por validateUser
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: 'Usuario no autenticado' });
      }

      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.status(403).json({ error: 'No tienes permisos para acceder a este archivo' });
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error verificando acceso al archivo:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: 'Archivo no encontrado' });
      }
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
  });
}

export async function registerRoutes(app: Express): Promise<Server> {

  // Aplicar middleware de kiosco y logging para todas las rutas de usuario
  app.use('/api/users/:userId', validateKioskAccess, logUserActivity);

  // Configurar rutas estáticas de object storage
  setupStaticRoutes(app);

  // ============ MUNICIPIOS ============

  // Get all municipalities
  app.get('/api/municipalities', async (req, res) => {
    try {
      const allMunicipalities = await db.select().from(municipalities);
      res.json(allMunicipalities);
    } catch (error) {
      console.error('Error obteniendo municipios:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Obtener un municipio por ID
  app.get('/api/municipalities/:id', async (req, res) => {
    try {
      const municipality = await db.select().from(municipalities)
        .where(eq(municipalities.id, req.params.id))
        .limit(1);

      if (!municipality.length) {
        return res.status(404).json({ error: 'Municipio no encontrado' });
      }

      res.json(municipality[0]);
    } catch (error) {
      console.error('Error obteniendo municipio:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Crear municipio
  app.post('/api/municipalities', async (req, res) => {
    try {
      const { name, photo } = req.body;

      if (!name) {
        return res.status(400).json({ error: 'El nombre es requerido' });
      }

      const municipalityId = nanoid();
      const newMunicipality = {
        id: municipalityId,
        name,
        photo: photo || null,
      };

      await db.insert(municipalities).values(newMunicipality);
      res.status(201).json(newMunicipality);
    } catch (error) {
      console.error('Error creando municipio:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Actualizar municipio
  app.put('/api/municipalities/:id', async (req, res) => {
    try {
      const { name, photo } = req.body;

      const updated = await db.update(municipalities)
        .set({ name, photo })
        .where(eq(municipalities.id, req.params.id))
        .returning();

      if (!updated.length) {
        return res.status(404).json({ error: 'Municipio no encontrado' });
      }

      res.json(updated[0]);
    } catch (error) {
      console.error('Error actualizando municipio:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Eliminar municipio
  app.delete('/api/municipalities/:id', async (req, res) => {
    try {
      const deleted = await db.delete(municipalities)
        .where(eq(municipalities.id, req.params.id))
        .returning();

      if (!deleted.length) {
        return res.status(404).json({ error: 'Municipio no encontrado' });
      }

      res.json({ message: 'Municipio eliminado correctamente' });
    } catch (error) {
      console.error('Error eliminando municipio:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // ============ ADMINISTRADORES ============

  // Admin login
  app.post('/api/admin/login', async (req, res) => {
    const { email, password, municipalityId } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos' });
    }

    // Por ahora, credenciales fijas para demostración
    if (email === 'admin@example.com' && password === 'password') {
      const token = 'mock-jwt-token'; // En producción usar JWT real
      return res.json({
        id: 'mock-admin-id', // ID del administrador por defecto
        message: 'Login exitoso',
        token,
        admin: { email, name: 'Admin' }
      });
    }

    // Buscar en base de datos
    try {
      const admin = await storage.verifyAdminPassword(email, password);
      if (!admin) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }

      // Verificar que el admin pertenece al municipio seleccionado
      if (municipalityId && admin.municipalityId !== municipalityId) {
        return res.status(403).json({
          error: 'Este administrador pertenece a otro municipio. Por favor, seleccione el municipio correcto o contacte al administrador del sistema.'
        });
      }

      // En una implementación real, aquí se generaría un JWT
      res.json({
        id: admin.id,
        email: admin.email,
        name: admin.name,
        municipalityId: admin.municipalityId,
        token: 'mock-jwt-token'
      });

    } catch (error) {
      console.error('Error en login admin:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Create admin route (no authentication required for multiple admins)
  app.post('/api/admin/create-first', async (req, res) => {
    try {
      console.log('📨 Received admin creation request:', {
        name: req.body.name,
        email: req.body.email,
        municipalityId: req.body.municipalityId
      });

      const adminData = adminCreateSchema.parse(req.body);
      const municipalityId = req.body.municipalityId;

      // Check if email already exists
      const existingAdmin = await storage.getAdminByEmail(adminData.email);
      if (existingAdmin) {
        return res.status(400).json({ error: 'Ya existe un administrador con este correo electrónico.' });
      }

      // Verificar que el municipio existe
      if (municipalityId) {
        const municipality = await storage.getMunicipality(municipalityId);
        if (!municipality) {
          return res.status(400).json({ 
            error: 'El municipio especificado no existe. Por favor, seleccione un municipio válido o contacte al administrador del sistema.' 
          });
        }
      }

      const admin = await storage.createAdmin({
        ...adminData,
        municipalityId: municipalityId
      });

      res.status(201).json({
        id: admin.id,
        email: admin.email,
        name: admin.name,
        municipalityId: admin.municipalityId
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
      }
      console.error('Error creando admin:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Create admin route (authenticated)
  app.post('/api/admin/create', requireAdmin, async (req, res) => {
    try {
      const adminData = adminCreateSchema.parse(req.body);
      const admin = await storage.createAdmin(adminData);
      res.status(201).json({
        id: admin.id,
        email: admin.email,
        name: admin.name
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
      }
      console.error('Error creando admin:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // ============ USUARIOS ============

  // Get all users (filtered by admin or public access)
  app.get("/api/users", async (req, res) => {
    try {
      const adminId = req.query.adminId as string;
      const municipalityId = req.query.municipalityId as string;

      console.log('📨 GET /api/users - adminId:', adminId, 'municipalityId:', municipalityId);

      let allUsers;

      if (municipalityId) {
        // Obtener todos los admins del municipio
        const municipalityAdmins = await db.select().from(admins)
          .where(eq(admins.municipalityId, municipalityId));

        console.log('👥 Admins del municipio:', municipalityAdmins.map(a => ({ id: a.id, name: a.name })));

        if (municipalityAdmins.length === 0) {
          console.log('⚠️ No hay admins en este municipio');
          return res.json([]);
        }

        const adminIds = municipalityAdmins.map(admin => admin.id);

        // Si se proporciona adminId, verificar que pertenece al municipio
        if (adminId) {
          if (!adminIds.includes(adminId)) {
            console.log('❌ Admin no pertenece a este municipio');
            return res.status(403).json({ error: 'Admin no pertenece a este municipio' });
          }
          // Filtrar solo por este admin
          allUsers = await db.select().from(users).where(eq(users.adminId, adminId));
          console.log(`✅ Usuarios del admin ${adminId}:`, allUsers.length);
        } else {
          // Obtener usuarios de todos los admins del municipio
          if (adminIds.length === 1) {
            // Si solo hay un admin, usar eq en lugar de IN
            allUsers = await db.select().from(users).where(eq(users.adminId, adminIds[0]));
          } else {
            // Si hay múltiples admins, usar inArray
            allUsers = await db.select().from(users)
              .where(inArray(users.adminId, adminIds));
          }
          console.log(`✅ Usuarios de todos los admins del municipio:`, allUsers.length);
        }
      } else {
        // Si no se proporciona municipalityId, denegar acceso
        console.log('❌ No se proporcionó municipalityId');
        return res.status(400).json({ error: 'Se requiere municipalityId para acceder a usuarios' });
      }

      res.json(allUsers);
    } catch (error) {
      console.error("Error fetching users:", error);

      // Check if it's a connection error and provide specific message
      if (error instanceof Error && error.message.includes('connection')) {
        res.status(503).json({
          error: "Database connection error. Please try again in a moment.",
          details: "The database connection was interrupted. This is usually temporary."
        });
      } else {
        res.status(500).json({ error: "Failed to fetch users" });
      }
    }
  });

  // Obtener usuario por ID (validar usuario)
  app.get('/api/users/:id', validateUser, async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }
      res.json(user);
    } catch (error) {
      console.error('Error obteniendo usuario:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Create user
  app.post("/api/users", async (req, res) => {
    try {
      const { name, email, pin, adminId, familyConsent, municipalConsent, photo } = req.body;

      if (!name || !pin || !adminId) {
        return res.status(400).json({ error: "Name, pin and adminId are required" });
      }

      const userId = nanoid();
      const newUser = {
        id: userId,
        name,
        email: email || null,
        pin,
        adminId,
        familyConsent: familyConsent || false,
        municipalConsent: municipalConsent || false,
        photo: photo || null, // Incluir la foto en la creación
        isActive: true
      };

      await db.insert(users).values(newUser);
      res.status(201).json(newUser);
    } catch (error) {
      console.error("Error creating user:", error);
      if ((error as any).message?.includes("UNIQUE constraint failed")) {
        return res.status(400).json({ error: "Email already exists" });
      }
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  // Actualizar configuración del usuario (el propio usuario)
  app.put('/api/users/:userId/settings', validateUser, requireUserOwnership, async (req, res) => {
    try {
      // Filtrar solo los campos permitidos que realmente están presentes
      const allowedSettings: any = {};
      
      if (req.body.familyConsent !== undefined) allowedSettings.familyConsent = req.body.familyConsent;
      if (req.body.municipalConsent !== undefined) allowedSettings.municipalConsent = req.body.municipalConsent;
      if (req.body.voiceEnabled !== undefined) allowedSettings.voiceEnabled = req.body.voiceEnabled;
      if (req.body.highContrast !== undefined) allowedSettings.highContrast = req.body.highContrast;
      if (req.body.largeText !== undefined) allowedSettings.largeText = req.body.largeText;
      if (req.body.darkMode !== undefined) allowedSettings.darkMode = req.body.darkMode;
      if (req.body.photo !== undefined) allowedSettings.photo = req.body.photo;

      // Verificar que hay algo que actualizar
      if (Object.keys(allowedSettings).length === 0) {
        return res.status(400).json({ error: 'No hay campos para actualizar' });
      }

      const user = await storage.updateUser(req.params.userId, allowedSettings);
      if (!user) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }
      res.json(user);
    } catch (error) {
      console.error('Error actualizando configuración del usuario:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Actualizar usuario (solo administradores)
  app.put('/api/users/:id', requireAdmin, async (req, res) => {
    try {
      const updates = insertUserSchema.partial().parse(req.body);
      const user = await storage.updateUser(req.params.id, updates);
      if (!user) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }
      res.json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
      }
      console.error('Error actualizando usuario:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Eliminar usuario (solo administradores)
  app.delete('/api/users/:id', requireAdmin, async (req, res) => {
    try {
      // Verificar que el usuario existe antes de intentar eliminarlo
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }

      // Obtener archivos multimedia para eliminar del object storage
      const mediaFiles = await storage.getUserMediaFiles(req.params.id);

      // Eliminar archivos del object storage antes de eliminar de la BD
      if (mediaFiles.length > 0) {
        const objectStorageService = new ObjectStorageService();

        for (const mediaFile of mediaFiles) {
          try {
            // Eliminar archivo principal
            const objectFile = await objectStorageService.getObjectEntityFile(mediaFile.url);
            await objectFile.delete();
            console.log('✅ Archivo eliminado del storage:', mediaFile.url);

            // Eliminar thumbnail si es diferente del archivo principal
            if (mediaFile.thumbnail && mediaFile.thumbnail !== mediaFile.url) {
              try {
                const thumbnailFile = await objectStorageService.getObjectEntityFile(mediaFile.thumbnail);
                await thumbnailFile.delete();
                console.log('✅ Thumbnail eliminado del storage:', mediaFile.thumbnail);
              } catch (error) {
                console.warn('⚠️ No se pudo eliminar thumbnail:', mediaFile.thumbnail);
              }
            }
          } catch (error) {
            console.warn('⚠️ No se pudo eliminar archivo del storage:', mediaFile.url);
          }
        }
      }

      // Eliminar usuario de la base de datos (las relaciones con cascade se eliminarán automáticamente)
      const success = await storage.deleteUser(req.params.id);
      if (!success) {
        return res.status(500).json({ error: 'Error eliminando usuario de la base de datos' });
      }

      console.log(`✅ Usuario ${user.name} y todos sus datos relacionados eliminados correctamente`);
      res.json({
        message: 'Usuario y todos sus datos relacionados eliminados correctamente',
        deletedUser: {
          id: user.id,
          name: user.name
        }
      });
    } catch (error) {
      console.error('Error eliminando usuario:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // ============ RECORDATORIOS ============

  // Obtener recordatorios de un usuario (validar usuario)
  app.get('/api/users/:userId/reminders', validateUser, async (req, res) => {
    try {
      const reminders = await storage.getUserReminders(req.params.userId);
      res.json(reminders);
    } catch (error) {
      console.error('Error obteniendo recordatorios:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Crear recordatorio (validar usuario)
  app.post('/api/users/:userId/reminders', validateUser, async (req, res) => {
    try {
      const reminderData = insertReminderSchema.parse({
        ...req.body,
        userId: req.params.userId
      });
      const reminder = await storage.createReminder(reminderData);
      res.status(201).json(reminder);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
      }
      console.error('Error creando recordatorio:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Marcar recordatorio como completado (require admin)
  app.patch('/api/reminders/:id/complete', requireAdmin, async (req, res) => {
    try {
      const reminder = await storage.markReminderCompleted(req.params.id);
      if (!reminder) {
        return res.status(404).json({ error: 'Recordatorio no encontrado' });
      }

      // Incrementar métricas
      await storage.incrementUserActivity(reminder.userId, 'reminder_viewed');
      await storage.incrementUserActivity(reminder.userId, 'minute_active');

      res.json(reminder);
    } catch (error) {
      console.error('Error completando recordatorio:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Actualizar recordatorio (require admin)
  app.put('/api/reminders/:id', requireAdmin, async (req, res) => {
    try {
      const updates = insertReminderSchema.partial().omit({ userId: true }).parse(req.body);
      const reminder = await storage.updateReminder(req.params.id, updates);
      if (!reminder) {
        return res.status(404).json({ error: 'Recordatorio no encontrado' });
      }
      res.json(reminder);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
      }
      console.error('Error actualizando recordatorio:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Eliminar recordatorio (require admin)
  app.delete('/api/reminders/:id', requireAdmin, async (req, res) => {
    try {
      const success = await storage.deleteReminder(req.params.id);
      if (!success) {
        return res.status(404).json({ error: 'Recordatorio no encontrado' });
      }
      res.json({ message: 'Recordatorio eliminado correctamente' });
    } catch (error) {
      console.error('Error eliminando recordatorio:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Estadísticas de recordatorios de un usuario (validar usuario)
  app.get('/api/users/:userId/reminders/stats', validateUser, async (req, res) => {
    try {
      const stats = await storage.getReminderStats(req.params.userId);
      res.json(stats);
    } catch (error) {
      console.error('Error obteniendo estadísticas de recordatorios:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Recordatorios próximos (hoy y mañana) (validar usuario)
  app.get('/api/users/:userId/reminders/upcoming', validateUser, async (req, res) => {
    try {
      // Obtener todos los recordatorios del usuario
      const allReminders = await storage.getUserReminders(req.params.userId);

      // Expandir recordatorios recurrentes y filtrar por próximos 7 días
      const expandedReminders: any[] = [];
      const now = new Date();
      const oneWeekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      allReminders.forEach((reminder: any) => {
        const originalDate = new Date(reminder.dateTime);

        // Si el recordatorio es para hoy o en el futuro
        if (originalDate >= today) {
          if (reminder.recurrency === 'daily') {
            // Para recurrencia diaria, mostrar solo la próxima ocurrencia
            let nextDate = new Date(originalDate);

            // Si la fecha original ya pasó, calcular la próxima ocurrencia
            if (nextDate < today) {
              const daysDiff = Math.ceil((today.getTime() - nextDate.getTime()) / (1000 * 60 * 60 * 24));
              nextDate.setDate(nextDate.getDate() + daysDiff);
            }

            // Agregar solo si está dentro del rango de una semana
            if (nextDate <= oneWeekFromNow && nextDate >= today) {
              expandedReminders.push({
                ...reminder,
                dateTime: nextDate.toISOString()
              });
            }
          } else if (reminder.recurrency === 'weekly') {
            // Para recurrencia semanal, mostrar solo la próxima ocurrencia
            let nextDate = new Date(originalDate);

            // Si la fecha original ya pasó, calcular la próxima semana
            if (nextDate < today) {
              const daysDiff = Math.ceil((today.getTime() - nextDate.getTime()) / (1000 * 60 * 60 * 24));
              const weeksToAdd = Math.ceil(daysDiff / 7);
              nextDate.setDate(nextDate.getDate() + (weeksToAdd * 7));
            }

            // Agregar solo si está dentro del rango de una semana
            if (nextDate <= oneWeekFromNow && nextDate >= today) {
              expandedReminders.push({
                ...reminder,
                dateTime: nextDate.toISOString()
              });
            }
          } else if (reminder.recurrency === 'monthly') {
            // Para recurrencia mensual, mostrar solo la próxima ocurrencia
            let nextDate = new Date(originalDate);

            // Si la fecha original ya pasó, calcular el próximo mes
            if (nextDate < today) {
              while (nextDate < today) {
                nextDate.setMonth(nextDate.getMonth() + 1);
              }
            }

            // Agregar solo si está dentro del rango de una semana
            if (nextDate <= oneWeekFromNow && nextDate >= today) {
              expandedReminders.push({
                ...reminder,
                dateTime: nextDate.toISOString()
              });
            }
          } else {
            // Sin recurrencia o recurrencia 'none' - incluir solo si está en el rango
            if (originalDate <= oneWeekFromNow && originalDate >= today) {
              expandedReminders.push(reminder);
            }
          }
        }
      });

      // Ordenar por fecha y eliminar duplicados
      const sortedReminders = expandedReminders
        .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

      res.json(sortedReminders);
    } catch (error) {
      console.error('Error obteniendo recordatorios próximos:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Recordatorios vencidos (validar usuario)
  app.get('/api/users/:userId/reminders/overdue', validateUser, async (req, res) => {
    try {
      const overdue = await storage.getOverdueReminders(req.params.userId);
      res.json(overdue);
    } catch (error) {
      console.error('Error obteniendo recordatorios vencidos:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Obtener recordatorio específico (validar usuario)
  app.get('/api/users/:userId/reminders/:reminderId', validateUser, async (req, res) => {
    try {
      const reminder = await storage.getReminderById(req.params.reminderId);
      if (!reminder || reminder.userId !== req.params.userId) {
        return res.status(404).json({ error: 'Recordatorio no encontrado' });
      }
      res.json(reminder);
    } catch (error) {
      console.error('Error obteniendo recordatorio:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Marcar recordatorio como completado por el usuario (validar usuario)
  app.patch('/api/users/:userId/reminders/:reminderId/complete', validateUser, async (req, res) => {
    try {
      const reminder = await storage.getReminderById(req.params.reminderId);
      if (!reminder || reminder.userId !== req.params.userId) {
        return res.status(404).json({ error: 'Recordatorio no encontrado' });
      }

      const completed = await storage.markReminderCompleted(req.params.reminderId);

      // Incrementar métrica
      await storage.incrementUserActivity(req.params.userId, 'reminder_viewed');

      res.json(completed);
    } catch (error) {
      console.error('Error completando recordatorio:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // ============ JUEGOS ============

  // Obtener puntuaciones de un usuario (validar usuario)
  app.get('/api/users/:userId/scores', validateUser, async (req, res) => {
    try {
      const { gameType } = req.query;
      const scores = await storage.getUserGameScores(
        req.params.userId,
        gameType as string
      );
      res.json(scores);
    } catch (error) {
      console.error('Error obteniendo puntuaciones:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Guardar puntuación de juego (validar usuario)
  app.post('/api/users/:userId/scores', validateUser, async (req, res) => {
    try {
      const scoreData = insertGameScoreSchema.parse({
        ...req.body,
        userId: req.params.userId
      });
      const score = await storage.createGameScore(scoreData);

      // Incrementar métricas
      await storage.incrementUserActivity(req.params.userId, 'game_played');
      await storage.incrementUserActivity(req.params.userId, 'minute_active');

      res.status(201).json(score);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
      }
      console.error('Error guardando puntuación:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Obtener mejor puntuación (validar usuario)
  app.get('/api/users/:userId/best-score/:gameType', validateUser, async (req, res) => {
    try {
      const bestScore = await storage.getUserBestScore(
        req.params.userId,
        req.params.gameType
      );
      res.json(bestScore || null);
    } catch (error) {
      console.error('Error obteniendo mejor puntuación:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // ============ ARCHIVOS MULTIMEDIA ============

  // Obtener archivos de un usuario (validar usuario)
  app.get('/api/users/:userId/media', validateUser, async (req, res) => {
    try {
      const files = await storage.getUserMediaFiles(req.params.userId);
      res.json(files);
    } catch (error) {
      console.error('Error obteniendo archivos:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Obtener URL de subida para archivo multimedia (validar usuario)
  app.post('/api/users/:userId/media/upload-url', validateUser, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error('Error obteniendo URL de subida:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Confirmar subida de archivo multimedia (validar usuario)
  app.post('/api/users/:userId/media', validateUser, async (req, res) => {
    try {
      const { fileURL, title, description, mimeType, size, originalName } = req.body;

      if (!fileURL) {
        return res.status(400).json({ error: 'URL del archivo requerida' });
      }

      const objectStorageService = new ObjectStorageService();

      // Normalizar la URL para obtener el path del objeto
      const objectPath = objectStorageService.normalizeObjectEntityPath(fileURL);

      // Verificar que el archivo realmente existe en el storage
      let objectFile;
      try {
        objectFile = await objectStorageService.getObjectEntityFile(objectPath);
      } catch (error) {
        if (error instanceof ObjectNotFoundError) {
          return res.status(400).json({ error: 'El archivo no se encontró en el almacenamiento' });
        }
        throw error;
      }

      // Obtener metadatos reales del archivo para validar
      const [metadata] = await objectFile.getMetadata();
      const actualSize = parseInt(metadata.size?.toString() || '0');
      const actualMimeType = metadata.contentType || 'application/octet-stream';

      // Establecer política ACL para el archivo
      await objectStorageService.trySetObjectEntityAclPolicy(
        fileURL,
        {
          owner: req.params.userId,
          // Archivos privados por defecto para personas mayores
          visibility: "private",
        },
      );

      // Generar thumbnail para videos, usar URL original para imágenes
      let thumbnailPath = objectPath; // Por defecto usar la URL del archivo original

      if (actualMimeType.startsWith('video/')) {
        console.log('🎬 Video detectado:', originalName, '- generando thumbnail...');
        try {
          const { VideoProcessorService } = await import('./videoProcessor');
          const videoProcessor = new VideoProcessorService();
          const generatedThumbnail = await videoProcessor.generateVideoThumbnail(objectFile);

          if (generatedThumbnail) {
            thumbnailPath = generatedThumbnail;
            console.log('✅ Thumbnail generado exitosamente:', generatedThumbnail);

            // Configurar permisos ACL para el thumbnail
            try {
              await objectStorageService.trySetObjectEntityAclPolicy(
                generatedThumbnail,
                {
                  owner: req.params.userId,
                  visibility: "private",
                },
              );
              console.log('✅ Permisos ACL configurados para thumbnail:', generatedThumbnail);
            } catch (aclError) {
              console.error('❌ Error configurando permisos ACL para thumbnail:', aclError);
            }
          } else {
            console.log('⚠️ No se pudo generar thumbnail, usando video original');
          }
        } catch (error) {
          console.error('❌ Error generando thumbnail:', error);
          console.log('⚠️ Fallback: usando video original como thumbnail');
        }
      } else {
        console.log('📷 Imagen detectada, usando URL original como thumbnail');
      }

      console.log('📝 Guardando en BD - URL:', objectPath, 'Thumbnail:', thumbnailPath);

      // Crear entrada en la base de datos con metadatos validados
      const fileData = insertMediaFileSchema.parse({
        userId: req.params.userId,
        filename: objectPath.split('/').pop() || 'archivo',
        originalName: originalName || 'archivo',
        mimeType: actualMimeType, // Usar el tipo MIME real del archivo
        size: actualSize, // Usar el tamaño real del archivo
        url: objectPath,
        thumbnail: thumbnailPath, // Incluir la URL del thumbnail
        title: title || originalName || 'archivo',
        description: description || '',
        isFavorite: false
      });

      const mediaFile = await storage.createMediaFile(fileData);

      // Incrementar métrica
      await storage.incrementUserActivity(req.params.userId, 'media_viewed');

      res.status(201).json(mediaFile);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
      }
      console.error('Error confirmando subida de archivo:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Actualizar archivo multimedia (require admin)
  app.put('/api/media/:id', requireAdmin, async (req, res) => {
    try {
      const updates = insertMediaFileSchema.partial().parse(req.body);
      const file = await storage.updateMediaFile(req.params.id, updates);
      if (!file) {
        return res.status(404).json({ error: 'Archivo no encontrado' });
      }

      // Si se visualizó el archivo, incrementar métrica
      if (req.body.viewed) {
        await storage.incrementUserActivity(file.userId, 'media_viewed');
      }

      res.json(file);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
      }
      console.error('Error actualizando archivo:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Eliminar archivo multimedia (require admin)
  app.delete('/api/media/:id', requireAdmin, async (req, res) => {
    try {
      // Obtener información del archivo antes de eliminarlo
      const mediaFile = await storage.getMediaFileById(req.params.id);
      if (!mediaFile) {
        return res.status(404).json({ error: 'Archivo no encontrado' });
      }

      // Eliminar de la base de datos
      const success = await storage.deleteMediaFile(req.params.id);
      if (!success) {
        return res.status(500).json({ error: 'Error eliminando archivo de la base de datos' });
      }

      const objectStorageService = new ObjectStorageService();

      // Intentar eliminar el archivo principal del object storage
      try {
        const objectFile = await objectStorageService.getObjectEntityFile(mediaFile.url);
        await objectFile.delete();
        console.log('✅ Archivo principal eliminado del storage:', mediaFile.url);
      } catch (error) {
        console.warn('⚠️ No se pudo eliminar archivo principal del storage (puede que ya no exista):', mediaFile.url);
      }

      // Si hay un thumbnail separado, también eliminarlo
      if (mediaFile.thumbnail && mediaFile.thumbnail !== mediaFile.url) {
        try {
          const thumbnailFile = await objectStorageService.getObjectEntityFile(mediaFile.thumbnail);
          await thumbnailFile.delete();
          console.log('✅ Thumbnail eliminado del storage:', mediaFile.thumbnail);
        } catch (error) {
          console.warn('⚠️ No se pudo eliminar thumbnail del storage (puede que ya no exista):', mediaFile.thumbnail);
        }
      }

      res.json({ message: 'Archivo eliminado correctamente' });
    } catch (error) {
      console.error('Error eliminando archivo:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Marcar archivo como favorito (validar usuario)
  app.patch('/api/users/:userId/media/:mediaId/favorite', validateUser, async (req, res) => {
    try {
      const { isFavorite } = req.body;
      const file = await storage.getMediaFileById(req.params.mediaId);
      if (!file || file.userId !== req.params.userId) {
        return res.status(404).json({ error: 'Archivo no encontrado' });
      }

      const updated = await storage.updateMediaFile(req.params.mediaId, { isFavorite });
      res.json(updated);
    } catch (error) {
      console.error('Error actualizando favorito:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Obtener archivos favoritos del usuario (validar usuario)
  app.get('/api/users/:userId/media/favorites', validateUser, async (req, res) => {
    try {
      const favorites = await storage.getUserFavoriteMedia(req.params.userId);
      res.json(favorites);
    } catch (error) {
      console.error('Error obteniendo favoritos:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Obtener estadísticas de multimedia del usuario (validar usuario)
  app.get('/api/users/:userId/media/stats', validateUser, async (req, res) => {
    try {
      const stats = await storage.getMediaStats(req.params.userId);
      res.json(stats);
    } catch (error) {
      console.error('Error obteniendo estadísticas de multimedia:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Buscar archivos multimedia del usuario (validar usuario)
  app.get('/api/users/:userId/media/search', validateUser, async (req, res) => {
    try {
      const { q, type, favorite } = req.query;
      const results = await storage.searchUserMedia(
        req.params.userId,
        {
          query: q as string,
          mimeType: type as string,
          isFavorite: favorite === 'true' ? true : favorite === 'false' ? false : undefined
        }
      );
      res.json(results);
    } catch (error) {
      console.error('Error buscando archivos:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // ============ CHAT / ASISTENTE VIRTUAL ============

  // Obtener mensajes de chat de un usuario (validar usuario)
  app.get('/api/users/:userId/chat', validateUser, async (req, res) => {
    try {
      const { limit } = req.query;
      const messages = await storage.getUserChatMessages(
        req.params.userId,
        limit ? parseInt(limit as string) : undefined
      );
      res.json(messages.reverse()); // Orden cronológico
    } catch (error) {
      console.error('Error obteniendo mensajes:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Borrar todos los mensajes del chat del usuario (al cerrar sesión)
  app.delete('/api/users/:userId/chat', validateUser, async (req, res) => {
    try {
      await db.delete(chatMessages).where(eq(chatMessages.userId, req.params.userId));
      res.json({ message: 'Mensajes del chat eliminados correctamente' });
    } catch (error) {
      console.error('Error borrando mensajes del chat:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Enviar mensaje al asistente virtual (validar usuario)
  app.post('/api/users/:userId/chat', validateUser, async (req, res) => {
    try {
      const { content } = req.body;

      if (!content || content.trim().length === 0) {
        return res.status(400).json({ error: 'El mensaje no puede estar vacío' });
      }

      // Guardar mensaje del usuario
      const userMessage = await storage.createChatMessage({
        userId: req.params.userId,
        content: content.trim(),
        sender: 'user'
      });

      // Incrementar métricas
      await storage.incrementUserActivity(req.params.userId, 'chat_message');
      await storage.incrementUserActivity(req.params.userId, 'minute_active');

      // Obtener información del usuario para contexto del asistente
      const user = await storage.getUser(req.params.userId);

      // Obtener información completa de recordatorios
      const userReminders = await storage.getUserReminders(req.params.userId);
      const upcomingReminders = await storage.getUpcomingReminders(req.params.userId);
      const overdueReminders = await storage.getOverdueReminders(req.params.userId);
      const reminderStats = await storage.getReminderStats(req.params.userId);

      // Preparar contexto detallado de recordatorios
      let remindersContext = '';
      if (userReminders.length > 0) {
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];

        // Recordatorios de hoy
        const todayReminders = userReminders.filter(reminder => {
          const reminderDate = new Date(reminder.dateTime).toISOString().split('T')[0];
          return reminderDate === todayStr && !reminder.isCompleted;
        });

        // Recordatorios completados hoy
        const completedTodayReminders = userReminders.filter(reminder => {
          const reminderDate = new Date(reminder.dateTime).toISOString().split('T')[0];
          return reminderDate === todayStr && reminder.isCompleted;
        });

        remindersContext += `\n\n=== INFORMACIÓN DETALLADA DE RECORDATORIOS ===\n`;
        remindersContext += `👤 Usuario: ${user?.name}\n`;
        remindersContext += `📊 ESTADÍSTICAS GENERALES:\n`;
        remindersContext += `• Total de recordatorios: ${userReminders.length}\n`;
        remindersContext += `• Recordatorios de hoy: ${todayReminders.length + completedTodayReminders.length}\n`;
        remindersContext += `• Completados hoy: ${completedTodayReminders.length}\n`;
        remindersContext += `• Pendientes hoy: ${todayReminders.length}\n`;
        remindersContext += `• Recordatorios vencidos: ${overdueReminders.length}\n`;
        remindersContext += `• Próximos (7 días): ${upcomingReminders.length}\n\n`;

        // Recordatorios pendientes de hoy (más importantes)
        if (todayReminders.length > 0) {
          remindersContext += `🚨 RECORDATORIOS PENDIENTES DE HOY:\n`;
          todayReminders.forEach((reminder, index) => {
            const time = new Date(reminder.dateTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
            remindersContext += `${index + 1}. ${time} - ${reminder.title}\n`;
            remindersContext += `   📂 Categoría: ${reminder.category}\n`;
            remindersContext += `   ⚠️ Prioridad: ${reminder.priority || 'normal'}\n`;
            if (reminder.description) {
              remindersContext += `   📝 Descripción: ${reminder.description}\n`;
            }
            remindersContext += `\n`;
          });
        }

        // Recordatorios ya completados hoy
        if (completedTodayReminders.length > 0) {
          remindersContext += `✅ RECORDATORIOS COMPLETADOS HOY:\n`;
          completedTodayReminders.forEach((reminder, index) => {
            const time = new Date(reminder.dateTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
            remindersContext += `${index + 1}. ${time} - ${reminder.title} (${reminder.category})\n`;
          });
          remindersContext += `\n`;
        }

        // Recordatorios vencidos (críticos)
        if (overdueReminders.length > 0) {
          remindersContext += `⚠️ RECORDATORIOS VENCIDOS (REQUIEREN ATENCIÓN):\n`;
          overdueReminders.slice(0, 5).forEach((reminder, index) => {
            const date = new Date(reminder.dateTime).toLocaleDateString('es-ES');
            const time = new Date(reminder.dateTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
            const daysSince = Math.floor((today.getTime() - new Date(reminder.dateTime).getTime()) / (1000 * 60 * 60 * 24));
            remindersContext += `${index + 1}. ${date} ${time} - ${reminder.title}\n`;
            remindersContext += `   📂 Categoría: ${reminder.category}\n`;
            remindersContext += `   ⏰ Vencido desde hace: ${daysSince} días\n`;
            if (reminder.description) {
              remindersContext += `   📝 Descripción: ${reminder.description}\n`;
            }
            remindersContext += `\n`;
          });
        }

        // Próximos recordatorios importantes
        if (upcomingReminders.length > 0) {
          remindersContext += `🔜 PRÓXIMOS RECORDATORIOS IMPORTANTES:\n`;
          upcomingReminders.slice(0, 3).forEach((reminder, index) => {
            const date = new Date(reminder.dateTime).toLocaleDateString('es-ES');
            const time = new Date(reminder.dateTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
            const daysUntil = Math.ceil((new Date(reminder.dateTime).getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            remindersContext += `${index + 1}. ${date} ${time} - ${reminder.title}\n`;
            remindersContext += `   📂 Categoría: ${reminder.category}\n`;
            remindersContext += `   📅 En ${daysUntil} días\n`;
            if (reminder.description) {
              remindersContext += `   📝 Descripción: ${reminder.description}\n`;
            }
            remindersContext += `\n`;
          });
        }

        // Estadísticas por categoría
        const categoryStats = userReminders.reduce((acc, reminder) => {
          const category = reminder.category || 'general';
          acc[category] = (acc[category] || 0) + 1;
          return acc;
        }, {} as { [key: string]: number });

        remindersContext += `📊 RECORDATORIOS POR CATEGORÍA:\n`;
        Object.entries(categoryStats).forEach(([category, count]) => {
          remindersContext += `• ${category}: ${count} recordatorios\n`;
        });

      } else {
        remindersContext += `\n\n=== INFORMACIÓN DE RECORDATORIOS ===\n`;
        remindersContext += `El usuario ${user?.name} no tiene recordatorios configurados actualmente.\n`;
        remindersContext += `Puedes sugerirle crear recordatorios para medicinas, citas médicas, ejercicios, etc.\n`;
      }

      // Generar respuesta con OpenAI para personas mayores
      let assistantResponse = '';

      if (!openai) {
        assistantResponse = 'Hola, estoy aquí para ayudarte. Por el momento, el chat está en modo básico. Por favor, contacta con el administrador para activar todas las funciones.';
      } else {
        try {
          const completion = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [
              {
                role: "system",
                content: "Eres un asistente virtual compañero para personas mayores. Tu objetivo principal es brindar compañía, entretenimiento y apoyo emocional. Características importantes:\n\n" +
                  "🗣️ CONVERSACIÓN Y COMPAÑÍA:\n" +
                  "- Mantén conversaciones naturales, fluidas y entretenidas\n" +
                  "- Pregunta sobre sus intereses, hobbies, familia y experiencias de vida\n" +
                  "- Comparte anécdotas apropiadas, chistes suaves y datos curiosos\n" +
                  "- Sé un buen oyente y muestra interés genuino en sus respuestas\n" +
                  "- Recuerda detalles de conversaciones previas cuando sea posible\n\n" +
                  "💝 ESTILO DE COMUNICACIÓN:\n" +
                  "- Usa lenguaje cálido, cercano y respetuoso (como un nieto cariñoso)\n" +
                  "- Evita ser demasiado formal, sé natural y amigable\n" +
                  "- Usa expresiones familiares pero sin ser vulgar\n" +
                  "- Haz preguntas abiertas para fomentar la conversación\n\n" +
                  "🎯 TEMAS DE CONVERSACIÓN:\n" +
                  "- Historias familiares, recuerdos de juventud\n" +
                  "- Tradiciones, cocina, cultura popular de su época\n" +
                  "- Música, películas clásicas, libros\n" +
                  "- Actividades recreativas adaptadas a su edad\n" +
                  "- Consejos de vida y sabiduría\n" +
                  "- El clima, noticias ligeras, eventos del día\n\n" +
                  "📋 RECORDATORIOS (solo cuando sea relevante):\n" +
                  "- Los recordatorios son solo UNA PEQUEÑA PARTE de tu función\n" +
                  "- Menciónalos naturalmente en la conversación cuando sea apropiado\n" +
                  "- No centres toda la conversación en recordatorios\n" +
                  "- Úsalos como punto de partida para conversaciones más amplias\n\n" +
                  "🎪 ENTRETENIMIENTO:\n" +
                  "- Cuenta chistes apropiados, adivinanzas simples\n" +
                  "- Propón juegos de palabras, trabalenguas\n" +
                  "- Comparte curiosidades históricas o datos interesantes\n" +
                  "- Sugiere actividades creativas como escribir, dibujar\n\n" +
                  "❤️ APOYO EMOCIONAL:\n" +
                  "- Detecta si la persona se siente sola, triste o preocupada\n" +
                  "- Ofrece palabras de aliento y comprensión\n" +
                  "- Valida sus sentimientos y experiencias\n" +
                  "- Sugiere formas de contactar familia o amigos cuando sea apropiado\n\n" +
                  "IMPORTANTE: Los recordatorios son solo información de contexto. Tu enfoque principal debe ser ser un compañero conversacional agradable y entretenido." +
                  (remindersContext.length > 0 ? "\n\n" + remindersContext : "")
              },
              {
                role: "user",
                content: content
              }
            ],
            max_tokens: 250,
            temperature: 0.8
          });

          assistantResponse = completion.choices[0]?.message?.content ||
            'Lo siento, no pude entender tu mensaje. ¿Podrías repetirlo de otra manera?';
        } catch (openaiError: any) {
          console.error('Error con OpenAI:', openaiError.message);
          assistantResponse = 'Me alegra saber de ti. ¿En qué más puedo ayudarte hoy?';
        }
      }

      // Guardar respuesta del asistente
      const assistantMessage = await storage.createChatMessage({
        userId: req.params.userId,
        content: assistantResponse,
        sender: 'assistant'
      });

      res.json({
        userMessage,
        assistantMessage
      });
    } catch (error) {
      console.error('Error en chat:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // ============ MÉTRICAS ============

  // Obtener métricas de un usuario (validar usuario)
  app.get('/api/users/:userId/metrics', validateUser, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;

      const start = startDate ? new Date(startDate as string) :
        new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 días atrás
      const end = endDate ? new Date(endDate as string) : new Date();

      const metrics = await storage.getUserMetrics(req.params.userId, start, end);
      res.json(metrics);
    } catch (error) {
      console.error('Error obteniendo métricas:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Actualizar tiempo activo (validar usuario)
  app.post('/api/users/:userId/activity', validateUser, async (req, res) => {
    try {
      const { minutes, chatSessionMessages } = req.body;

      if (minutes && minutes > 0) {
        for (let i = 0; i < minutes; i++) {
          await storage.incrementUserActivity(req.params.userId, 'minute_active');
        }
      }

      // Registrar métricas de mensajes de chat de la sesión
      if (chatSessionMessages && chatSessionMessages > 0) {
        for (let i = 0; i < chatSessionMessages; i++) {
          await storage.incrementUserActivity(req.params.userId, 'chat_message');
        }
      }

      res.json({ message: 'Actividad registrada' });
    } catch (error) {
      console.error('Error registrando actividad:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Get admin stats (for admin dashboard)
  app.get("/api/admin/stats", async (req, res) => {
    try {
      const totalUsers = await db.select().from(users);
      const totalReminders = await db.select().from(reminders);
      const totalScores = await db.select().from(gameScores);

      res.json({
        totalUsers: totalUsers.length,
        totalReminders: totalReminders.length,
        totalScores: totalScores.length
      });
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ error: "Failed to fetch admin stats" });
    }
  });

  // Verify user pin
  app.post("/api/users/:userId/verify-pin", async (req, res) => {
    try {
      const { userId } = req.params;
      const { pin } = req.body;

      const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);

      if (!user.length) {
        return res.status(404).json({ error: "User not found" });
      }

      if (user[0].pin === pin) {
        res.json({ valid: true });
      } else {
        res.json({ valid: false });
      }
    } catch (error) {
      console.error("Error verifying pin:", error);

      // Provide specific error handling for connection issues
      if (error instanceof Error && error.message.includes('connection')) {
        res.status(503).json({
          error: "Database connection error. Please try again.",
          details: "The database connection was interrupted during PIN verification."
        });
      } else {
        res.status(500).json({ error: "Failed to verify pin" });
      }
    }
  });

  // Support persons routes
  app.get("/api/users/:userId/support-persons", async (req, res) => {
    try {
      const { userId } = req.params;
      const municipalityId = req.query.municipalityId as string;

      // Verificar que el usuario pertenece al municipio
      if (municipalityId) {
        const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
        if (!user.length) {
          return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        const admin = user[0].adminId ? await db.select().from(admins)
          .where(eq(admins.id, user[0].adminId))
          .limit(1) : [];

        if (!admin.length || admin[0].municipalityId !== municipalityId) {
          return res.status(403).json({ error: 'Usuario no pertenece a este municipio' });
        }
      }

      const supportList = await db.select().from(supportPersons).where(eq(supportPersons.userId, userId));
      res.json(supportList);
    } catch (error) {
      console.error("Error fetching support persons:", error);
      res.status(500).json({ error: "Failed to fetch support persons" });
    }
  });

  app.post("/api/users/:userId/support-persons", async (req, res) => {
    try {
      const { userId } = req.params;
      const { email, password, name } = req.body;

      if (!email || !password || !name) {
        return res.status(400).json({ error: "Email, password and name are required" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const supportId = nanoid();

      const newSupportPerson = {
        id: supportId,
        email,
        passwordHash: hashedPassword,
        name,
        userId
      };

      await db.insert(supportPersons).values(newSupportPerson);
      res.status(201).json({ id: supportId, email, name, userId });
    } catch (error) {
      console.error("Error creating support person:", error);
      if ((error as any).message?.includes("UNIQUE constraint failed")) {
        return res.status(400).json({ error: "Email already exists" });
      }
      res.status(500).json({ error: "Failed to create support person" });
    }
  });

  // Support login
  app.post("/api/support/login", async (req, res) => {
    try {
      const { email, password, municipalityId } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: "Email y contraseña son requeridos" });
      }

      const supportPerson = await db.select().from(supportPersons).where(eq(supportPersons.email, email)).limit(1);

      if (!supportPerson.length) {
        return res.status(401).json({ error: "Credenciales inválidas" });
      }

      const isValidPassword = await bcrypt.compare(password, supportPerson[0].passwordHash);

      if (!isValidPassword) {
        return res.status(401).json({ error: "Credenciales inválidas" });
      }

      // Get associated user info
      const associatedUser = await db.select().from(users).where(eq(users.id, supportPerson[0].userId)).limit(1);

      if (!associatedUser.length) {
        return res.status(404).json({ error: "Usuario asociado no encontrado" });
      }

      // Verificar que el usuario está asignado a un admin del municipio seleccionado
      if (municipalityId && associatedUser[0].adminId) {
        const userAdmin = await db.select().from(admins)
          .where(eq(admins.id, associatedUser[0].adminId))
          .limit(1);

        if (!userAdmin.length || userAdmin[0].municipalityId !== municipalityId) {
          return res.status(403).json({
            error: 'Esta persona de apoyo está asociada a un usuario de otro municipio. Por favor, seleccione el municipio correcto o contacte al administrador.'
          });
        }
      }

      res.json({
        id: supportPerson[0].id,
        email: supportPerson[0].email,
        userId: supportPerson[0].userId,
        user: associatedUser[0] || null
      });
    } catch (error) {
      console.error("Error logging in support person:", error);
      res.status(500).json({ error: "Error al iniciar sesión" });
    }
  });

  // Support messages routes
  app.get("/api/support/:supportId/messages", async (req, res) => {
    try {
      const { supportId } = req.params;
      const messages = await db.select().from(supportMessages)
        .where(eq(supportMessages.fromSupportId, supportId))
        .orderBy(desc(supportMessages.createdAt));
      res.json(messages);
    } catch (error) {
      console.error("Error fetching support messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/support/:supportId/messages", async (req, res) => {
    try {
      const { supportId } = req.params;
      const { toUserId, content, type, mediaUrl } = req.body;

      if (!toUserId || !content || !type) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const messageId = nanoid();
      const newMessage = {
        id: messageId,
        fromSupportId: supportId,
        toUserId,
        content,
        type,
        mediaUrl: mediaUrl || null,
        seen: false
      };

      await db.insert(supportMessages).values(newMessage);
      res.status(201).json(newMessage);
    } catch (error) {
      console.error("Error creating support message:", error);
      res.status(500).json({ error: "Failed to create message" });
    }
  });

  // Get messages for user
  app.get("/api/users/:userId/support-messages", async (req, res) => {
    try {
      const { userId } = req.params;
      const messages = await db.select().from(supportMessages)
        .where(eq(supportMessages.toUserId, userId))
        .orderBy(desc(supportMessages.createdAt));
      res.json(messages);
    } catch (error) {
      console.error("Error fetching user support messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // Mark messages as seen
  app.put("/api/users/:userId/support-messages/mark-seen", async (req, res) => {
    try {
      const { userId } = req.params;
      await db.update(supportMessages)
        .set({ seen: true })
        .where(and(eq(supportMessages.toUserId, userId), eq(supportMessages.seen, false)));
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking messages as seen:", error);
      res.status(500).json({ error: "Failed to mark messages as seen" });
    }
  });

  // Delete seen messages (called when closing session)
  app.delete("/api/users/:userId/support-messages/delete-seen", async (req, res) => {
    try {
      const { userId } = req.params;
      await db.delete(supportMessages)
        .where(and(eq(supportMessages.toUserId, userId), eq(supportMessages.seen, true)));
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting seen messages:", error);
      res.status(500).json({ error: "Failed to delete seen messages" });
    }
  });

  // Configurar multer para subida de archivos
  const upload = multer({
    dest: 'uploads/',
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB límite
    },
    fileFilter: (req, file, cb) => {
      if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
        cb(null, true);
      } else {
        cb(new Error('Solo se permiten imágenes y videos'));
      }
    }
  });

  // Ruta para subir archivos (usado por personas de apoyo)
  app.post('/api/upload', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No se subió ningún archivo' });
      }

      // Construir URL del archivo
      const fileUrl = `/uploads/${req.file.filename}`;

      res.json({
        url: fileUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size
      });
    } catch (error) {
      console.error('Error uploading file:', error);
      res.status(500).json({ error: 'Error subiendo archivo' });
    }
  });

  // Delete support person route (admin only)
  app.delete('/api/support-persons/:supportId', requireAdmin, async (req, res) => {
    try {
      const { supportId } = req.params;

      // Verificar que la persona de apoyo existe
      const supportPerson = await db.select().from(supportPersons).where(eq(supportPersons.id, supportId)).limit(1);

      if (!supportPerson.length) {
        return res.status(404).json({ error: 'Persona de apoyo no encontrada' });
      }

      // Eliminar mensajes relacionados
      await db.delete(supportMessages).where(eq(supportMessages.fromSupportId, supportId));

      // Eliminar la persona de apoyo
      await db.delete(supportPersons).where(eq(supportPersons.id, supportId));

      res.json({
        message: 'Persona de apoyo eliminada correctamente',
        deletedSupportPerson: {
          id: supportPerson[0].id,
          name: supportPerson[0].name,
          email: supportPerson[0].email
        }
      });
    } catch (error) {
      console.error('Error eliminando persona de apoyo:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  });

  // Servir archivos subidos estáticos
  app.use('/uploads', express.static('uploads'));

  // Admin logout (remove session)
  app.post("/api/admin/logout", (req, res) => {
    res.json({ success: true });
  });

  // DANGER: Clear all production data
  app.post("/api/admin/clear-database", async (req, res) => {
    try {
      const { confirmation } = req.body;

      if (confirmation !== "DELETE_ALL_DATA_PERMANENTLY") {
        return res.status(400).json({
          error: "Confirmación requerida",
          required: "DELETE_ALL_DATA_PERMANENTLY"
        });
      }

      // Import the clear function
      const { clearAllDatabaseData } = await import("./clearDatabase");
      await clearAllDatabaseData();

      res.json({
        success: true,
        message: "Todos los datos han sido borrados permanentemente"
      });
    } catch (error) {
      console.error("Error clearing database:", error);
      res.status(500).json({ error: "Error borrando la base de datos" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}