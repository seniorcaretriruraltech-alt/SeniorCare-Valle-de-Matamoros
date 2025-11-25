import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Upload, FileImage, FileVideo, FileAudio } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface FileUploadModalProps {
  userId: string;
  onUploadComplete?: () => void;
}

export default function FileUploadModal({ userId, onUploadComplete }: FileUploadModalProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadFileMutation = useMutation({
    mutationFn: async (file: File) => {
      setUploading(true);

      // 1. Obtener URL de subida
      const uploadUrlResponse = await fetch(`/api/users/${userId}/media/upload-url`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!uploadUrlResponse.ok) {
        throw new Error('Error obteniendo URL de subida');
      }

      const { uploadURL } = await uploadUrlResponse.json();

      // 2. Subir archivo a la URL firmada
      const uploadResponse = await fetch(uploadURL, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type
        }
      });

      if (!uploadResponse.ok) {
        throw new Error('Error subiendo archivo');
      }

      // 3. Confirmar subida en la base de datos
      const confirmResponse = await fetch(`/api/users/${userId}/media`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fileURL: uploadURL,
          title: title || file.name,
          description: description,
          mimeType: file.type,
          size: file.size,
          originalName: file.name
        })
      });

      if (!confirmResponse.ok) {
        throw new Error('Error confirmando subida');
      }

      return confirmResponse.json();
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['/api/users', userId, 'media'] });
      setOpen(false);
      resetForm();
      toast({
        title: "Archivo subido",
        description: "Tu archivo se ha guardado correctamente."
      });

      // Call the callback to refresh the media list
      if (onUploadComplete) {
        onUploadComplete();
      }
    },
    onError: (error) => {
      console.error('Error uploading file:', error);
      toast({
        title: "Error",
        description: "No se pudo subir el archivo. Inténtalo de nuevo.",
        variant: "destructive"
      });
    },
    onSettled: () => {
      setUploading(false);
    }
  });

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validar tipo de archivo
      const allowedTypes = ['image/', 'video/', 'audio/'];
      const isValidType = allowedTypes.some(type => file.type.startsWith(type));

      if (!isValidType) {
        toast({
          title: "Tipo de archivo no válido",
          description: "Solo se permiten imágenes, videos y audios.",
          variant: "destructive"
        });
        return;
      }

      // Validar tamaño (max 50MB)
      if (file.size > 50 * 1024 * 1024) {
        toast({
          title: "Archivo muy grande",
          description: "El archivo no puede ser mayor a 50MB.",
          variant: "destructive"
        });
        return;
      }

      setSelectedFile(file);
      if (!title) {
        setTitle(file.name);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedFile) {
      toast({
        title: "Archivo requerido",
        description: "Por favor selecciona un archivo para subir.",
        variant: "destructive"
      });
      return;
    }

    uploadFileMutation.mutate(selectedFile);
  };

  const getFileIcon = () => {
    if (!selectedFile) return <Upload className="h-4 w-4" />;

    if (selectedFile.type.startsWith('image/')) return <FileImage className="h-4 w-4" />;
    if (selectedFile.type.startsWith('video/')) return <FileVideo className="h-4 w-4" />;
    if (selectedFile.type.startsWith('audio/')) return <FileAudio className="h-4 w-4" />;

    return <Upload className="h-4 w-4" />;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="h-12 px-6" data-testid="button-upload">
          <Upload className="mr-2 h-5 w-5" />
          Subir Archivo
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Subir Recuerdo</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="file">Archivo *</Label>
            <Input
              id="file"
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*,audio/*"
              onChange={handleFileSelect}
              required
            />
            {selectedFile && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {getFileIcon()}
                <span>{selectedFile.name}</span>
                <span>({(selectedFile.size / 1024 / 1024).toFixed(1)} MB)</span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Título</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título del recuerdo"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe tu recuerdo (opcional)"
              rows={3}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={uploading || !selectedFile}
              className="flex-1"
            >
              {uploading ? "Subiendo..." : "Subir"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}