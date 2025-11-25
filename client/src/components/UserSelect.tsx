import { useState, useEffect } from "react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users, Search, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Footer } from "./Footer";

interface User {
  id: string;
  name: string;
  photo?: string;
  isActive?: boolean;
  status?: string; // Added status to match the changes snippet
}

interface UserSelectProps {
  onSelectUser: (user: User) => void;
  onBackToMain: () => void;
  adminToken?: string;
  municipalityId?: string | null;
}

export default function UserSelect({ onSelectUser, onBackToMain, adminToken, municipalityId }: UserSelectProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateUserModal, setShowCreateUserModal] = useState(false); // Assuming this state is needed for CreateUserModal

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      // Usar municipalityId del prop o del localStorage
      const currentMunicipalityId = municipalityId || localStorage.getItem('selectedMunicipality') || localStorage.getItem('municipalityId');
      
      console.log('🔍 UserSelect fetchUsers - municipalityId:', currentMunicipalityId);
      
      if (!currentMunicipalityId) {
        setError('No se ha seleccionado un municipio');
        setUsers([]);
        setLoading(false);
        return;
      }

      const url = `/api/users?municipalityId=${currentMunicipalityId}`;
      
      console.log('📡 Fetching users from UserSelect:', url);

      const response = await fetch(url, {
        headers: adminToken ? { 'Authorization': `Bearer ${adminToken}` } : {}
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: No se pudieron cargar los usuarios`);
      }

      const userData = await response.json();

      // Filtrar solo usuarios activos
      const activeUsers = userData.filter((user: any) => user.isActive !== false);

      setUsers(activeUsers);
    } catch (error: any) {
      console.error('Error fetching users:', error);
      setError(error.message || 'Error al cargar usuarios');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [adminToken]);

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleUserCreated = () => {
    // Logic to refresh users after creation if needed
    fetchUsers();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
          <h2 className="text-2xl font-semibold">Cargando usuarios...</h2>
          <p className="text-muted-foreground">
            Obteniendo la lista de usuarios desde la base de datos
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="text-center space-y-6 max-w-md">
          <div className="w-16 h-16 mx-auto bg-destructive/10 rounded-full flex items-center justify-center">
            <Users className="h-8 w-8 text-destructive" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">
              Error al cargar usuarios
            </h2>
            <p className="text-muted-foreground mb-4">
              {error}
            </p>
          </div>
          <div className="flex gap-3 justify-center">
            <Button onClick={fetchUsers} variant="outline">
              Reintentar
            </Button>
            <Button onClick={onBackToMain}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver al inicio
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6 flex flex-col">
      <div className="max-w-6xl mx-auto flex-1">
        {/* Header con barra de búsqueda integrada */}
        <div className="space-y-6">
          {/* Título y botón volver */}
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={onBackToMain}
              className="h-12 w-12"
              data-testid="button-back-to-main"
            >
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <div>
              <h1 className="text-4xl font-bold text-foreground">Seleccionar Usuario</h1>
              <p className="text-lg text-muted-foreground mt-2">
                Elige el usuario para acceder a su perfil personal
              </p>
            </div>
          </div>

          {/* Barra de búsqueda destacada */}
          <div className="bg-muted/30 p-6 rounded-lg border-2 border-dashed border-primary/20">
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-6 w-6 text-muted-foreground" />
                <Input
                  placeholder="🔍 Buscar usuario por nombre..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 h-14 text-xl font-medium border-2 focus:border-primary"
                  data-testid="input-search-users"
                />
              </div>
              <Button
                onClick={fetchUsers}
                variant="outline"
                size="lg"
                className="h-14 px-6 text-lg"
                data-testid="button-refresh-users"
              >
                Actualizar
              </Button>
            </div>
            {searchTerm && (
              <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                <span>Buscando: "</span>
                <span className="font-semibold text-foreground">{searchTerm}</span>
                <span>"</span>
                <Button
                  onClick={() => setSearchTerm('')}
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 ml-2"
                >
                  Limpiar
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Users Info */}
        <div className="flex items-center gap-2 text-muted-foreground">
          <Users className="h-5 w-5" />
          <span className="text-lg">
            {filteredUsers.length} usuario{filteredUsers.length !== 1 ? 's' : ''} disponible{filteredUsers.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Users Grid */}
        {filteredUsers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredUsers.map((user) => (
              <Card
                key={user.id}
                className="hover:shadow-lg transition-all cursor-pointer transform hover:scale-105"
                onClick={() => onSelectUser(user)}
                data-testid={`card-user-${user.id}`}
              >
                <CardContent className="p-6 text-center space-y-4">
                  <div className="flex flex-col items-center gap-4">
                    <Avatar className="h-28 w-28 ring-2 ring-primary/20">
                      <AvatarImage
                        src={user.photo || undefined}
                        alt={user.name}
                        className="object-cover aspect-square"
                      />
                      <AvatarFallback className="text-2xl font-semibold bg-primary text-primary-foreground aspect-square">
                        {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="w-full">
                      <CardTitle className="text-xl font-semibold mb-2 leading-tight break-words">
                        {user.name}
                      </CardTitle>
                    </div>
                  </div>
                  <Button
                    className="w-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectUser(user);
                    }}
                  >
                    Seleccionar
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-24 h-24 mx-auto bg-muted/50 rounded-full flex items-center justify-center mb-6">
              <Users className="h-12 w-12 text-muted-foreground" />
            </div>
            <h3 className="text-2xl font-semibold text-foreground mb-2">
              {searchTerm ? 'No se encontraron usuarios' : 'No hay usuarios registrados'}
            </h3>
            <p className="text-muted-foreground text-lg max-w-md mx-auto">
              {searchTerm
                ? 'Intenta con un término de búsqueda diferente'
                : 'No hay usuarios disponibles en este momento. Contacta al administrador para crear usuarios.'
              }
            </p>
            {searchTerm && (
              <Button
                onClick={() => setSearchTerm('')}
                variant="outline"
                className="mt-4"
              >
                Limpiar búsqueda
              </Button>
            )}
          </div>
        )}
      </div>

      {/* CreateUserModal would be here if it were in this component */}
      {/* <CreateUserModal
        isOpen={showCreateUserModal}
        onClose={() => setShowCreateUserModal(false)}
        onUserCreated={handleUserCreated}
      /> */}
      <Footer />
    </div>
  );
}