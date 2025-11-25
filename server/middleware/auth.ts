import type { Request, Response, NextFunction } from "express";
import { storage } from "../storage";

// Extender la interfaz Request para incluir user y admin
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        name: string;
        email?: string;
      };
      admin?: {
        id: string;
        email: string;
        name: string;
      };
    }
  }
}

// Mock JWT verification - En producción usar una librería real como jsonwebtoken
function verifyToken(token: string): { id: string; email: string; type: 'admin' | 'user' } | null {
  // Por ahora solo verificamos el token mock
  if (token === 'mock-jwt-token') {
    return { id: 'mock-admin-id', email: 'admin@seniorcare.com', type: 'admin' };
  }
  return null;
}

// Middleware para verificar autenticación de administrador
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autorización requerido' });
  }
  
  const token = authHeader.substring(7); // Quitar 'Bearer '
  const decoded = verifyToken(token);
  
  if (!decoded || decoded.type !== 'admin') {
    return res.status(401).json({ error: 'Token inválido o no es administrador' });
  }
  
  // En producción, aquí buscaríamos el admin en la base de datos
  req.admin = {
    id: decoded.id,
    email: decoded.email,
    name: 'Admin'
  };
  
  next();
}

// Middleware para verificar que el usuario existe (para rutas de usuarios)
export async function validateUser(req: Request, res: Response, next: NextFunction) {
  const userId = req.params.userId || req.params.id;
  
  if (!userId) {
    return res.status(400).json({ error: 'ID de usuario requerido' });
  }
  
  try {
    const user = await storage.getUser(userId);
    if (!user || !user.isActive) {
      return res.status(404).json({ error: 'Usuario no encontrado o inactivo' });
    }
    
    req.user = {
      id: user.id,
      name: user.name,
      email: user.email || undefined
    };
    
    next();
  } catch (error) {
    console.error('Error validando usuario:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
}

// Middleware para validar permisos de usuario (que el usuario solo acceda a sus propios datos)
export function requireUserOwnership(req: Request, res: Response, next: NextFunction) {
  const userId = req.params.userId || req.params.id;
  const resourceUserId = req.params.resourceUserId || userId;
  
  // Los administradores pueden acceder a cualquier recurso
  if (req.admin) {
    return next();
  }
  
  // En modo kiosco, no tenemos autenticación de usuario real
  // Por ahora permitimos el acceso, pero en producción implementaríamos
  // un sistema de sesiones o PIN para mayor seguridad
  if (!req.user) {
    return next();
  }
  
  if (req.user.id !== resourceUserId) {
    return res.status(403).json({ error: 'No tienes permisos para acceder a este recurso' });
  }
  
  next();
}

// Middleware para modo kiosco - verificar que el acceso es desde un dispositivo autorizado
export function validateKioskAccess(req: Request, res: Response, next: NextFunction) {
  // En una implementación real, verificaríamos:
  // - IP de dispositivo autorizado
  // - Token de dispositivo
  // - Cookie de sesión local
  
  // Por ahora, permitir acceso ya que es modo kiosco controlado
  // En producción, implementar verificación real de dispositivo
  next();
}

// Middleware opcional para logging de actividad
export function logUserActivity(req: Request, res: Response, next: NextFunction) {
  const originalSend = res.send;
  
  res.send = function(data) {
    // Solo log en rutas exitosas de API de usuarios
    if (req.path.includes('/api/users/') && res.statusCode >= 200 && res.statusCode < 300) {
      const userId = req.params.userId;
      if (userId) {
        // Incrementar tiempo activo en background (no bloquear la respuesta)
        storage.incrementUserActivity(userId, 'minute_active').catch(err => {
          console.error('Error actualizando actividad:', err);
        });
      }
    }
    
    return originalSend.call(this, data);
  };
  
  next();
}