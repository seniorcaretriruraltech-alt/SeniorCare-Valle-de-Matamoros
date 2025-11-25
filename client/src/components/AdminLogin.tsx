import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Mail, Lock, LogIn, ArrowLeft } from "lucide-react";
import { Footer } from "./Footer";

interface AdminLoginProps {
  onLoginSuccess: (token: string, adminId?: string) => void;
  onBack?: () => void;
  municipalityId?: string | null;
}

export default function AdminLogin({ onLoginSuccess, onBack, municipalityId }: AdminLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const selectedMunicipalityId = municipalityId || localStorage.getItem('municipalityId') || localStorage.getItem('selectedMunicipality');
      
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email, 
          password,
          municipalityId: selectedMunicipalityId 
        }),
      });

      if (response.ok) {
        const data = await response.json();
        // Pasar tanto el token como el id del administrador
        onLoginSuccess(data.token, data.id);
      } else {
        const errorData = await response.json();
        setError(errorData.error || "Error de autenticación");
      }
    } catch (error) {
      console.error('Error en login:', error);
      setError("Error de conexión");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    setError("");

    try {
      // Obtener municipalityId del localStorage si no viene en props
      const selectedMunicipalityId = municipalityId || localStorage.getItem('municipalityId') || localStorage.getItem('selectedMunicipality');
      
      if (!selectedMunicipalityId) {
        setError('No se ha seleccionado un municipio');
        setIsCreating(false);
        return;
      }

      console.log('Creating admin with municipalityId:', selectedMunicipalityId);

      const response = await fetch('/api/admin/create-first', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: createName,
          email: createEmail,
          password: createPassword,
          municipalityId: selectedMunicipalityId
        }),
      });

      if (response.ok) {
        const data = await response.json();
        alert('Administrador creado exitosamente. Ya puedes iniciar sesión.');
        setShowCreateForm(false);
        setCreateName("");
        setCreateEmail("");
        setCreatePassword("");
        // Auto-llenar el formulario de login
        setEmail(createEmail);
      } else {
        const errorData = await response.json();
        setError(errorData.error || "Error al crear administrador");
      }
    } catch (error) {
      console.error('Error creando admin:', error);
      setError("Error de conexión");
    } finally {
      setIsCreating(false);
    }
  };

  if (showCreateForm) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md flex-1 flex flex-col justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-4 text-center">
            <div className="flex justify-start">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowCreateForm(false)}
                data-testid="button-back-to-login"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </div>
            <CardTitle className="text-3xl font-bold text-primary">
              SeniorCare
            </CardTitle>
            <CardDescription className="text-lg">
              Crear Cuenta de Administrador
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateAdmin} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="create-name" className="text-lg font-medium">
                  Nombre Completo
                </Label>
                <Input
                  id="create-name"
                  type="text"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="Nombre del administrador"
                  required
                  className="h-14 text-lg"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="create-email" className="text-lg font-medium flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Correo Electrónico
                </Label>
                <Input
                  id="create-email"
                  type="email"
                  value={createEmail}
                  onChange={(e) => setCreateEmail(e.target.value)}
                  placeholder="admin@ejemplo.com"
                  required
                  className="h-14 text-lg"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="create-password" className="text-lg font-medium flex items-center gap-2">
                  <Lock className="h-5 w-5" />
                  Contraseña
                </Label>
                <Input
                  id="create-password"
                  type="password"
                  value={createPassword}
                  onChange={(e) => setCreatePassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="h-14 text-lg"
                />
                <p className="text-sm text-muted-foreground">
                  Mínimo 6 caracteres
                </p>
              </div>

              {error && (
                <div className="text-destructive text-center font-medium">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-14 text-lg font-semibold"
                disabled={isCreating}
              >
                {isCreating ? "Creando cuenta..." : "Crear Administrador"}
              </Button>
            </form>
          </CardContent>
        </Card>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md flex-1 flex flex-col justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-4 text-center">
            {onBack && (
              <div className="flex justify-start">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </div>
            )}
            <CardTitle className="text-3xl font-bold text-primary">
              SeniorCare
            </CardTitle>
            <CardDescription className="text-lg">
              Acceso para Administradores
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-lg font-medium flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Correo Electrónico
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@ejemplo.com"
                  required
                  className="h-14 text-lg"
                  data-testid="input-email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-lg font-medium flex items-center gap-2">
                  <Lock className="h-5 w-5" />
                  Contraseña
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="h-14 text-lg"
                  data-testid="input-password"
                />
              </div>

              {error && (
                <div className="text-destructive text-center font-medium" data-testid="text-error">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-14 text-lg font-semibold"
                disabled={isLoading}
                data-testid="button-login"
              >
                {isLoading ? (
                  "Iniciando sesión..."
                ) : (
                  <>
                    <LogIn className="mr-2 h-5 w-5" />
                    Iniciar Sesión
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-muted-foreground mb-3">
                ¿No tienes cuenta?
              </p>
              <Button
                variant="outline"
                className="w-full h-12 text-lg"
                onClick={() => setShowCreateForm(true)}
                data-testid="button-create-account"
              >
                Crear Cuenta de Administrador
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
}