import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Calendar,
  Gamepad2,
  Camera,
  MessageCircle,
  BarChart3,
  Settings,
  LogOut,
  Bell,
  Users
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Footer } from "./Footer";

interface UserMenuProps {
  userName: string;
  userPhoto?: string;
  userId: string;
  onNavigate: (module: string) => void;
  onSettings: () => void;
  onLogout: () => void;
}

interface UserStats {
  pendingReminders: number;
  totalMemories: number;
  lastGamePlayed: string;
  lastConversation: string;
  activeDays: number;
}

export default function UserMenu({
  userName,
  userPhoto,
  userId,
  onNavigate,
  onSettings,
  onLogout
}: UserMenuProps) {
  const [stats, setStats] = useState<UserStats>({
    pendingReminders: 0,
    totalMemories: 0,
    lastGamePlayed: 'nunca',
    lastConversation: 'nunca',
    activeDays: 0
  });
  const [loading, setLoading] = useState(true);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);

  // Obtener mensajes de apoyo para verificar si hay nuevos
  const { data: supportMessages = [], refetch: refetchSupportMessages } = useQuery({
    queryKey: ['/api/users', userId, 'support-messages'],
    enabled: !!userId,
    refetchInterval: 5000 // Actualizar cada 5 segundos para ver mensajes nuevos más rápido
  });

  const fetchStats = async () => {
    try {
      setLoading(true);

      // Obtener estadísticas de recordatorios
      const remindersStatsResponse = await fetch(`/api/users/${userId}/reminders/stats`);
      const remindersStats = remindersStatsResponse.ok ? await remindersStatsResponse.json() : { pending: 0 };
      const pendingReminders = remindersStats.pending || 0;

      // Obtener estadísticas de archivos multimedia
      const mediaStatsResponse = await fetch(`/api/users/${userId}/media/stats`);
      const mediaStats = mediaStatsResponse.ok ? await mediaStatsResponse.json() : { totalFiles: 0 };
      const totalMemories = mediaStats.totalFiles || mediaStats.total || 0;

      // Obtener puntuaciones de juegos más recientes
      const gamesResponse = await fetch(`/api/users/${userId}/scores?limit=5`);
      const games = gamesResponse.ok ? await gamesResponse.json() : [];
      let lastGamePlayed = 'nunca';
      if (games.length > 0) {
        const lastGame = games[0];
        const gameDate = new Date(lastGame.completedAt);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (gameDate.toDateString() === today.toDateString()) {
          lastGamePlayed = 'hoy';
        } else if (gameDate.toDateString() === yesterday.toDateString()) {
          lastGamePlayed = 'ayer';
        } else {
          const daysDiff = Math.floor((today.getTime() - gameDate.getTime()) / (1000 * 60 * 60 * 24));
          if (daysDiff <= 7) {
            lastGamePlayed = `hace ${daysDiff} días`;
          } else {
            lastGamePlayed = 'hace más de una semana';
          }
        }
      }

      // Obtener mensajes de chat más recientes
      const chatResponse = await fetch(`/api/users/${userId}/chat?limit=1`);
      const chatMessages = chatResponse.ok ? await chatResponse.json() : [];
      let lastConversation = 'nunca';
      if (chatMessages.length > 0) {
        const lastMessage = chatMessages[0];
        const messageDate = new Date(lastMessage.timestamp);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (messageDate.toDateString() === today.toDateString()) {
          lastConversation = 'hoy';
        } else if (messageDate.toDateString() === yesterday.toDateString()) {
          lastConversation = 'ayer';
        } else {
          const daysDiff = Math.floor((today.getTime() - messageDate.getTime()) / (1000 * 60 * 60 * 24));
          if (daysDiff <= 7) {
            lastConversation = `hace ${daysDiff} días`;
          } else {
            lastConversation = 'hace más de una semana';
          }
        }
      }

      // Obtener métricas de actividad de los últimos 7 días
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);

      const metricsResponse = await fetch(
        `/api/users/${userId}/metrics?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`
      );
      const metricsData = metricsResponse.ok ? await metricsResponse.json() : {};
      const activeDays = metricsData.activeDays || 0;

      setStats({
        pendingReminders,
        totalMemories,
        lastGamePlayed,
        lastConversation,
        activeDays
      });
    } catch (error) {
      console.error('Error fetching user stats:', error);
    } finally {
      setLoading(false);
    }
  };

  // Refrescar mensajes de apoyo cada vez que el componente se monta o vuelve a estar visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        refetchSupportMessages(); // Usar refetch de useQuery para asegurar consistencia
      }
    };

    // Refrescar inmediatamente al montar el componente
    refetchSupportMessages();

    // Escuchar cambios de visibilidad de la página
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);


  useEffect(() => {
    if (userId) {
      fetchStats();
    }
  }, [userId]);

  const menuItems = [
    {
      id: 'reminders',
      title: 'Recordatorios',
      description: 'Tu calendario personal',
      icon: Calendar,
      stats: loading ? 'Cargando...' : stats.pendingReminders > 0 ? `${stats.pendingReminders} pendientes` : 'No hay recordatorios pendientes',
      iconBg: 'bg-primary/15',
      iconColor: 'text-primary',
      borderColor: 'border-primary/20'
    },
    {
      id: 'games-menu',
      title: 'Juegos',
      description: 'Ejercita tu mente',
      icon: Gamepad2,
      stats: loading ? 'Cargando...' : `Jugaste ${stats.lastGamePlayed}`,
      iconBg: 'bg-secondary/15',
      iconColor: 'text-secondary',
      borderColor: 'border-secondary/20'
    },
    {
      id: 'gallery',
      title: 'Mis Recuerdos',
      description: 'Fotos y videos especiales',
      icon: Camera,
      stats: loading ? 'Cargando...' : stats.totalMemories > 0 ? `${stats.totalMemories} archivos guardados` : 'No hay archivos guardados',
      iconBg: 'bg-accent/15',
      iconColor: 'text-accent',
      borderColor: 'border-accent/20'
    },
    {
      id: 'chat',
      title: 'Asistente Virtual',
      description: 'Tu compañía digital',
      icon: MessageCircle,
      stats: loading ? 'Cargando...' : `Última conversación: ${stats.lastConversation}`,
      iconBg: 'bg-primary/15',
      iconColor: 'text-primary',
      borderColor: 'border-primary/20'
    },
    {
      id: 'metrics',
      title: 'Mi Actividad',
      description: 'Tu progreso personal',
      icon: BarChart3,
      stats: loading ? 'Cargando...' : stats.activeDays > 0 ? `${stats.activeDays} días activo esta semana` : 'Sin actividad esta semana',
      iconBg: 'bg-secondary/15',
      iconColor: 'text-secondary',
      borderColor: 'border-secondary/20'
    },
    {
      id: 'support-messages',
      title: 'Mensajes de Apoyo',
      description: 'Mensajes de tus familiares y cuidadores',
      icon: Users,
      stats: loading ? 'Cargando...' : (() => {
        const unseenMessages = Array.isArray(supportMessages) ? supportMessages.filter((msg: any) => !msg.seen) : [];
        const totalMessages = Array.isArray(supportMessages) ? supportMessages.length : 0;

        if (unseenMessages.length > 0) {
          return `${unseenMessages.length} mensaje${unseenMessages.length > 1 ? 's' : ''} nuevo${unseenMessages.length > 1 ? 's' : ''}`;
        } else if (totalMessages > 0) {
          return 'Todos los mensajes vistos';
        } else {
          return 'No hay mensajes';
        }
      })(),
      iconBg: 'bg-accent/15',
      iconColor: 'text-accent',
      borderColor: 'border-accent/20',
      hasNotification: Array.isArray(supportMessages) ? supportMessages.some((msg: any) => !msg.seen) : false
    },
  ];

  const handleCardClick = (id: string) => {
    setSelectedCard(id);
    if (id === 'support-messages') {
      // Marcar todos los mensajes de apoyo como vistos al hacer clic en la tarjeta
      fetch(`/api/users/${userId}/support-messages/mark-seen`, { method: 'POST' })
        .catch(error => console.error('Error marking support messages as seen:', error));
    }
    onNavigate(id);
  };


  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Avatar className="h-20 w-20">
              <AvatarImage src={userPhoto} alt={userName || 'Usuario'} />
              <AvatarFallback className="text-4xl font-bold bg-primary text-primary-foreground">
                {userName && typeof userName === 'string' && userName.trim() ?
                  userName.split(' ').map(n => n && n[0] ? n[0] : '').join('').toUpperCase() || 'U' : 'U'}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-4xl font-bold text-foreground">
                ¡Hola, {userName && typeof userName === 'string' && userName.trim() ? userName.split(' ')[0] : 'Usuario'}!
              </h1>
              <p className="text-xl text-muted-foreground mt-2">
                ¿Qué te gustaría hacer hoy?
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-12 w-12"
              data-testid="button-notifications"
            >
              <Bell className="h-6 w-6" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onSettings}
              className="h-12 w-12"
              data-testid="button-user-settings"
            >
              <Settings className="h-6 w-6" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onLogout}
              className="h-12 w-12"
              data-testid="button-logout"
            >
              <LogOut className="h-6 w-6" />
            </Button>
          </div>
        </div>

        {/* Menu Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {menuItems.map((feature) => {
            return (
              <Card
                key={feature.id}
                className={`group relative overflow-hidden transition-all duration-300 ease-out cursor-pointer hover:shadow-lg hover:scale-105 ${feature.borderColor} ${
                  selectedCard === feature.id ? 'ring-2 ring-primary scale-105 shadow-lg' : ''
                }`}
                onClick={() => handleCardClick(feature.id)}
              >
                <CardContent className="p-8 text-center relative">
                  {/* Indicador de notificación para mensajes nuevos */}
                  {feature.hasNotification && (
                    <div className="absolute top-4 right-4 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  )}

                  <div className={`p-4 ${feature.iconBg} rounded-xl inline-block mb-6 transition-colors relative`}>
                    <feature.icon className={`h-12 w-12 ${feature.iconColor}`} />
                    {feature.hasNotification && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">
                        !
                      </div>
                    )}
                  </div>
                  <h3 className="text-2xl font-bold mb-3 text-foreground">{feature.title}</h3>
                  <p className="text-lg text-muted-foreground mb-4 leading-relaxed">{feature.description}</p>
                  <div className={`text-base font-medium ${feature.hasNotification ? 'text-red-600 font-bold' : 'text-primary'}`}>
                    {feature.stats}
                  </div>

                  {/* Indicador de progreso para las tareas completadas */}
                  {feature.id === 'reminders' && stats?.reminderCompletion !== undefined && (
                    <div className="mt-4">
                      <Progress value={stats.reminderCompletion} className="h-3 mb-2" />
                      <p className="text-sm text-muted-foreground">
                        {stats.reminderCompletion}% completado hoy
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="text-center pt-8">
          <p className="text-lg text-muted-foreground">
            Toca cualquier tarjeta para comenzar
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
}