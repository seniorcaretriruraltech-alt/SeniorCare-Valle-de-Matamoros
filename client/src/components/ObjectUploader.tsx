import { useState } from "react";
import type { ReactNode } from "react";
import Uppy from "@uppy/core";
import { DashboardModal } from "@uppy/react";
import "@uppy/core/dist/style.min.css";
import "@uppy/dashboard/dist/style.min.css";
import AwsS3 from "@uppy/aws-s3";
import type { UploadResult } from "@uppy/core";
import { Button } from "@/components/ui/button";

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  onGetUploadParameters: () => Promise<{
    method: "PUT";
    url: string;
  }>;
  onComplete?: (
    result: UploadResult<Record<string, unknown>, Record<string, unknown>>
  ) => void;
  buttonClassName?: string;
  children: ReactNode;
}

/**
 * Un componente de subida de archivos que se renderiza como un botón y proporciona una interfaz modal para
 * la gestión de archivos.
 * 
 * Características:
 * - Se renderiza como un botón personalizable que abre un modal de subida de archivos
 * - Proporciona una interfaz modal para:
 *   - Selección de archivos
 *   - Vista previa de archivos
 *   - Seguimiento del progreso de subida
 *   - Visualización del estado de subida
 * 
 * El componente usa Uppy por debajo para manejar toda la funcionalidad de subida de archivos.
 * Todas las características de gestión de archivos son manejadas automáticamente por el modal dashboard de Uppy.
 * 
 * @param props - Propiedades del componente
 * @param props.maxNumberOfFiles - Número máximo de archivos permitidos para subir
 *   (por defecto: 1)
 * @param props.maxFileSize - Tamaño máximo de archivo en bytes (por defecto: 10MB)
 * @param props.onGetUploadParameters - Función para obtener parámetros de subida (método y URL).
 *   Típicamente usada para obtener una URL presignada del servidor backend para subidas
 *   directas a S3.
 * @param props.onComplete - Función callback llamada cuando la subida está completa. Típicamente
 *   usada para hacer llamadas API post-subida para actualizar el estado del servidor y configurar políticas ACL
 *   de objetos.
 * @param props.buttonClassName - Nombre de clase CSS opcional para el botón
 * @param props.children - Contenido a renderizar dentro del botón
 */
export function ObjectUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 10485760, // 10MB por defecto
  onGetUploadParameters,
  onComplete,
  buttonClassName,
  children,
}: ObjectUploaderProps) {
  const [showModal, setShowModal] = useState(false);
  const [uppy] = useState(() =>
    new Uppy({
      restrictions: {
        maxNumberOfFiles,
        maxFileSize,
        allowedFileTypes: ['image/*', 'video/*'], // Solo imágenes y videos para personas mayores
      },
      autoProceed: false,
    })
      .use(AwsS3, {
        shouldUseMultipart: false,
        getUploadParameters: onGetUploadParameters,
      })
      .on("complete", (result) => {
        onComplete?.(result);
        setShowModal(false);
      })
  );

  return (
    <div>
      <Button 
        onClick={() => setShowModal(true)} 
        className={buttonClassName}
        data-testid="button-upload-media"
      >
        {children}
      </Button>

      <DashboardModal
        uppy={uppy}
        open={showModal}
        onRequestClose={() => setShowModal(false)}
        proudlyDisplayPoweredByUppy={false}
        locale={{
          strings: {
            // Traducciones al español para personas mayores
            dropPaste: 'Arrastra archivos aquí o %{browse}',
            browse: 'busca',
            uploadComplete: 'Subida completada',
            uploadPaused: 'Subida pausada',
            resumeUpload: 'Continuar subida',
            pauseUpload: 'Pausar subida',
            retryUpload: 'Reintentar subida',
            cancelUpload: 'Cancelar subida',
            xFilesSelected: {
              0: '%{smart_count} archivo seleccionado',
              1: '%{smart_count} archivos seleccionados',
            },
            uploadingXFiles: {
              0: 'Subiendo %{smart_count} archivo',
              1: 'Subiendo %{smart_count} archivos',
            },
            processingXFiles: {
              0: 'Procesando %{smart_count} archivo',
              1: 'Procesando %{smart_count} archivos',
            },
          },
        }}
      />
    </div>
  );
}