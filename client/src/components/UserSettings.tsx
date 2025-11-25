import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, User, Shield, Accessibility, Camera } from "lucide-react";

interface UserSettingsProps {
  onBack: () => void;
  userName: string;
  userId: string;
  adminToken: string | null;
}

export default function UserSettings({ onBack, userName, userId, adminToken }: UserSettingsProps) {
  const [settings, setSettings] = useState({
    familyConsent: false,
    municipalConsent: false,
    voiceEnabled: true,
    darkMode: false
  });
  const [userPhoto, setUserPhoto] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Aplicar tema oscuro cuando cambie la configuración
  useEffect(() => {
    document.documentElement.classList.toggle("dark", settings.darkMode);
    if (settings.darkMode) {
      localStorage.setItem("theme", "dark");
    } else {
      localStorage.setItem("theme", "light");
    }
  }, [settings.darkMode]);

  // Cargar configuración actual del usuario
  useEffect(() => {
    const fetchUserSettings = async () => {
      try {
        const response = await fetch(`/api/users/${userId}`);
        if (response.ok) {
          const userData = await response.json();
          setSettings({
            familyConsent: userData.familyConsent || false,
            municipalConsent: userData.municipalConsent || false,
            voiceEnabled: userData.voiceEnabled !== false,
            darkMode: userData.darkMode || false
          });
          setUserPhoto(userData.photo);
        }
      } catch (error) {
        console.error('Error loading user settings:', error);
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      fetchUserSettings();
    }
  }, [userId]);

  const handleSettingChange = (key: keyof typeof settings) => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleSaveSettings = async () => {
    try {
      setSaving(true);
      
      // Crear un endpoint específico para que el usuario actualice sus propios ajustes
      const response = await fetch(`/api/users/${userId}/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          familyConsent: settings.familyConsent,
          municipalConsent: settings.municipalConsent,
          voiceEnabled: settings.voiceEnabled,
          darkMode: settings.darkMode
        })
      });

      if (response.ok) {
        alert('Configuración guardada correctamente');
      } else {
        throw new Error('Error al guardar configuración');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Error al guardar la configuración');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Por favor selecciona un archivo de imagen válido');
      return;
    }

    setUploadingPhoto(true);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const photoData = e.target?.result as string;
      
      try {
        const response = await fetch(`/api/users/${userId}/settings`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ photo: photoData })
        });

        if (!response.ok) {
          throw new Error('Error al actualizar la foto');
        }

        setUserPhoto(photoData);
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
            <h1 className="text-4xl font-bold text-foreground">Ajustes</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Personaliza tu experiencia
            </p>
          </div>
        </div>

        {/* Profile Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-6 w-6" />
              Mi Perfil
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <Avatar className="h-32 w-32 ring-4 ring-primary/20">
                  <AvatarImage 
                    src={userPhoto || undefined} 
                    alt={userName}
                    className="object-cover"
                  />
                  <AvatarFallback className="text-3xl font-semibold bg-primary text-primary-foreground">
                    {userName.split(' ').map(n => n[0]).join('').toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  disabled={uploadingPhoto}
                  className="hidden"
                  id="photo-upload-settings"
                />
                <label htmlFor="photo-upload-settings">
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    className="absolute -bottom-2 -right-2 h-12 w-12 rounded-full"
                    disabled={uploadingPhoto}
                    asChild
                  >
                    <span>
                      <Camera className="h-6 w-6" />
                    </span>
                  </Button>
                </label>
              </div>
              {uploadingPhoto && (
                <p className="text-sm text-muted-foreground">Subiendo foto...</p>
              )}
            </div>
            <div className="text-center">
              <Label className="text-lg font-medium">Nombre</Label>
              <p className="text-xl text-muted-foreground mt-1">{userName}</p>
            </div>
          </CardContent>
        </Card>

        {/* Privacy & Consent */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-6 w-6" />
              Privacidad y Consentimientos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label htmlFor="family-consent" className="text-lg font-medium">
                  Compartir con familiares
                </Label>
                <p className="text-muted-foreground">
                  Permite que familiares autorizados vean tu actividad
                </p>
              </div>
              <Switch
                id="family-consent"
                checked={settings.familyConsent}
                onCheckedChange={() => handleSettingChange('familyConsent')}
                data-testid="switch-family-consent"
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label htmlFor="municipal-consent" className="text-lg font-medium">
                  Compartir con personal municipal
                </Label>
                <p className="text-muted-foreground">
                  Permite que el personal municipal vea tu participación
                </p>
              </div>
              <Switch
                id="municipal-consent"
                checked={settings.municipalConsent}
                onCheckedChange={() => handleSettingChange('municipalConsent')}
                data-testid="switch-municipal-consent"
              />
            </div>
          </CardContent>
        </Card>

        

        {/* Accessibility */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Accessibility className="h-6 w-6" />
              Accesibilidad
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label htmlFor="voice-enabled" className="text-lg font-medium">
                  Asistente de voz
                </Label>
                <p className="text-muted-foreground">
                  Habilita las funciones de voz en el asistente virtual
                </p>
              </div>
              <Switch
                id="voice-enabled"
                checked={settings.voiceEnabled}
                onCheckedChange={() => handleSettingChange('voiceEnabled')}
                data-testid="switch-voice-enabled"
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label htmlFor="dark-mode" className="text-lg font-medium">
                  Modo nocturno
                </Label>
                <p className="text-muted-foreground">
                  Cambiar a un tema oscuro más cómodo para los ojos
                </p>
              </div>
              <Switch
                id="dark-mode"
                checked={settings.darkMode}
                onCheckedChange={() => handleSettingChange('darkMode')}
                data-testid="switch-dark-mode"
              />
            </div>
          </CardContent>
        </Card>

        

        {/* Save Settings */}
        <Card>
          <CardContent className="p-6">
            <Button
              onClick={handleSaveSettings}
              disabled={saving || loading}
              className="w-full h-14 text-xl font-semibold"
              data-testid="button-save-settings"
            >
              {saving ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="bg-muted/50">
          <CardContent className="p-6">
            <p className="text-lg text-muted-foreground text-center">
              Recuerda guardar los cambios para que se apliquen correctamente.
              Para cualquier consulta, contacta con el administrador.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}