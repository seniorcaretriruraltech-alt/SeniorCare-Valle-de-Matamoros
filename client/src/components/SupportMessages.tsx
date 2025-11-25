
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MessageCircle, Eye } from "lucide-react";

interface SupportMessage {
  id: string;
  content: string;
  type: 'text' | 'image' | 'video' | 'audio';
  mediaUrl?: string;
  seen: boolean;
  createdAt: string;
  fromSupportId: string;
}

interface SupportMessagesProps {
  onBack: () => void;
  userId: string;
}

export default function SupportMessages({ onBack, userId }: SupportMessagesProps) {
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMessages = async () => {
    try {
      const response = await fetch(`/api/users/${userId}/support-messages`);
      if (response.ok) {
        const data = await response.json();
        setMessages(data);
      }
    } catch (error) {
      console.error("Error fetching support messages:", error);
    } finally {
      setLoading(false);
    }
  };

  const markMessagesAsSeen = async () => {
    try {
      await fetch(`/api/users/${userId}/support-messages/mark-seen`, {
        method: 'PUT'
      });
      fetchMessages(); // Refresh messages
    } catch (error) {
      console.error("Error marking messages as seen:", error);
    }
  };

  const deleteSeenMessages = async () => {
    try {
      await fetch(`/api/users/${userId}/support-messages/delete-seen`, {
        method: 'DELETE'
      });
      console.log('Mensajes vistos borrados al cerrar sesión');
    } catch (error) {
      console.error("Error deleting seen messages:", error);
    }
  };

  const handleBack = () => {
    // Borrar mensajes vistos al volver/cerrar sesión
    deleteSeenMessages();
    onBack();
  };

  useEffect(() => {
    fetchMessages();
    // Mark messages as seen when component loads
    markMessagesAsSeen();
  }, [userId]);

  const renderMessage = (message: SupportMessage) => {
    return (
      <Card key={message.id} className={`mb-4 ${!message.seen ? 'border-blue-500' : ''}`}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-2">
            <span className="text-sm text-muted-foreground">
              {new Date(message.createdAt).toLocaleString('es-ES')}
            </span>
            {!message.seen && (
              <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded">Nuevo</span>
            )}
          </div>
          
          {message.type === 'text' && (
            <p className="text-lg">{message.content}</p>
          )}
          
          {message.type === 'image' && message.mediaUrl && (
            <div>
              <p className="text-lg mb-2">{message.content}</p>
              <img 
                src={message.mediaUrl} 
                alt="Imagen adjunta" 
                className="max-w-full h-auto rounded-lg"
              />
            </div>
          )}
          
          {message.type === 'video' && message.mediaUrl && (
            <div>
              <p className="text-lg mb-2">{message.content}</p>
              <video 
                controls 
                className="max-w-full h-auto rounded-lg"
              >
                <source src={message.mediaUrl} type="video/mp4" />
                Tu navegador no soporta el elemento de video.
              </video>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 p-4">
        <div className="max-w-4xl mx-auto">
          <p className="text-center text-lg">Cargando mensajes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={handleBack}
            className="h-12 w-12"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Mensajes de Apoyo</h1>
            <p className="text-lg text-muted-foreground">
              Mensajes de tus familiares y cuidadores
            </p>
          </div>
        </div>

        {messages.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <MessageCircle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No hay mensajes</h3>
              <p className="text-muted-foreground">
                Cuando tus familiares te envíen mensajes, aparecerán aquí.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {messages.map(renderMessage)}
          </div>
        )}
      </div>
    </div>
  );
}
