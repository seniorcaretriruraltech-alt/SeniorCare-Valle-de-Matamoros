import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Users } from "lucide-react";
import { Footer } from "./Footer";

interface SupportLoginProps {
  onLoginSuccess: (supportData: any) => void;
  onBack: () => void;
}

export function SupportLogin({ onLoginSuccess, onBack }: SupportLoginProps) {
  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.email.trim() || !formData.password.trim()) {
      alert("Por favor complete todos los campos");
      return;
    }

    setLoading(true);

    try {
      const municipalityId = localStorage.getItem('municipalityId') || localStorage.getItem('selectedMunicipality');

      const response = await fetch("/api/support/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          email: formData.email, 
          password: formData.password,
          municipalityId 
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Error al iniciar sesión");
      }

      const supportData = await response.json();
      onLoginSuccess(supportData);
    } catch (error) {
      console.error("Error logging in:", error);
      alert(error instanceof Error ? error.message : "Error al iniciar sesión");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg flex-1 flex flex-col justify-center">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="h-12 w-12"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div className="flex-1">
            <h1 className="text-4xl font-bold text-foreground">Personas de Apoyo</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Acceso para personal de soporte
            </p>
          </div>
        </div>

        {/* Login Card */}
        <Card className="hover-elevate">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto w-20 h-20 bg-primary/15 rounded-full flex items-center justify-center">
              <Users className="h-10 w-10 text-primary" />
            </div>
            <CardTitle className="text-2xl">
              Iniciar Sesión
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-3">
                <Label htmlFor="email" className="text-lg font-medium">
                  Correo Electrónico
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="text-lg h-14"
                  placeholder="ejemplo@correo.com"
                  required
                />
              </div>

              <div className="space-y-3">
                <Label htmlFor="password" className="text-lg font-medium">
                  Contraseña
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="text-lg h-14"
                  placeholder="••••••••"
                  required
                />
              </div>

              <Button
                type="submit"
                className="w-full h-16 text-xl font-semibold bg-primary hover:bg-primary/90"
                disabled={loading}
              >
                {loading ? "Iniciando sesión..." : "Iniciar Sesión"}
              </Button>
            </form>

            <div className="text-center pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                ¿Necesitas ayuda? Contacta al administrador del sistema
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
}