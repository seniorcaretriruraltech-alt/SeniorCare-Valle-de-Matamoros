
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, Check, Calendar as CalendarIcon, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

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

interface SupportRemindersViewProps {
  onBack: () => void;
  userId: string;
}

export default function SupportRemindersView({ onBack, userId }: SupportRemindersViewProps) {
  const [selectedDay, setSelectedDay] = useState<'today' | 'upcoming'>('today');
  const [todayReminders, setTodayReminders] = useState<Reminder[]>([]);
  const [upcomingReminders, setUpcomingReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [category, setCategory] = useState("Personal");
  const [recurrency, setRecurrency] = useState("none");
  const [creating, setCreating] = useState(false);
  const { toast } = useToast();

  const fetchReminders = async () => {
    try {
      setLoading(true);
      const [todayResponse, upcomingResponse] = await Promise.all([
        fetch(`/api/users/${userId}/reminders`),
        fetch(`/api/users/${userId}/reminders/upcoming`)
      ]);

      if (todayResponse.ok) {
        const todayData = await todayResponse.json();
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

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !dateTime) {
      toast({
        title: "Campos requeridos",
        description: "Por favor completa el título y la fecha/hora.",
        variant: "destructive"
      });
      return;
    }

    setCreating(true);
    try {
      const response = await fetch(`/api/users/${userId}/reminders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          dateTime: new Date(dateTime).toISOString(),
          category,
          recurrency
        })
      });

      if (!response.ok) {
        throw new Error('Error creando recordatorio');
      }

      setShowCreateModal(false);
      resetForm();
      fetchReminders();
      toast({
        title: "Recordatorio creado",
        description: "El recordatorio se ha guardado correctamente."
      });
    } catch (error) {
      console.error('Error creating reminder:', error);
      toast({
        title: "Error",
        description: "No se pudo crear el recordatorio. Inténtalo de nuevo.",
        variant: "destructive"
      });
    } finally {
      setCreating(false);
    }
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setDateTime("");
    setCategory("Personal");
    setRecurrency("none");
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="h-10 w-10"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-foreground">Recordatorios</h2>
          <p className="text-muted-foreground">
            Gestiona los recordatorios del usuario
          </p>
        </div>
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogTrigger asChild>
            <Button className="h-10 px-4">
              <Plus className="mr-2 h-4 w-4" />
              Añadir
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] max-h-[80vh] overflow-hidden flex flex-col">
            <DialogHeader>
              <DialogTitle>Nuevo Recordatorio</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateReminder} className="space-y-4 overflow-y-auto flex-1 pr-2">
              <div className="space-y-2">
                <Label htmlFor="title">Título *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej: Tomar medicamento"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Descripción</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalles adicionales (opcional)"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="datetime">Fecha y Hora *</Label>
                <Input
                  id="datetime"
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Categoría</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Salud">Salud</SelectItem>
                    <SelectItem value="Medicación">Medicación</SelectItem>
                    <SelectItem value="Actividad">Actividad</SelectItem>
                    <SelectItem value="Personal">Personal</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="recurrency">Repetir</Label>
                <Select value={recurrency} onValueChange={setRecurrency}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No repetir</SelectItem>
                    <SelectItem value="daily">Diariamente</SelectItem>
                    <SelectItem value="weekly">Semanalmente</SelectItem>
                    <SelectItem value="monthly">Mensualmente</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={creating}
                  className="flex-1"
                >
                  {creating ? "Guardando..." : "Guardar"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-primary">{todayReminders.length}</div>
            <p className="text-muted-foreground">Para hoy</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{completedToday}</div>
            <p className="text-muted-foreground">Completados</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">{upcomingReminders.length}</div>
            <p className="text-muted-foreground">Próximos</p>
          </CardContent>
        </Card>
      </div>

      {/* Day Selector */}
      <div className="flex gap-4">
        <Button
          variant={selectedDay === 'today' ? 'default' : 'outline'}
          onClick={() => setSelectedDay('today')}
          className="h-10 px-6"
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          Hoy
        </Button>
        <Button
          variant={selectedDay === 'upcoming' ? 'default' : 'outline'}
          onClick={() => setSelectedDay('upcoming')}
          className="h-10 px-6"
        >
          <Clock className="mr-2 h-4 w-4" />
          Próximos
        </Button>
      </div>

      {/* Reminders List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-foreground">
          {selectedDay === 'today' ? 'Hoy' : 'Próximos días'}
        </h3>
        
        {loading ? (
          <Card>
            <CardContent className="p-8 text-center">
              <div className="text-muted-foreground">Cargando recordatorios...</div>
            </CardContent>
          </Card>
        ) : reminders.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <CalendarIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h4 className="text-lg font-semibold text-foreground mb-2">
                No hay recordatorios
              </h4>
              <p className="text-muted-foreground">
                {selectedDay === 'today' ? 'No hay nada programado para hoy' : 'No hay eventos próximos'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {reminders.map((reminder) => (
              <Card
                key={reminder.id}
                className={`hover-elevate transition-all ${
                  reminder.completed ? 'opacity-75' : ''
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="text-center min-w-[100px]">
                      <div className="text-xl font-bold text-primary">{reminder.time}</div>
                      <div className="text-sm font-medium text-foreground mt-1">
                        {selectedDay === 'today' ? 'Hoy' : reminder.date}
                      </div>
                    </div>
                    
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className={`text-lg font-semibold ${
                          reminder.completed ? 'line-through text-muted-foreground' : 'text-foreground'
                        }`}>
                          {reminder.title}
                        </h4>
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
                      <p className="text-muted-foreground">
                        {reminder.description}
                      </p>
                    </div>
                    
                    <Button
                      variant={reminder.completed ? "secondary" : "default"}
                      size="icon"
                      onClick={() => toggleCompleted(reminder.id)}
                      className="h-10 w-10"
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
