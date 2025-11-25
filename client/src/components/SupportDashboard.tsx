import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageCircle, BarChart, LogOut, Send, Camera, Calendar, Gamepad2, Users, Activity, TrendingUp, Bell, Images } from "lucide-react";
import SupportRemindersView from "./SupportRemindersView";
import GalleryView from "./GalleryView";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, ResponsiveContainer, LineChart, Line, Tooltip } from "recharts";
import { Footer } from "@/components/Footer";

interface SupportDashboardProps {
  supportData: any;
  onLogout: () => void;
}

interface SupportMetricsViewProps {
  userId: string;
}

function SupportMetricsView({ userId }: SupportMetricsViewProps) {
  const [timeRange, setTimeRange] = useState<'7days' | '30days'>('7days');
  const [metrics, setMetrics] = useState<any>(null);
  const [reminderStats, setReminderStats] = useState<any>(null);
  const [mediaStats, setMediaStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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

    if (userId) {
      fetchMetrics();
    }
  }, [userId, timeRange]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-xl text-muted-foreground">Cargando métricas...</div>
      </div>
    );
  }

  const currentData = metrics?.dailyActivity || [];
  const stats = {
    totalMinutes: metrics?.totalMinutes || 0,
    activeDays: metrics?.activeDays || 0,
    remindersViewed: metrics?.remindersViewed || 0,
    gamesPlayed: metrics?.gamesPlayed || 0,
    chatMessages: metrics?.chatMessages || 0
  };

  return (
    <div className="space-y-8">
      {/* Time Range Selector */}
      <div className="flex gap-4">
        <Button
          variant={timeRange === '7days' ? 'default' : 'outline'}
          onClick={() => setTimeRange('7days')}
          className="h-12 px-8 text-lg"
        >
          Últimos 7 días
        </Button>
        <Button
          variant={timeRange === '30days' ? 'default' : 'outline'}
          onClick={() => setTimeRange('30days')}
          className="h-12 px-8 text-lg"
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
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              {timeRange === '7days' ? (
                <RechartsBarChart data={currentData}>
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
                </RechartsBarChart>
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
            Ha estado muy activo {timeRange === '7days' ? 'esta semana' : 'este mes'}. 
            Continúa con esta rutina diaria tan saludable.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function SupportDashboard({ supportData, onLogout }: SupportDashboardProps) {
  const [activeView, setActiveView] = useState<'main' | 'message' | 'metrics' | 'reminders' | 'memories'>('main');
  const [message, setMessage] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);

  const handleSendMessage = async () => {
    if (!message.trim() && !file) {
      alert("Por favor escriba un mensaje o seleccione un archivo");
      return;
    }

    setSending(true);

    try {
      let mediaUrl = null;

      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('userId', supportData.userId);

        const uploadResponse = await fetch('/api/upload', {
          method: 'POST',
          body: formData
        });

        if (uploadResponse.ok) {
          const uploadData = await uploadResponse.json();
          mediaUrl = uploadData.url;
        }
      }

      const response = await fetch(`/api/support/${supportData.id}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          toUserId: supportData.userId,
          content: message || 'Archivo adjunto',
          type: file ? (file.type.startsWith('image/') ? 'image' : 'video') : 'text',
          mediaUrl
        }),
      });

      if (!response.ok) {
        throw new Error("Error al enviar mensaje");
      }

      setMessage('');
      setFile(null);
      alert("Mensaje enviado exitosamente");
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Error al enviar mensaje");
    } finally {
      setSending(false);
    }
  };

  if (activeView === 'message') {
    return (
      <div className="min-h-screen bg-background p-4">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Enviar Mensaje a {supportData.user?.name}</CardTitle>
              <Button variant="outline" onClick={() => setActiveView('main')}>
                Volver
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Mensaje</label>
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Escribe tu mensaje aquí..."
                className="min-h-32"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Archivo (opcional)</label>
              <Input
                type="file"
                accept="image/*,video/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>

            <Button
              onClick={handleSendMessage}
              disabled={sending}
              className="w-full"
            >
              <Send className="h-4 w-4 mr-2" />
              {sending ? "Enviando..." : "Enviar Mensaje"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (activeView === 'metrics') {
    return (
      <div className="min-h-screen bg-background p-4">
        <Card className="max-w-6xl mx-auto">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Métricas de {supportData.user?.name}</CardTitle>
              <Button variant="outline" onClick={() => setActiveView('main')}>
                Volver
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {supportData.user?.familyConsent ? (
              <SupportMetricsView userId={supportData.userId} />
            ) : (
              <div className="text-center py-8">
                <p className="text-lg text-muted-foreground">
                  El usuario no ha autorizado compartir sus datos con familiares.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (activeView === 'reminders') {
    return (
      <div className="min-h-screen bg-background p-4">
        <Card className="max-w-6xl mx-auto">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recordatorios de {supportData.user?.name}</CardTitle>
              <Button variant="outline" onClick={() => setActiveView('main')}>
                Volver
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {supportData.user?.familyConsent ? (
              <SupportRemindersView 
                userId={supportData.userId} 
                onBack={() => setActiveView('main')}
              />
            ) : (
              <div className="text-center py-8">
                <p className="text-lg text-muted-foreground">
                  El usuario no ha autorizado compartir sus recordatorios con familiares.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (activeView === 'memories') {
    return (
      <div className="min-h-screen bg-background p-4">
        <Card className="max-w-6xl mx-auto">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recuerdos de {supportData.user?.name}</CardTitle>
              <Button variant="outline" onClick={() => setActiveView('main')}>
                Volver
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {supportData.user?.familyConsent ? (
              <GalleryView 
                userId={supportData.userId} 
                onBack={() => setActiveView('main')}
              />
            ) : (
              <div className="text-center py-8">
                <p className="text-lg text-muted-foreground">
                  El usuario no ha autorizado compartir sus recuerdos con familiares.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold">Panel de Apoyo</h1>
            <Button variant="outline" onClick={onLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Cerrar Sesión
            </Button>
          </div>

          <Card className="border-2 border-accent/20">
            <CardHeader>
              <CardTitle>Familiar: {supportData.user?.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="hover-elevate transition-all cursor-pointer border-2 border-primary/20" onClick={() => setActiveView('message')}>
                  <CardContent className="p-6 text-center">
                    <div className="p-3 bg-primary/15 rounded-lg inline-block mb-4">
                      <MessageCircle className="h-12 w-12 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Enviar Mensaje</h3>
                    <p className="text-muted-foreground">Envía mensajes, fotos y videos a tu familiar</p>
                  </CardContent>
                </Card>

                <Card 
                  className={`hover-elevate transition-all cursor-pointer border-2 ${
                    supportData.user?.familyConsent ? 'border-secondary/20' : 'border-muted/20 opacity-60'
                  }`} 
                  onClick={() => supportData.user?.familyConsent && setActiveView('metrics')}
                >
                  <CardContent className="p-6 text-center">
                    <div className="p-3 bg-secondary/15 rounded-lg inline-block mb-4">
                      <BarChart className="h-12 w-12 text-secondary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Ver Métricas</h3>
                    <p className="text-muted-foreground">
                      {supportData.user?.familyConsent 
                        ? "Revisa la actividad de tu familiar" 
                        : "Requiere autorización"}
                    </p>
                  </CardContent>
                </Card>

                <Card 
                  className={`hover-elevate transition-all cursor-pointer border-2 ${
                    supportData.user?.familyConsent ? 'border-accent/20' : 'border-muted/20 opacity-60'
                  }`} 
                  onClick={() => supportData.user?.familyConsent && setActiveView('reminders')}
                >
                  <CardContent className="p-6 text-center">
                    <div className="p-3 bg-accent/15 rounded-lg inline-block mb-4">
                      <Bell className="h-12 w-12 text-accent" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Recordatorios</h3>
                    <p className="text-muted-foreground">
                      {supportData.user?.familyConsent 
                        ? "Gestiona los recordatorios de tu familiar" 
                        : "Requiere autorización"}
                    </p>
                  </CardContent>
                </Card>

                <Card 
                  className={`hover-elevate transition-all cursor-pointer border-2 ${
                    supportData.user?.familyConsent ? 'border-primary/30' : 'border-muted/20 opacity-60'
                  }`} 
                  onClick={() => supportData.user?.familyConsent && setActiveView('memories')}
                >
                  <CardContent className="p-6 text-center">
                    <div className="p-3 bg-primary/15 rounded-lg inline-block mb-4">
                      <Images className="h-12 w-12 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Recuerdos</h3>
                    <p className="text-muted-foreground">
                      {supportData.user?.familyConsent 
                        ? "Ve las fotos y videos de tu familiar" 
                        : "Requiere autorización"}
                    </p>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <Footer />
    </div>
  );
}