
-- Migración para añadir columna thumbnail a la tabla media_files
ALTER TABLE media_files 
ADD COLUMN IF NOT EXISTS thumbnail TEXT;

-- Actualizar registros existentes de videos para usar la URL original como thumbnail temporalmente
UPDATE media_files 
SET thumbnail = url 
WHERE mime_type LIKE 'video/%' AND thumbnail IS NULL;
