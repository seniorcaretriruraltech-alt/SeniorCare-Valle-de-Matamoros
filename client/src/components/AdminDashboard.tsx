import { useState, useEffect, useImperativeHandle, forwardRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Plus, Search, Settings, Users, RefreshCw, LogOut, ChevronDown, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import ThemeToggle from "./ThemeToggle";
import { CreateUserModal } from "./CreateUserModal";
import { CreateSupportPersonModal } from "./CreateSupportPersonModal";
import { ManageSupportPersonsModal } from "./ManageSupportPersonsModal";
import { Footer } from "./Footer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface User {
  id: string;
  name: string;
  photo?: string;
  lastAccess: string;
  status: 'active' | 'inactive';
}

interface AdminDashboardProps {
  onSelectUser: (userId: string) => void;
  onCreateUser: () => void;
  onLogout: () => void;
  adminToken?: string;
}

const AdminDashboard = forwardRef<{ refreshUsers: () => void }, AdminDashboardProps>(
  ({ onSelectUser, onCreateUser, onLogout, adminToken }, ref) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null); // Added error state
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [selectedUserForPhoto, setSelectedUserForPhoto] = useState<{ id: string; name: string; photo?: string } | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const fetchUsers = async () => {
    if (!adminToken) {
      console.error('No admin token available');
      return;
    }

    try {
      setLoading(true);
      setError(null); // Clear previous errors

      const adminId = localStorage.getItem('adminId');
      const municipalityId = localStorage.getItem('selectedMunicipality') || localStorage.getItem('municipalityId');
      
      console.log('🔍 AdminDashboard fetchUsers - adminId:', adminId, 'municipalityId:', municipalityId);
      
      if (!municipalityId) {
        setError('No se ha seleccionado un municipio');
        setUsers([]);
        setLoading(false);
        return;
      }

      if (!adminId) {
        setError('No se ha encontrado el ID del administrador');
        setUsers([]);
        setLoading(false);
        return;
      }

      // Siempre filtrar por adminId Y municipalityId
      const url = `/api/users?adminId=${adminId}&municipalityId=${municipalityId}`;
      
      console.log('📡 Fetching users from AdminDashboard:', url);

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${adminToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Error al cargar usuarios');
      }

      const userData = await response.json();
      const usersWithStatus = userData.map((user: any) => ({
        ...user,
        status: user.isActive ? 'active' : 'inactive',
        lastAccess: 'Información no disponible' // Placeholder, actual data might need different fetching
      }));

      setUsers(usersWithStatus);
    } catch (error) {
      console.error('Error fetching users:', error);
      setError('Error al cargar usuarios. Por favor, inténtalo de nuevo.'); // Set error message
      setUsers([]); // Clear users on error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminToken) {
      fetchUsers();
    }
  }, [adminToken]);

  useImperativeHandle(ref, () => ({
    refreshUsers: fetchUsers
  }));

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!adminToken) {
      console.error('No admin token available');
      return;
    }

    try {
      setDeletingUserId(userId);
      const response = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${adminToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Error al eliminar usuario');
      }

      // Actualizar la lista de usuarios
      setUsers(prevUsers => prevUsers.filter(user => user.id !== userId));
      console.log(`Usuario ${userName} eliminado exitosamente`);
    } catch (error) {
      console.error('Error deleting user:', error);
      alert('Error al eliminar el usuario. Por favor, inténtalo de nuevo.');
    } finally {
      setDeletingUserId(null);
    }
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedUserForPhoto) return;

    if (!file.type.startsWith('image/')) {
      alert('Por favor selecciona un archivo de imagen válido');
      return;
    }

    setUploadingPhoto(true);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const photoData = e.target?.result as string;
      
      try {
        const response = await fetch(`/api/users/${selectedUserForPhoto.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}`
          },
          body: JSON.stringify({ photo: photoData })
        });

        if (!response.ok) {
          throw new Error('Error al actualizar la foto');
        }

        // Actualizar la lista de usuarios
        setUsers(prevUsers => 
          prevUsers.map(user => 
            user.id === selectedUserForPhoto.id 
              ? { ...user, photo: photoData }
              : user
          )
        );

        setPhotoModalOpen(false);
        setSelectedUserForPhoto(null);
        alert('Foto actualizada correctamente');
      } catch (error) {
        console.error('Error updating photo:', error);
        alert('Error al actualizar la foto. Por favor, inténtalo de nuevo.');
      } finally {
        setUploadingPhoto(false);
      }
    };

    reader.readAsDataURL(file);
  };



  return (
    <div className="min-h-screen bg-background p-6 flex flex-col">
      <div className="max-w-6xl mx-auto space-y-8 w-full flex-grow">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Panel de Administración</h1>
            <p className="text-lg text-muted-foreground mt-2">
              Gestiona usuarios y contenido del sistema
            </p>
          </div>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  size="icon" 
                  variant="ghost"
                  className="h-12 w-12"
                  data-testid="button-admin-settings"
                >
                  <Settings className="h-6 w-6" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem asChild>
                  <div className="flex items-center justify-between w-full px-2 py-2">
                    <span>Modo nocturno</span>
                    <ThemeToggle />
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button 
              onClick={onLogout}
              variant="outline"
              className="h-12 px-4"
              data-testid="button-admin-logout"
            >
              Cerrar Sesión
            </Button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Buscar usuario..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-12 text-lg"
              data-testid="input-search-users"
            />
          </div>

          <div className="flex gap-3">
            <Button
              onClick={fetchUsers}
              variant="outline"
              className="h-12 px-4"
              disabled={loading}
              data-testid="button-refresh-users"
            >
              <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <Button
              onClick={onCreateUser}
              className="h-12 px-6 text-lg font-semibold"
              data-testid="button-create-user"
            >
              <Plus className="mr-2 h-5 w-5" />
              Crear Nuevo Usuario
            </Button>
          </div>
        </div>

        {/* Users Grid */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Users className="h-5 w-5" />
            <span className="text-lg">
              {loading ? 'Cargando...' : (error ? 'Error al cargar usuarios' : `${filteredUsers.length} usuario${filteredUsers.length !== 1 ? 's' : ''} encontrado${filteredUsers.length !== 1 ? 's' : ''}`)}
            </span>
          </div>

          {error && (
            <div className="text-center py-12 text-destructive">
              <p>{error}</p>
              <Button onClick={fetchUsers} variant="outline" className="mt-4">
                Reintentar
              </Button>
            </div>
          )}

          {!error && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredUsers.map((user) => (
                <Card
                  key={user.id}
                  className="hover-elevate transition-all relative border-2 border-primary/20"
                  data-testid={`card-user-${user.id}`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <Avatar className="h-16 w-16 ring-2 ring-primary/20">
                          <AvatarImage 
                            src={user.photo || undefined} 
                            alt={user.name}
                            className="object-cover"
                          />
                          <AvatarFallback className="text-lg font-semibold bg-primary text-primary-foreground">
                            {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <Button
                          size="icon"
                          variant="secondary"
                          className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedUserForPhoto({ id: user.id, name: user.name, photo: user.photo });
                            setPhotoModalOpen(true);
                          }}
                        >
                          <Settings className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-xl font-semibold truncate">
                          {user.name}
                        </CardTitle>
                      </div>
                      <div className="absolute top-2 right-2">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-destructive hover:bg-destructive/10"
                              disabled={deletingUserId === user.id}
                              data-testid={`button-delete-user-${user.id}`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>¿Eliminar usuario?</AlertDialogTitle>
                              <AlertDialogDescription>
                                ¿Estás seguro de que quieres eliminar a <strong>{user.name}</strong>?
                                <br /><br />
                                <strong>Esta acción es permanente y eliminará:</strong>
                                <ul className="list-disc list-inside mt-2 space-y-1">
                                  <li>El perfil del usuario</li>
                                  <li>Todos sus recordatorios</li>
                                  <li>Su historial de juegos</li>
                                  <li>Sus archivos multimedia</li>
                                  <li>Conversaciones del chat</li>
                                  <li>Todas sus métricas de actividad</li>
                                </ul>
                                <br />
                                Esta acción no se puede deshacer.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeleteUser(user.id, user.name)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                disabled={deletingUserId === user.id}
                              >
                                {deletingUserId === user.id ? 'Eliminando...' : 'Eliminar permanentemente'}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="flex-1"
                          onClick={() => {
                            console.log('Admin viewing profile:', user.id);
                            onSelectUser(user.id);
                          }}
                        >
                          Ver Perfil
                        </Button>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1" onClick={(e) => e.stopPropagation()}>
                          <CreateSupportPersonModal 
                            userId={user.id} 
                            onSupportPersonCreated={() => {
                              alert("Persona de apoyo agregada exitosamente");
                              fetchUsers();
                            }} 
                          />
                        </div>
                        <div className="flex-1" onClick={(e) => e.stopPropagation()}>
                          <ManageSupportPersonsModal
                            userId={user.id}
                            userName={user.name}
                            adminToken={adminToken}
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {!error && filteredUsers.length === 0 && (
            <div className="text-center py-12">
              <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">
                No se encontraron usuarios
              </h3>
              <p className="text-muted-foreground">
                {searchTerm ? 'Intenta con un término de búsqueda diferente' : 'Crea tu primer usuario para comenzar'}
              </p>
            </div>
          )}
        </div>
      </div>
      <Footer />

      {/* Modal de cambio de foto */}
      <Dialog open={photoModalOpen} onOpenChange={setPhotoModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cambiar Foto de Perfil</DialogTitle>
            <DialogDescription>
              Actualiza la foto de perfil de {selectedUserForPhoto?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-4">
            <Avatar className="h-32 w-32">
              <AvatarImage 
                src={selectedUserForPhoto?.photo || undefined} 
                alt={selectedUserForPhoto?.name}
                className="object-cover"
              />
              <AvatarFallback className="text-3xl font-semibold bg-primary text-primary-foreground">
                {selectedUserForPhoto?.name.split(' ').map(n => n[0]).join('').toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              disabled={uploadingPhoto}
              className="hidden"
              id="photo-upload-input"
            />
            <label htmlFor="photo-upload-input">
              <Button
                type="button"
                variant="outline"
                disabled={uploadingPhoto}
                asChild
              >
                <span>
                  {uploadingPhoto ? 'Subiendo...' : 'Seleccionar Foto'}
                </span>
              </Button>
            </label>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setPhotoModalOpen(false);
                setSelectedUserForPhoto(null);
              }}
              disabled={uploadingPhoto}
            >
              Cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
});

AdminDashboard.displayName = 'AdminDashboard';

export default AdminDashboard;