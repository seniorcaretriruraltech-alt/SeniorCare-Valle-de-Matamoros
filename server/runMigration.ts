
import { db } from "./db";
import { sql } from "drizzle-orm";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  try {
    console.log("🔄 Ejecutando migración para agregar columna thumbnail...");
    
    // Leer el archivo de migración
    const migrationPath = path.join(__dirname, "migrations", "add_thumbnail_column.sql");
    const migrationSQL = fs.readFileSync(migrationPath, "utf-8");
    
    // Ejecutar cada statement SQL
    const statements = migrationSQL.split(';').filter(stmt => stmt.trim());
    
    for (const statement of statements) {
      if (statement.trim()) {
        await db.execute(sql.raw(statement.trim()));
        console.log("✅ Ejecutado:", statement.trim().substring(0, 50) + "...");
      }
    }
    
    console.log("🎉 Migración completada exitosamente");
  } catch (error) {
    console.error("❌ Error ejecutando migración:", error);
  } finally {
    process.exit(0);
  }
}

runMigration();
