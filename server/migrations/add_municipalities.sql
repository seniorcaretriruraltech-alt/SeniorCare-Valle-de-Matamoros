
-- Crear tabla de municipios
CREATE TABLE IF NOT EXISTS municipalities (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  photo TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Agregar columna municipalityId a la tabla admins
ALTER TABLE admins ADD COLUMN IF NOT EXISTS municipality_id VARCHAR REFERENCES municipalities(id) ON DELETE CASCADE;

-- Crear índice para mejorar el rendimiento de búsquedas
CREATE INDEX IF NOT EXISTS idx_admins_municipality ON admins(municipality_id);
