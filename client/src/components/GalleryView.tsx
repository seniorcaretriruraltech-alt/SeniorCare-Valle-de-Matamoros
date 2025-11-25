import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Play, Pause, Volume2, Heart, X, ZoomIn, UploadCloud, Trash2 } from "lucide-react";
import FileUploadModal from "./FileUploadModal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface MediaItem {
  id: string;
  type: 'photo' | 'video' | 'audio';
  url: string;
  title: string;
  date: string;
  thumbnail: string;
  isFavorite: boolean;
}

interface GalleryViewProps {
  onBack: () => void;
  userId: string;
}

export default function GalleryView({ onBack, userId }: GalleryViewProps) {
  const [filter, setFilter] = useState<'all' | 'photos' | 'videos'>('all');
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);


  const fetchMedia = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/users/${userId}/media`);

      if (response.ok) {
        const data = await response.json();
        console.log('📊 Datos recibidos del servidor:', data);

        const formattedMedia = data.map((item: any) => {
          const formattedItem = {
            id: item.id,
            type: item.mimeType.startsWith('image/') ? 'photo' : 
                  item.mimeType.startsWith('video/') ? 'video' : 'audio',
            url: `/api/users/${userId}/objects${item.url}`,
            title: item.title || item.originalName,
            date: new Date(item.uploadedAt).toLocaleDateString('es-ES'),
            thumbnail: item.thumbnail ? `/api/users/${userId}${item.thumbnail}` : `/api/users/${userId}/objects${item.url}`,
            isFavorite: item.isFavorite
          };

          if (item.mimeType.startsWith('video/')) {
            console.log('🎬 Video formateado:', {
              title: formattedItem.title,
              originalThumbnail: item.thumbnail,
              finalThumbnail: formattedItem.thumbnail,
              url: formattedItem.url
            });
          }

          return formattedItem;
        });
        setMedia(formattedMedia);
      }
    } catch (error) {
      console.error('Error fetching media:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchMedia();
    }
  }, [userId]);

  // Refresh media when component becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && userId) {
        fetchMedia();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [userId]);

  const filteredMedia = media.filter(item => {
    if (filter === 'all') return true;
    if (filter === 'photos') return item.type === 'photo';
    if (filter === 'videos') return item.type === 'video';
    return true;
  });

  const toggleFavorite = (id: string) => {
    console.log('Toggle favorite:', id);
    // TODO: Implement actual favorite toggle logic
    setMedia(prevMedia => 
      prevMedia.map(item => 
        item.id === id ? { ...item, isFavorite: !item.isFavorite } : item
      )
    );
  };

  const deleteMedia = async (id: string) => {
    try {
      const response = await fetch(`/api/media/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': 'Bearer mock-jwt-token' // En producción usar token real
        }
      });

      if (response.ok) {
        // Actualizar la lista local removiendo el elemento eliminado
        setMedia(prevMedia => prevMedia.filter(item => item.id !== id));
        console.log('✅ Recuerdo eliminado exitosamente');
      } else {
        console.error('❌ Error eliminando recuerdo:', await response.text());
      }
    } catch (error) {
      console.error('❌ Error eliminando recuerdo:', error);
    }
  };



  const getMediaIcon = (type: MediaItem['type']) => {
    switch (type) {
      case 'video':
        return <Play className="h-8 w-8 text-white" />;
      case 'audio':
        return <Volume2 className="h-8 w-8 text-white" />;
      default:
        return null;
    }
  };

  const openMediaViewer = (mediaItem: MediaItem) => {
    setSelectedMedia(mediaItem);
  };

  const closeMediaViewer = () => {
    setSelectedMedia(null);
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="h-12 w-12"
            data-testid="button-back"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div className="flex-1">
            <h1 className="text-4xl font-bold text-foreground">Mis Recuerdos</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Tu galería personal
            </p>
          </div>
          <FileUploadModal userId={userId} onUploadComplete={fetchMedia} />
        </div>

        {/* Filter Buttons */}
        <div className="flex gap-2">
          <Button
            variant={filter === 'all' ? 'default' : 'outline'}
            onClick={() => setFilter('all')}
            className="px-4 py-2"
          >
            Todos
          </Button>
          <Button
            variant={filter === 'photos' ? 'default' : 'outline'}
            onClick={() => setFilter('photos')}
            className="px-4 py-2"
          >
            Fotos
          </Button>
          <Button
            variant={filter === 'videos' ? 'default' : 'outline'}
            onClick={() => setFilter('videos')}
            className="px-4 py-2"
          >
            Videos
          </Button>
        </div>

        {/* Media Grid */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold text-foreground">
            Mis Recuerdos ({filteredMedia.length})
          </h2>

          {loading ? (
            <Card>
              <CardContent className="p-12 text-center">
                <div className="text-xl text-muted-foreground">Cargando recuerdos...</div>
              </CardContent>
            </Card>
          ) : filteredMedia.length === 0 ? (
            <div className="text-center py-16">
              <UploadCloud className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-2xl font-semibold text-foreground mb-2">
                No hay recuerdos aún
              </h3>
              <p className="text-lg text-muted-foreground">
                Sube tus primeras fotos, videos o audios para comenzar
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMedia.map((mediaItem) => (
                <Card
                  key={mediaItem.id}
                  className="hover-elevate cursor-pointer transition-all group"
                  onClick={() => openMediaViewer(mediaItem)}
                  data-testid={`card-media-${mediaItem.id}`}
                >
                  <CardContent className="p-0 relative">
                    <div className="aspect-video relative overflow-hidden rounded-lg">
                      <img
                        src={mediaItem.thumbnail}
                        alt={mediaItem.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          // Si falla cargar el thumbnail, mostrar un placeholder
                          const target = e.target as HTMLImageElement;
                          console.log('❌ Error cargando thumbnail:', mediaItem.thumbnail, 'para', mediaItem.title);

                          // Crear un placeholder SVG más robusto
                          const placeholderSvg = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`
                            <svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
                              <rect width="400" height="300" fill="#333"/>
                              <circle cx="200" cy="150" r="40" fill="#666"/>
                              <polygon points="180,130 180,170 220,150" fill="#fff"/>
                              <text x="200" y="220" text-anchor="middle" fill="#fff" font-family="Arial" font-size="16">Video</text>
                            </svg>
                          `)}`;
                          target.src = placeholderSvg;
                        }}
                      />

                      {/* Media Type Overlay - Siempre visible para videos */}
                      {mediaItem.type === 'video' && (
                        <>
                          {/* Overlay permanente para videos */}
                          <div className="absolute bottom-2 left-2 bg-black/70 rounded-full p-1">
                            <Play className="h-4 w-4 text-white" />
                          </div>
                          {/* Overlay hover para reproducir */}
                          <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="bg-black/70 rounded-full p-3">
                              <Play className="h-8 w-8 text-white fill-current" />
                            </div>
                          </div>
                        </>
                      )}

                      {/* Media Type Overlay para audio */}
                      {mediaItem.type === 'audio' && (
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="bg-black/70 rounded-full p-3">
                            {getMediaIcon(mediaItem.type)}
                          </div>
                        </div>
                      )}

                      {/* Botones superiores */}
                      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {/* Favorite Button */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className={`h-8 w-8 ${
                            mediaItem.isFavorite ? 'text-red-500' : 'text-white'
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(mediaItem.id);
                          }}
                          data-testid={`button-favorite-${mediaItem.id}`}
                        >
                          <Heart className={`h-5 w-5 ${mediaItem.isFavorite ? 'fill-current' : ''}`} />
                        </Button>

                        {/* Delete Button */}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-white hover:text-red-500"
                              onClick={(e) => {
                                e.stopPropagation();
                              }}
                              data-testid={`button-delete-${mediaItem.id}`}
                            >
                              <Trash2 className="h-5 w-5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>¿Eliminar este recuerdo?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta acción no se puede deshacer. El archivo "{mediaItem.title}" será eliminado permanentemente.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteMedia(mediaItem.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Eliminar
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>

                      {/* Zoom Icon */}
                      <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ZoomIn className="h-6 w-6 text-white" />
                      </div>
                    </div>

                    <div className="p-4 space-y-2">
                      <h3 className="text-lg font-semibold text-foreground truncate">
                        {mediaItem.title}
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        {mediaItem.date}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Media Viewer Modal */}
      {selectedMedia && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-6">
          <div className="relative max-w-4xl w-full">
            {/* Close Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={closeMediaViewer}
              className="absolute -top-12 right-0 text-white h-12 w-12"
              data-testid="button-close-viewer"
            >
              <X className="h-8 w-8" />
            </Button>

            {/* Media Content */}
            <div className="bg-black rounded-lg overflow-hidden">
              {selectedMedia.type === 'photo' && (
                <img
                  src={selectedMedia.url}
                  alt={selectedMedia.title}
                  className="w-full h-auto max-h-[70vh] object-contain"
                />
              )}

              {selectedMedia.type === 'video' && (
                <video
                  src={selectedMedia.url}
                  className="w-full h-auto max-h-[70vh] object-contain"
                  controls={true}
                  preload="metadata"
                />
              )}

              {selectedMedia.type === 'audio' && (
                <div className="p-12 text-center">
                  <Volume2 className="h-24 w-24 text-white mx-auto mb-6" />
                  <audio
                    src={selectedMedia.url}
                    className="w-full max-w-md mx-auto"
                    controls={true}
                    preload="metadata"
                  />
                </div>
              )}
            </div>

            {/* Media Info */}
            <div className="mt-4 text-center">
              <h3 className="text-xl font-semibold text-white mb-2">
                {selectedMedia.title}
              </h3>
              <p className="text-gray-300">
                {selectedMedia.date}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}