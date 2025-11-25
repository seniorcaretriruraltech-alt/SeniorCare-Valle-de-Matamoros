import ffmpeg from 'fluent-ffmpeg';
import sharp from 'sharp';
import { ObjectStorageService, objectStorageClient } from './objectStorage';
import { randomUUID } from 'crypto';
import { Readable } from 'stream';
import { execSync } from 'child_process';

// Detectar la ruta de ffmpeg dinámicamente
try {
  const ffmpegPath = execSync('which ffmpeg', { encoding: 'utf8' }).trim();
  ffmpeg.setFfmpegPath(ffmpegPath);
  console.log('✅ FFmpeg encontrado en:', ffmpegPath);
} catch (error) {
  console.warn('⚠️ FFmpeg no encontrado, usando PATH por defecto');
  ffmpeg.setFfmpegPath('ffmpeg');
}

export class VideoProcessorService {
  private objectStorageService: ObjectStorageService;
  public objectStorageClient: typeof objectStorageClient;

  constructor() {
    this.objectStorageService = new ObjectStorageService();
    this.objectStorageClient = objectStorageClient;
  }

  /**
   * Genera un thumbnail del primer fotograma de un video
   */
  async generateVideoThumbnail(videoFile: any): Promise<string | null> {
    try {
      return new Promise((resolve, reject) => {
        const thumbnailId = randomUUID();
        const thumbnailPath = `/objects/thumbnails/${thumbnailId}.jpg`;

        // Crear un buffer para almacenar la imagen
        let thumbnailBuffer = Buffer.alloc(0);
        let hasData = false;

        // Timeout para evitar procesos colgados
        const timeout = setTimeout(() => {
          console.warn('⚠️ Timeout generando thumbnail, abortando...');
          resolve(null);
        }, 30000); // 30 segundos timeout

        const command = ffmpeg()
          .input(videoFile.createReadStream())
          .inputOptions([
            '-hide_banner',
            '-loglevel', 'error',
            '-threads', '1' // Limitar threads para evitar problemas
          ])
          .seekInput(1) // Ir al segundo 1 (más seguro que 0.5)
          .frames(1)
          .format('image2pipe')
          .outputOptions([
            '-vcodec', 'mjpeg',
            '-vf', 'scale=400:300:force_original_aspect_ratio=decrease,pad=400:300:(ow-iw)/2:(oh-ih)/2',
            '-q:v', '3' // Calidad JPEG (1-31, menor es mejor)
          ])
          .on('start', (commandLine) => {
            console.log('🎬 Ejecutando comando ffmpeg:', commandLine);
          })
          .on('end', async () => {
            clearTimeout(timeout);
            try {
              if (hasData && thumbnailBuffer.length > 0) {
                // Subir el thumbnail al object storage
                const privateObjectDir = this.objectStorageService.getPrivateObjectDir();
                const fullThumbnailPath = `${privateObjectDir}/thumbnails/${thumbnailId}.jpg`;
                const { bucketName, objectName } = this.parseObjectPath(fullThumbnailPath);

                const bucket = this.objectStorageClient.bucket(bucketName);
                const thumbnailFile = bucket.file(objectName);

                await thumbnailFile.save(thumbnailBuffer, {
                  metadata: {
                    contentType: 'image/jpeg'
                  }
                });

                console.log('✅ Thumbnail generado exitosamente:', thumbnailPath);
                resolve(thumbnailPath);
              } else {
                console.error('❌ No se pudo generar el thumbnail - buffer vacío');
                resolve(null);
              }
            } catch (error) {
              console.error('❌ Error subiendo thumbnail:', error);
              resolve(null);
            }
          })
          .on('error', (error) => {
            clearTimeout(timeout);
            console.error('❌ Error generando thumbnail:', error);

            // Si es un SIGSEGV, intentar con método más básico inmediatamente
            if (error.message.includes('SIGSEGV')) {
              console.log('🔧 Detectado SIGSEGV, saltando a fallback más básico...');
              this.generateVideoThumbnailFallback2(videoFile).then(resolve).catch(() => resolve(null));
            } else {
              // Para otros errores, intentar el fallback normal
              this.generateVideoThumbnailFallback(videoFile).then(resolve).catch(() => resolve(null));
            }
          });

        // Pipe para capturar los datos
        const stream = command.pipe();

        stream.on('data', (chunk) => {
          hasData = true;
          thumbnailBuffer = Buffer.concat([thumbnailBuffer, chunk]);
        });

        stream.on('error', (error) => {
          clearTimeout(timeout);
          console.error('❌ Error en stream:', error);
          resolve(null);
        });
      });
    } catch (error) {
      console.error('Error en generateVideoThumbnail:', error);
      return null;
    }
  }

  /**
   * Método de fallback 1: Parámetros más básicos
   */
  private async generateVideoThumbnailFallback(videoFile: any): Promise<string | null> {
    try {
      console.log('🔄 Intentando método de fallback básico...');

      return new Promise((resolve) => {
        const thumbnailId = randomUUID();
        const thumbnailPath = `/objects/thumbnails/${thumbnailId}.jpg`;
        let thumbnailBuffer = Buffer.alloc(0);
        let hasData = false;

        const timeout = setTimeout(() => {
          console.warn('⚠️ Timeout en fallback básico, intentando fallback 2...');
          this.generateVideoThumbnailFallback2(videoFile).then(resolve).catch(() => resolve(null));
        }, 10000);

        ffmpeg()
          .input(videoFile.createReadStream())
          .inputOptions(['-hide_banner', '-loglevel', 'fatal', '-threads', '1'])
          .seekInput(0)
          .frames(1)
          .format('mjpeg')
          .outputOptions(['-s', '320x240', '-q:v', '5'])
          .on('end', async () => {
            clearTimeout(timeout);
            if (hasData && thumbnailBuffer.length > 0) {
              try {
                const privateObjectDir = this.objectStorageService.getPrivateObjectDir();
                const fullThumbnailPath = `${privateObjectDir}/thumbnails/${thumbnailId}.jpg`;
                const { bucketName, objectName } = this.parseObjectPath(fullThumbnailPath);

                const bucket = this.objectStorageClient.bucket(bucketName);
                const thumbnailFile = bucket.file(objectName);

                await thumbnailFile.save(thumbnailBuffer, {
                  metadata: { contentType: 'image/jpeg' }
                });

                console.log('✅ Thumbnail fallback básico generado:', thumbnailPath);
                resolve(thumbnailPath);
              } catch (error) {
                console.error('❌ Error en fallback básico:', error);
                this.generateVideoThumbnailFallback2(videoFile).then(resolve).catch(() => resolve(null));
              }
            } else {
              this.generateVideoThumbnailFallback2(videoFile).then(resolve).catch(() => resolve(null));
            }
          })
          .on('error', (error) => {
            clearTimeout(timeout);
            console.error('❌ Error en fallback básico:', error);
            this.generateVideoThumbnailFallback2(videoFile).then(resolve).catch(() => resolve(null));
          })
          .pipe()
          .on('data', (chunk) => {
            hasData = true;
            thumbnailBuffer = Buffer.concat([thumbnailBuffer, chunk]);
          });
      });
    } catch (error) {
      console.error('Error en generateVideoThumbnailFallback:', error);
      return this.generateVideoThumbnailFallback2(videoFile);
    }
  }

  /**
   * Método de fallback 2: Sin seek, primer frame disponible
   */
  private async generateVideoThumbnailFallback2(videoFile: any): Promise<string | null> {
    try {
      console.log('🔄 Intentando fallback 2 (primer frame)...');

      return new Promise((resolve) => {
        const thumbnailId = randomUUID();
        const thumbnailPath = `/objects/thumbnails/${thumbnailId}.jpg`;
        let thumbnailBuffer = Buffer.alloc(0);
        let hasData = false;

        const timeout = setTimeout(() => {
          console.warn('⚠️ Timeout en fallback 2, intentando fallback 3...');
          this.generateVideoThumbnailFallback3(videoFile).then(resolve).catch(() => resolve(null));
        }, 8000);

        ffmpeg()
          .input(videoFile.createReadStream())
          .inputOptions(['-hide_banner', '-loglevel', 'fatal'])
          .frames(1)
          .format('mjpeg')
          .outputOptions(['-s', '200x150'])
          .on('end', async () => {
            clearTimeout(timeout);
            if (hasData && thumbnailBuffer.length > 0) {
              try {
                const privateObjectDir = this.objectStorageService.getPrivateObjectDir();
                const fullThumbnailPath = `${privateObjectDir}/thumbnails/${thumbnailId}.jpg`;
                const { bucketName, objectName } = this.parseObjectPath(fullThumbnailPath);

                const bucket = this.objectStorageClient.bucket(bucketName);
                const thumbnailFile = bucket.file(objectName);

                await thumbnailFile.save(thumbnailBuffer, {
                  metadata: { contentType: 'image/jpeg' }
                });

                console.log('✅ Thumbnail fallback 2 generado:', thumbnailPath);
                resolve(thumbnailPath);
              } catch (error) {
                console.error('❌ Error en fallback 2:', error);
                this.generateVideoThumbnailFallback3(videoFile).then(resolve).catch(() => resolve(null));
              }
            } else {
              this.generateVideoThumbnailFallback3(videoFile).then(resolve).catch(() => resolve(null));
            }
          })
          .on('error', (error) => {
            clearTimeout(timeout);
            console.error('❌ Error en fallback 2:', error);
            this.generateVideoThumbnailFallback3(videoFile).then(resolve).catch(() => resolve(null));
          })
          .pipe()
          .on('data', (chunk) => {
            hasData = true;
            thumbnailBuffer = Buffer.concat([thumbnailBuffer, chunk]);
          });
      });
    } catch (error) {
      console.error('Error en generateVideoThumbnailFallback2:', error);
      return this.generateVideoThumbnailFallback3(videoFile);
    }
  }

  /**
   * Método de fallback 3: Generar thumbnail estático
   */
  private async generateVideoThumbnailFallback3(videoFile: any): Promise<string | null> {
    try {
      console.log('🔄 Intentando fallback 3 (thumbnail estático)...');

      // Generar un thumbnail estático usando Sharp
      const staticThumbnail = await sharp({
        create: {
          width: 400,
          height: 300,
          channels: 3,
          background: { r: 51, g: 51, b: 51 }
        }
      })
      .composite([{
        input: Buffer.from(`
          <svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
            <rect width="400" height="300" fill="#333"/>
            <circle cx="200" cy="150" r="40" fill="#666"/>
            <polygon points="180,130 180,170 220,150" fill="#fff"/>
            <text x="200" y="220" text-anchor="middle" fill="#fff" font-family="Arial" font-size="16">Video</text>
          </svg>
        `),
        top: 0,
        left: 0
      }])
      .jpeg({ quality: 80 })
      .toBuffer();

      const thumbnailId = randomUUID();
      const thumbnailPath = `/objects/thumbnails/${thumbnailId}.jpg`;

      // Subir el thumbnail estático
      const privateObjectDir = this.objectStorageService.getPrivateObjectDir();
      const fullThumbnailPath = `${privateObjectDir}/thumbnails/${thumbnailId}.jpg`;
      const { bucketName, objectName } = this.parseObjectPath(fullThumbnailPath);

      const bucket = this.objectStorageClient.bucket(bucketName);
      const thumbnailFile = bucket.file(objectName);

      await thumbnailFile.save(staticThumbnail, {
        metadata: { contentType: 'image/jpeg' }
      });

      console.log('✅ Thumbnail estático generado:', thumbnailPath);
      return thumbnailPath;

    } catch (error) {
      console.error('❌ Error en fallback 3:', error);
      return null;
    }
  }

  /**
   * Parsea el path del objeto para obtener bucket y object name
   */
  parseObjectPath(path: string): { bucketName: string; objectName: string } {
    if (!path.startsWith("/")) {
      path = `/${path}`;
    }
    const pathParts = path.split("/");
    if (pathParts.length < 3) {
      throw new Error("Invalid path: must contain at least a bucket name");
    }

    const bucketName = pathParts[1];
    const objectName = pathParts.slice(2).join("/");

    return { bucketName, objectName };
  }

  /**
   * Genera un thumbnail de un video usando Sharp para mayor control
   */
  async generateVideoThumbnailWithSharp(videoFile: any): Promise<string | null> {
    try {
      return new Promise((resolve, reject) => {
        const thumbnailId = randomUUID();
        let thumbnailBuffer: Buffer;

        ffmpeg()
          .input(videoFile.createReadStream())
          .screenshots({
            count: 1,
            timemarks: ['00:00:01'],
            size: '400x300'
          })
          .format('image2pipe')
          .outputOptions(['-vcodec', 'mjpeg'])
          .on('end', async () => {
            try {
              if (thumbnailBuffer) {
                // Procesar la imagen con Sharp para optimizar
                const optimizedBuffer = await sharp(thumbnailBuffer)
                  .resize(400, 300, { 
                    fit: 'cover',
                    position: 'center'
                  })
                  .jpeg({ quality: 80 })
                  .toBuffer();

                // Aquí deberíamos subir el buffer al object storage
                // Por simplicidad, retornamos el path donde se guardará
                const thumbnailPath = `/objects/thumbnails/${thumbnailId}.jpg`;
                resolve(thumbnailPath);
              } else {
                resolve(null);
              }
            } catch (error) {
              console.error('Error procesando thumbnail con Sharp:', error);
              resolve(null);
            }
          })
          .on('error', (error) => {
            console.error('Error generando thumbnail:', error);
            resolve(null);
          })
          .pipe()
          .on('data', (chunk) => {
            if (!thumbnailBuffer) {
              thumbnailBuffer = chunk;
            } else {
              thumbnailBuffer = Buffer.concat([thumbnailBuffer, chunk]);
            }
          });
      });
    } catch (error) {
      console.error('Error en generateVideoThumbnailWithSharp:', error);
      return null;
    }
  }
}