import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { User, Camera, Shield, Users, Building } from "lucide-react";

interface CreateUserModalProps {
  open: boolean;
  onClose: () => void;
  onCreateUser: (userData: {
    name: string;
    email: string;
    phone: string;
    photo: string;
    familyConsent: boolean;
    municipalConsent: boolean;
    pin: string; // Added pin to the interface
    adminId: string | null; // Added adminId to the interface
  }) => void;
}

export default function CreateUserModal({ open, onClose, onCreateUser }: CreateUserModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    photo: "",
    birthDate: "", // Kept birthDate as it might be used elsewhere or intended for future use
    pin: "" // Added pin field
  });

  const [consents, setConsents] = useState({
    termsAccepted: false,
    familyConsent: false,
    municipalConsent: false
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert("El nombre es obligatorio");
      return;
    }

    if (!consents.termsAccepted) {
      alert("Debes aceptar la Política de Privacidad y Términos de Servicio para continuar");
      return;
    }

    // PIN validation specific to the form submission
    if (!formData.pin.trim()) {
      alert("El PIN de acceso es obligatorio.");
      return;
    }
    if (formData.pin.length !== 4 || !/^\d{4}$/.test(formData.pin)) {
      alert("El PIN de acceso debe tener exactamente 4 dígitos numéricos.");
      return;
    }

    setIsSubmitting(true);

    try {
      const adminId = localStorage.getItem('adminId'); // Retrieve adminId from localStorage
      if (!adminId) {
        alert('Error: No se pudo obtener el ID del administrador.');
        return;
      }
      
      await onCreateUser({
        ...formData,
        familyConsent: consents.familyConsent,
        municipalConsent: consents.municipalConsent,
        adminId: adminId // Pass adminId to onCreateUser
      });

      // Reset form
      setFormData({ name: "", email: "", phone: "", photo: "", birthDate: "", pin: "" });
      setConsents({ termsAccepted: false, familyConsent: false, municipalConsent: false });
      onClose();
    } catch (error) {
      console.error("Error creating user:", error);
      alert("Error al crear el usuario. Inténtalo de nuevo.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleConsentChange = (field: keyof typeof consents, value: boolean) => {
    setConsents(prev => ({ ...prev, [field]: value }));
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const isFormValid = formData.name.trim() && consents.termsAccepted; // PIN validation is handled in handleSubmit

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl h-[90vh] flex flex-col p-0 overflow-hidden">
        <div className="p-6 pb-4 border-b shrink-0">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">
              Crear Nuevo Usuario
            </DialogTitle>
            <DialogDescription className="text-center text-muted-foreground">
              Complete los datos del nuevo usuario y configure los permisos de privacidad
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full px-6">
            <form onSubmit={handleSubmit} className="space-y-6 py-4">
            {/* Avatar Preview */}
            <div className="flex justify-center">
              <div className="relative">
                <Avatar className="h-20 w-20">
                  {formData.photo ? (
                    <img
                      src={formData.photo}
                      alt="Foto de perfil"
                      className="h-full w-full object-cover rounded-full"
                    />
                  ) : (
                    <AvatarFallback className="text-2xl font-bold bg-primary text-primary-foreground">
                      {formData.name ? getInitials(formData.name) : <User className="h-8 w-8" />}
                    </AvatarFallback>
                  )}
                </Avatar>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full"
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = 'image/*';
                    input.onchange = (e) => {
                      const file = (e.target as HTMLInputElement).files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          const imageUrl = event.target?.result as string;
                          setFormData(prev => ({ ...prev, photo: imageUrl }));
                        };
                        reader.readAsDataURL(file);
                      }
                    };
                    input.click();
                  }}
                >
                  <Camera className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Información Personal</h3>

              <div>
                <Label htmlFor="name" className="text-lg font-medium">
                  Nombre Completo *
                </Label>
                <Input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="Ej: María García"
                  required
                  className="h-12 text-lg mt-2"
                  data-testid="input-user-name"
                />
              </div>

              <div>
                <Label htmlFor="email" className="text-lg font-medium">
                  Correo Electrónico (opcional)
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  placeholder="Ej: maria@ejemplo.com"
                  className="h-12 text-lg mt-2"
                  data-testid="input-user-email"
                />
              </div>

              <div>
                <Label htmlFor="phone" className="text-lg font-medium">
                  Teléfono (opcional)
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  placeholder="Ej: +34 123 456 789"
                  className="h-12 text-lg mt-2"
                  data-testid="input-user-phone"
                />
              </div>

              {/* PIN Field */}
              <div className="space-y-2">
                <Label htmlFor="pin" className="text-lg font-medium">
                  PIN de acceso (4 dígitos) *
                </Label>
                <Input
                  id="pin"
                  type="text"
                  maxLength={4}
                  pattern="[0-9]{4}"
                  placeholder="1234"
                  value={formData.pin}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, ''); // Allow only digits
                    setFormData(prev => ({ ...prev, pin: value }));
                  }}
                  className="h-12 text-lg"
                  data-testid="input-user-pin"
                />
                <p className="text-sm text-muted-foreground">
                  Este PIN se usará para acceder a funcionalidades restringidas.
                </p>
              </div>
            </div>

            {/* Privacy and Consent Section */}
            <div className="space-y-6 border-t pt-6">
              <div className="flex items-center gap-2">
                <Shield className="h-6 w-6 text-primary" />
                <h3 className="text-lg font-semibold">Protección de Datos (RGPD)</h3>
              </div>

              <div className="space-y-4 bg-muted/50 p-4 rounded-lg">
                {/* Terms and Privacy Policy - Required */}
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="terms-accepted"
                    checked={consents.termsAccepted}
                    onCheckedChange={(checked) => handleConsentChange('termsAccepted', checked as boolean)}
                    className="mt-1"
                    data-testid="checkbox-terms-accepted"
                  />
                  <div className="space-y-1">
                    <Label htmlFor="terms-accepted" className="text-base font-medium cursor-pointer">
                      He leído y acepto la Política de Privacidad y los Términos de Servicio *
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Consentimiento obligatorio para usar la plataforma.
                    </p>
                  </div>
                </div>

                {/* Family Consent - Optional */}
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="family-consent"
                    checked={consents.familyConsent}
                    onCheckedChange={(checked) => handleConsentChange('familyConsent', checked as boolean)}
                    className="mt-1"
                    data-testid="checkbox-family-consent"
                  />
                  <div className="space-y-1 flex-1">
                    <Label htmlFor="family-consent" className="text-base font-medium cursor-pointer flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Compartir actividad con familiares autorizados
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Opcional. Permite que familiares autorizados vean información de tu actividad (citas, estado de ánimo, participación en actividades).
                    </p>
                  </div>
                </div>

                {/* Municipal Consent - Optional */}
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="municipal-consent"
                    checked={consents.municipalConsent}
                    onCheckedChange={(checked) => handleConsentChange('municipalConsent', checked as boolean)}
                    className="mt-1"
                    data-testid="checkbox-municipal-consent"
                  />
                  <div className="space-y-1 flex-1">
                    <Label htmlFor="municipal-consent" className="text-base font-medium cursor-pointer flex items-center gap-2">
                      <Building className="h-4 w-4" />
                      Compartir datos con personal municipal autorizado
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Opcional. Permite que el personal municipal autorizado vea datos de participación y actividad para ayudarte y organizar eventos.
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-xs text-muted-foreground bg-blue-50 p-3 rounded border-l-4 border-blue-400">
                <p><strong>Tus derechos:</strong> Puedes cambiar estos permisos en cualquier momento desde tu perfil. También puedes solicitar acceso, rectificación o eliminación de tus datos personales.</p>
              </div>
            </div>
            </form>
          </ScrollArea>
        </div>

        <div className="p-6 pt-4 border-t shrink-0">
          <DialogFooter className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-12 px-6 text-lg"
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            onClick={handleSubmit}
            className="h-12 px-6 text-lg"
            disabled={isSubmitting || !isFormValid} // isFormValid only checks for name and terms, PIN is checked in handleSubmit
            data-testid="button-confirm-create-user"
          >
            {isSubmitting ? "Creando..." : "Crear Usuario"}
          </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}