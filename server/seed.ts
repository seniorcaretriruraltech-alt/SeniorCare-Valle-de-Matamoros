import { storage } from "./storage";

export async function seedData() {
  try {
    console.log("🌱 Iniciando sembrado de datos...");

    // ID fijo para el municipio Valle de Matamoros (se crea siempre con este ID)
    const VALLE_MATAMOROS_ID = "valle-de-matamoros-default";

    // Crear municipio Valle de Matamoros con ID fijo
    try {
      const municipalities = await storage.getAllMunicipalities();
      const existingMunicipality = municipalities.find(m => m.id === VALLE_MATAMOROS_ID);
      
      if (!existingMunicipality) {
        await storage.createMunicipality({
          id: VALLE_MATAMOROS_ID,
          name: "Valle de Matamoros",
          photo: "/Plaza_España-Bodonal.jpg"
        });
        console.log("✅ Municipio creado: Valle de Matamoros con ID:", VALLE_MATAMOROS_ID);
      } else {
        console.log("ℹ️ Municipio Valle de Matamoros ya existe con ID:", VALLE_MATAMOROS_ID);
      }
    } catch (error) {
      console.error("❌ Error creando municipio:", error);
    }

    // Crear administrador por defecto usando el ID fijo del municipio
    try {
      const existingAdmin = await storage.getAdminByEmail("admin@seniorcare.com");
      if (!existingAdmin) {
        await storage.createAdmin({
          email: "admin@seniorcare.com",
          password: "admin123", // Será hasheado automáticamente
          name: "Administrador Principal",
          municipalityId: VALLE_MATAMOROS_ID
        });
        console.log("✅ Administrador creado: admin@seniorcare.com / admin123");
      } else {
        console.log("ℹ️ Administrador ya existe");
      }
    } catch (error) {
      console.error("❌ Error creando administrador:", error);
    }

    console.log("ℹ️ No se crearán usuarios de ejemplo automáticamente");

    console.log("🎉 Sembrado de datos completado");
  } catch (error) {
    console.error("❌ Error en sembrado de datos:", error);
  }
}

// Ejecutar si es llamado directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  seedData();
}