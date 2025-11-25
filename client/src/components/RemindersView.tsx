import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, Check, Calendar as CalendarIcon } from "lucide-react";
import CreateReminderModal from "./CreateReminderModal";

interface Reminder {
  id: string;
  time: string;
  date: string;
  title: string;
  description: string;
  category: 'Salud' | 'Actividad' | 'Personal' | 'Medicación';
  completed: boolean;
  recurrency?: 'none' | 'daily' | 'weekly' | 'monthly';
}

interface RemindersViewProps {
  onBack: () => void;
}

interface RemindersViewProps {
  onBack: () => void;
  userId: string;
}

export default function RemindersView({ onBack, userId }: RemindersViewProps) {
  const [selectedDay, setSelectedDay] = useState<'today' | 'upcoming'>('today');
  const [todayReminders, setTodayReminders] = useState<Reminder[]>([]);
  const [upcomingReminders, setUpcomingReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReminders = async () => {
    try {
      setLoading(true);
      const [todayResponse, upcomingResponse] = await Promise.all([
        fetch(`/api/users/${userId}/reminders`),
        fetch(`/api/users/${userId}/reminders/upcoming`)
      ]);

      if (todayResponse.ok) {
        const todayData = await todayResponse.json();
        // Filter for today's reminders
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];
        const filtered = todayData.filter((reminder: any) => {
          const reminderDate = new Date(reminder.dateTime).toISOString().split('T')[0];
          return reminderDate === todayStr;
        }).map((reminder: any) => ({
          id: reminder.id,
          time: new Date(reminder.dateTime).toLocaleTimeString('es-ES', { 
            hour: '2-digit', 
            minute: '2-digit' 
          }),
          date: new Date(reminder.dateTime).toLocaleDateString('es-ES', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          }),
          title: reminder.title,
          description: reminder.description || '',
          category: reminder.category || 'Personal',
          completed: reminder.isCompleted,
          recurrency: reminder.recurrency || 'none'
        }));
        setTodayReminders(filtered);
      }

      if (upcomingResponse.ok) {
        const upcomingData = await upcomingResponse.json();
        
        // Los recordatorios ya vienen expandidos y filtrados del servidor
        const formatted = upcomingData.map((reminder: any) => ({
          id: reminder.id,
          time: new Date(reminder.dateTime).toLocaleTimeString('es-ES', { 
            hour: '2-digit', 
            minute: '2-digit' 
          }),
          date: new Date(reminder.dateTime).toLocaleDateString('es-ES', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          }),
          title: reminder.title,
          description: reminder.description || '',
          category: reminder.category || 'Personal',
          completed: reminder.isCompleted,
          recurrency: reminder.recurrency || 'none'
        }));

        setUpcomingReminders(formatted);
      }
    } catch (error) {
      console.error('Error fetching reminders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchReminders();
    }
  }, [userId]);

  // Refresh reminders when component mounts or when coming back from other views
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && userId) {
        fetchReminders();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [userId]);

  const reminders = selectedDay === 'today' ? todayReminders : upcomingReminders;
  const completedToday = todayReminders.filter(r => r.completed).length;

  const toggleCompleted = async (id: string) => {
    try {
      const response = await fetch(`/api/users/${userId}/reminders/${id}/complete`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        // Update local state
        if (selectedDay === 'today') {
          setTodayReminders(prev => prev.map(r => 
            r.id === id ? { ...r, completed: !r.completed } : r
          ));
        } else {
          setUpcomingReminders(prev => prev.map(r => 
            r.id === id ? { ...r, completed: !r.completed } : r
          ));
        }
      }
    } catch (error) {
      console.error('Error toggling reminder:', error);
    }
  };

  const getCategoryColor = (category: Reminder['category']) => {
    const colors = {
      'Salud': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      'Actividad': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      'Personal': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      'Medicación': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
    };
    return colors[category];
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-8">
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
            <h1 className="text-4xl font-bold text-foreground">Recordatorios</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Tu agenda personal
            </p>
          </div>
          <CreateReminderModal userId={userId} onReminderCreated={fetchReminders} />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-primary">{todayReminders.length}</div>
              <p className="text-muted-foreground">Para hoy</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-green-600">{completedToday}</div>
              <p className="text-muted-foreground">Completados</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-orange-600">{upcomingReminders.length}</div>
              <p className="text-muted-foreground">Próximos</p>
            </CardContent>
          </Card>
        </div>

        {/* Day Selector */}
        <div className="flex gap-4">
          <Button
            variant={selectedDay === 'today' ? 'default' : 'outline'}
            onClick={() => setSelectedDay('today')}
            className="h-12 px-8 text-lg"
            data-testid="button-today"
          >
            <CalendarIcon className="mr-2 h-5 w-5" />
            Hoy
          </Button>
          <Button
            variant={selectedDay === 'upcoming' ? 'default' : 'outline'}
            onClick={() => setSelectedDay('upcoming')}
            className="h-12 px-8 text-lg"
            data-testid="button-upcoming"
          >
            <Clock className="mr-2 h-5 w-5" />
            Próximos
          </Button>
        </div>

        {/* Reminders List */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold text-foreground">
            {selectedDay === 'today' ? 'Hoy' : 'Próximos días'}
          </h2>
          
          {loading ? (
            <Card>
              <CardContent className="p-12 text-center">
                <div className="text-xl text-muted-foreground">Cargando recordatorios...</div>
              </CardContent>
            </Card>
          ) : reminders.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <CalendarIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  No hay recordatorios
                </h3>
                <p className="text-muted-foreground">
                  {selectedDay === 'today' ? 'No tienes nada programado para hoy' : 'No hay eventos próximos'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {reminders.map((reminder) => (
                <Card
                  key={reminder.id}
                  className={`hover-elevate transition-all ${
                    reminder.completed ? 'opacity-75' : ''
                  }`}
                  data-testid={`card-reminder-${reminder.id}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center gap-6">
                      <div className="text-center min-w-[140px]">
                        <div className="text-3xl font-bold text-primary">{reminder.time}</div>
                        <div className="text-lg font-medium text-foreground mt-2">
                          {selectedDay === 'today' ? 'Hoy' : reminder.date}
                        </div>
                      </div>
                      
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3 flex-wrap">
                          <h3 className={`text-xl font-semibold ${
                            reminder.completed ? 'line-through text-muted-foreground' : 'text-foreground'
                          }`}>
                            {reminder.title}
                          </h3>
                          <Badge className={getCategoryColor(reminder.category)}>
                            {reminder.category}
                          </Badge>
                          {reminder.recurrency && reminder.recurrency !== 'none' && (
                            <Badge variant="outline" className="text-xs">
                              {reminder.recurrency === 'daily' ? '📅 Diario' :
                               reminder.recurrency === 'weekly' ? '📅 Semanal' :
                               reminder.recurrency === 'monthly' ? '📅 Mensual' : ''}
                            </Badge>
                          )}
                        </div>
                        <p className="text-lg text-muted-foreground">
                          {reminder.description}
                        </p>
                      </div>
                      
                      <Button
                        variant={reminder.completed ? "secondary" : "default"}
                        size="icon"
                        onClick={() => toggleCompleted(reminder.id)}
                        className="h-12 w-12"
                        data-testid={`button-complete-${reminder.id}`}
                      >
                        <Check className="h-6 w-6" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}