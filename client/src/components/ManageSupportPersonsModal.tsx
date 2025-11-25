
import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Trash2, Mail, UserX } from "lucide-react";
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

interface SupportPerson {
  id: string;
  name: string;
  email: string;
  userId: string;
}

interface ManageSupportPersonsModalProps {
  userId: string;
  userName: string;
  adminToken?: string;
}

export function ManageSupportPersonsModal({ userId, userName, adminToken }: ManageSupportPersonsModalProps) {
  const [open, setOpen] = useState(false);
  const [supportPersons, setSupportPersons] = useState<SupportPerson[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchSupportPersons = async () => {
    if (!userId) return;
    
    try {
      setLoading(true);
      const municipalityId = localStorage.getItem('selectedMunicipality');
      const headers: Record<string, string> = {};
      if (adminToken) {
        headers['Authorization'] = `Bearer ${adminToken}`;
      }

      const url = municipalityId 
        ? `/api/users/${userId}/support-persons?municipalityId=${municipalityId}`
        : `/api/users/${userId}/support-persons`;
      
      const response = await fetch(url, { headers });
      
      if (response.ok) {
        const data = await response.json();
        setSupportPersons(data);
      } else {
        console.error('Error fetching support persons');
        setSupportPersons([]);
      }
    } catch (error) {
      console.error('Error fetching support persons:', error);
      setSupportPersons([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSupportPerson = async (supportId: string, supportName: string) => {
    try {
      setDeleting(supportId);
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (adminToken) {
        headers['Authorization'] = `Bearer ${adminToken}`;
      }

      const response = await fetch(`/api/support-persons/${supportId}`, {
        method: 'DELETE',
        headers
      });

      if (response.ok) {
        setSupportPersons(prev => prev.filter(sp => sp.id !== supportId));
        console.log(`Persona de apoyo ${supportName} eliminada exitosamente`);
      } else {
        throw new Error('Error al eliminar persona de apoyo');
      }
    } catch (error) {
      console.error('Error deleting support person:', error);
      alert('Error al eliminar la persona de apoyo. Por favor, inténtalo de nuevo.');
    } finally {
      setDeleting(null);
    }
  };

  useEffect(() => {
    if (open) {
      fetchSupportPersons();
    }
  }, [open, userId]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Users className="h-4 w-4 mr-1" />
          Consultar Apoyos
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Personas de Apoyo de {userName}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Cargando personas de apoyo...</p>
            </div>
          ) : supportPersons.length === 0 ? (
            <div className="text-center py-8">
              <UserX className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Sin personas de apoyo
              </h3>
              <p className="text-muted-foreground">
                {userName} no tiene personas de apoyo registradas.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {supportPersons.length} persona{supportPersons.length !== 1 ? 's' : ''} de apoyo registrada{supportPersons.length !== 1 ? 's' : ''}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchSupportPersons}
                  disabled={loading}
                >
                  Actualizar
                </Button>
              </div>

              {supportPersons.map((supportPerson) => (
                <Card key={supportPerson.id} className="relative">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base font-medium">
                        {supportPerson.name}
                      </CardTitle>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:bg-destructive/10"
                            disabled={deleting === supportPerson.id}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>¿Eliminar persona de apoyo?</AlertDialogTitle>
                            <AlertDialogDescription>
                              ¿Estás seguro de que quieres eliminar a <strong>{supportPerson.name}</strong> como persona de apoyo de {userName}?
                              <br /><br />
                              Esta acción eliminará permanentemente:
                              <ul className="list-disc list-inside mt-2 space-y-1">
                                <li>El acceso de la persona de apoyo</li>
                                <li>Todos los mensajes enviados</li>
                                <li>Su capacidad de ver métricas del usuario</li>
                              </ul>
                              <br />
                              Esta acción no se puede deshacer.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteSupportPerson(supportPerson.id, supportPerson.name)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              disabled={deleting === supportPerson.id}
                            >
                              {deleting === supportPerson.id ? 'Eliminando...' : 'Eliminar permanentemente'}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      {supportPerson.email}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
