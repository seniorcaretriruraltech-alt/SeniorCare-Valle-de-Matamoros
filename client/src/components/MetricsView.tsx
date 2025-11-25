import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, Activity, Calendar, Gamepad2, MessageCircle, TrendingUp, User, Users, Building, Shield } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, LineChart, Line, Tooltip } from "recharts";

interface MetricsViewProps {
  onBack: () => void;
  userId: string;
}

export default function MetricsView({ onBack, userId }: MetricsViewProps) {
  const [timeRange, setTimeRange] = useState<'7days' | '30days'>('7days');
  const [metrics, setMetrics] = useState<any>(null);
  const [reminderStats, setReminderStats] = useState<any>(null);
  const [mediaStats, setMediaStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showAccessDialog, setShowAccessDialog] = useState(true);
  const [accessGranted, setAccessGranted] = useState(false);
  const [userConsents, setUserConsents] = useState<any>(null);

  // Obtener consentimientos del usuario al cargar
  useEffect(() => {
    const fetchUserConsents = async () => {
      try {
        const response = await fetch(`/api/users/${userId}`);
        if (response.ok) {
          const user = await response.json();
          setUserConsents(user);
        }
      } catch (error) {
        console.error('Error fetching user consents:', error);
      }
    };

    if (userId) {
      fetchUserConsents();
    }
  }, [userId]);

  const handleAccessRequest = (userType: 'user' | 'family' | 'municipal') => {
    let canAccess = false;

    switch (userType) {
      case 'user':
        canAccess = true; // El usuario siempre puede ver sus propias métricas
        break;
      case 'family':
        canAccess = userConsents?.familyConsent === true;
        break;
      case 'municipal':
        canAccess = userConsents?.municipalConsent === true;
        break;
    }

    if (canAccess) {
      setAccessGranted(true);
      setShowAccessDialog(false);
    } else {
      alert('No tienes permisos para ver estas métricas. El usuario no ha dado su consentimiento.');
    }
  };

  useEffect(() => {
    if (!accessGranted) return;

    const fetchMetrics = async () => {
      try {
        setLoading(true);
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(endDate.getDate() - (timeRange === '7days' ? 7 : 30));

        const [metricsResponse, reminderStatsResponse, mediaStatsResponse] = await Promise.all([
          fetch(`/api/users/${userId}/metrics?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`),
          fetch(`/api/users/${userId}/reminders/stats`),
          fetch(`/api/users/${userId}/media/stats`)
        ]);

        if (metricsResponse.ok) {
          const data = await metricsResponse.json();
          setMetrics(data);
        }

        if (reminderStatsResponse.ok) {
          const reminderData = await reminderStatsResponse.json();
          setReminderStats({
            completed: reminderData.completed || 0,
            pending: reminderData.pending || 0
          });
        } else {
          console.error('Error fetching reminder stats:', reminderStatsResponse.status);
          setReminderStats({ completed: 0, pending: 0 });
        }

        if (mediaStatsResponse.ok) {
          const mediaData = await mediaStatsResponse.json();
          setMediaStats({
            totalFiles: mediaData.totalFiles || mediaData.total || 0,
            favorites: mediaData.favorites || 0
          });
        } else {
          console.error('Error fetching media stats:', mediaStatsResponse.status);
          setMediaStats({ totalFiles: 0, favorites: 0 });
        }
      } catch (error) {
        console.error('Error fetching metrics:', error);
        // Set default values on error
        setReminderStats({ completed: 0, pending: 0 });
        setMediaStats({ totalFiles: 0, favorites: 0 });
      } finally {
        setLoading(false);
      }
    };

    if (userId && accessGranted) {
      fetchMetrics();
    }
  }, [userId, timeRange, accessGranted]);

  


  const currentData = metrics?.dailyActivity || [];
  const stats = {
    totalMinutes: metrics?.totalMinutes || 0,
    activeDays: metrics?.activeDays || 0,
    remindersViewed: metrics?.remindersViewed || 0,
    gamesPlayed: metrics?.gamesPlayed || 0,
    chatMessages: metrics?.chatMessages || 0
  };

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Modal de verificación de acceso */}
      <Dialog open={showAccessDialog} onOpenChange={() => {}}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              Verificación de Acceso
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-muted-foreground">
              Para acceder a las métricas de actividad, indica quién eres:
            </p>
            
            <div className="space-y-3">
              <Button
                onClick={() => handleAccessRequest('user')}
                className="w-full justify-start gap-3 h-14 text-lg"
                variant="outline"
              >
                <User className="h-6 w-6" />
                Soy el usuario
              </Button>
              
              <Button
                onClick={() => handleAccessRequest('family')}
                className="w-full justify-start gap-3 h-14 text-lg"
                variant="outline"
              >
                <Users className="h-6 w-6" />
                Soy familiar autorizado
              </Button>
              
              <Button
                onClick={() => handleAccessRequest('municipal')}
                className="w-full justify-start gap-3 h-14 text-lg"
                variant="outline"
              >
                <Building className="h-6 w-6" />
                Soy personal municipal
              </Button>
            </div>
            
            <div className="text-center pt-4">
              <Button
                variant="ghost"
                onClick={onBack}
                className="text-muted-foreground"
              >
                Volver al menú
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <div className="max-w-6xl mx-auto space-y-8">
        {/* Mostrar contenido solo si el acceso está autorizado */}
        {accessGranted && (
          <>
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
                <h1 className="text-4xl font-bold text-foreground">Mi Actividad</h1>
                <p className="text-xl text-muted-foreground mt-2">
                  Tu progreso personal
                </p>
              </div>
            </div>

        {/* Time Range Selector */}
        <div className="flex gap-4">
          <Button
            variant={timeRange === '7days' ? 'default' : 'outline'}
            onClick={() => setTimeRange('7days')}
            className="h-12 px-8 text-lg"
            data-testid="button-7days"
          >
            Últimos 7 días
          </Button>
          <Button
            variant={timeRange === '30days' ? 'default' : 'outline'}
            onClick={() => setTimeRange('30days')}
            className="h-12 px-8 text-lg"
            data-testid="button-30days"
          >
            Últimos 30 días
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Activity className="h-5 w-5 text-blue-600" />
                Tiempo Activo
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600 mb-1">
                {Math.floor(stats.totalMinutes / 60)}h {stats.totalMinutes % 60}m
              </div>
              <p className="text-muted-foreground">
                {timeRange === '7days' ? 'Esta semana' : 'Este mes'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Calendar className="h-5 w-5 text-green-600" />
                Días Activos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600 mb-1">
                {stats.activeDays}
              </div>
              <p className="text-muted-foreground">
                {timeRange === '7days' ? 'de 7 días' : 'de 30 días'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Gamepad2 className="h-5 w-5 text-purple-600" />
                Juegos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-600 mb-1">
                {stats.gamesPlayed}
              </div>
              <p className="text-muted-foreground">
                Partidas jugadas
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <MessageCircle className="h-5 w-5 text-orange-600" />
                Conversación
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-600 mb-1">
                {stats.chatMessages}
              </div>
              <p className="text-muted-foreground">
                Mensajes enviados
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Activity Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-6 w-6 text-primary" />
              Actividad Diaria (minutos)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-80 flex items-center justify-center">
                <div className="text-xl text-muted-foreground">Cargando métricas...</div>
              </div>
            ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                {timeRange === '7days' ? (
                  <BarChart data={currentData}>
                    <XAxis 
                      dataKey="day" 
                      tick={{ fontSize: 14 }}
                      tickLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                    />
                    <YAxis 
                      tick={{ fontSize: 14 }}
                      tickLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                        fontSize: '14px'
                      }}
                    />
                    <Bar 
                      dataKey="minutes" 
                      fill="hsl(var(--primary))"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                ) : (
                  <LineChart data={currentData}>
                    <XAxis 
                      dataKey="day" 
                      tick={{ fontSize: 12 }}
                      interval="preserveStartEnd"
                    />
                    <YAxis 
                      tick={{ fontSize: 14 }}
                      tickLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                        fontSize: '14px'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="minutes" 
                      stroke="hsl(var(--primary))"
                      strokeWidth={3}
                      dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
                    />
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
            )}
          </CardContent>
        </Card>

        {/* Detailed Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Recordatorios</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Completados</span>
                <span className="text-2xl font-bold text-green-600">{reminderStats?.completed || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Pendientes</span>
                <span className="text-2xl font-bold text-orange-600">{reminderStats?.pending || 0}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Mis Recuerdos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Total archivos</span>
                <span className="text-2xl font-bold text-blue-600">{mediaStats?.totalFiles || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Favoritos</span>
                <span className="text-2xl font-bold text-purple-600">{mediaStats?.favorites || 0}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Encouraging Message */}
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-8 text-center">
                <h3 className="text-2xl font-semibold text-primary mb-3">
                  ¡Excelente progreso!
                </h3>
                <p className="text-lg text-muted-foreground">
                  Has estado muy activo {timeRange === '7days' ? 'esta semana' : 'este mes'}. 
                  Sigue así y mantén tu rutina diaria.
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}