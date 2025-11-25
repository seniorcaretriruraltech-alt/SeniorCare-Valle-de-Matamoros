
import { db } from "./db";
import { 
  users, admins, reminders, gameScores, 
  mediaFiles, chatMessages, dailyMetrics 
} from "@shared/schema";
import { sql } from "drizzle-orm";

export async function clearAllDatabaseData(): Promise<void> {
  console.log("⚠️ ATENCIÓN: Iniciando borrado COMPLETO de TODA la base de datos");
  console.log("⚠️ Esta operación es IRREVERSIBLE");
  
  try {
    // Para PostgreSQL, borramos en orden inverso a las dependencias
    console.log("🗑️ Borrando métricas diarias...");
    await db.delete(dailyMetrics);
    
    console.log("🗑️ Borrando mensajes de chat...");
    await db.delete(chatMessages);
    
    console.log("🗑️ Borrando archivos multimedia...");
    await db.delete(mediaFiles);
    
    console.log("🗑️ Borrando puntuaciones de juegos...");
    await db.delete(gameScores);
    
    console.log("🗑️ Borrando recordatorios...");
    await db.delete(reminders);
    
    console.log("🗑️ Borrando usuarios...");
    await db.delete(users);
    
    console.log("🗑️ Borrando administradores...");
    await db.delete(admins);
    
    console.log("✅ Todos los datos han sido borrados exitosamente");
    console.log("💡 Ejecuta el seed para recrear datos básicos si es necesario");
    
  } catch (error) {
    console.error("❌ Error durante el borrado de datos:", error);
    throw error;
  }
}

// Función con confirmación adicional
export async function clearAllDatabaseDataWithConfirmation(): Promise<void> {
  const confirmation = process.env.CONFIRM_DELETE_ALL;
  
  if (confirmation !== "YES_DELETE_EVERYTHING") {
    console.log("❌ Para confirmar el borrado completo, establece la variable de entorno:");
    console.log("CONFIRM_DELETE_ALL=YES_DELETE_EVERYTHING");
    console.log("⚠️ ESTA OPERACIÓN BORRARÁ TODOS LOS DATOS PERMANENTEMENTE DE LA BASE DE DATOS ACTUAL");
    return;
  }
  
  await clearAllDatabaseData();
}

// Ejecutar si es llamado directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  clearAllDatabaseDataWithConfirmation()
    .then(() => {
      console.log("🎉 Proceso completado");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Error fatal:", error);
      process.exit(1);
    });
}
