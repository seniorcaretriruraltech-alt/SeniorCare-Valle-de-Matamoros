
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface CreateReminderModalProps {
  userId: string;
  onReminderCreated?: () => void;
}

export default function CreateReminderModal({ userId, onReminderCreated }: CreateReminderModalProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [category, setCategory] = useState("Personal");
  const [recurrency, setRecurrency] = useState("none");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createReminderMutation = useMutation({
    mutationFn: async (reminderData: any) => {
      const response = await fetch(`/api/users/${userId}/reminders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(reminderData)
      });

      if (!response.ok) {
        throw new Error('Error creando recordatorio');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users', userId, 'reminders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/users', userId, 'reminders/upcoming'] });
      setOpen(false);
      resetForm();
      onReminderCreated?.();
      toast({
        title: "Recordatorio creado",
        description: "Tu recordatorio se ha guardado correctamente."
      });
    },
    onError: (error) => {
      console.error('Error creating reminder:', error);
      toast({
        title: "Error",
        description: "No se pudo crear el recordatorio. Inténtalo de nuevo.",
        variant: "destructive"
      });
    }
  });

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setDateTime("");
    setCategory("Personal");
    setRecurrency("none");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !dateTime) {
      toast({
        title: "Campos requeridos",
        description: "Por favor completa el título y la fecha/hora.",
        variant: "destructive"
      });
      return;
    }

    createReminderMutation.mutate({
      title: title.trim(),
      description: description.trim(),
      dateTime: new Date(dateTime).toISOString(),
      category,
      recurrency
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="h-12 px-6" data-testid="button-add-reminder">
          <Plus className="mr-2 h-5 w-5" />
          Añadir
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Nuevo Recordatorio</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto flex-1 pr-2">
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
              onClick={() => setOpen(false)}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={createReminderMutation.isPending}
              className="flex-1"
            >
              {createReminderMutation.isPending ? "Guardando..." : "Guardar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
