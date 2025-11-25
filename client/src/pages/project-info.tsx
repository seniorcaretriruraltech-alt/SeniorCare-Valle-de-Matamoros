
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";
import { Footer } from "@/components/Footer";

export default function ProjectInfo() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="container mx-auto px-4 py-8 flex-1">
        <Button
          variant="outline"
          size="lg"
          onClick={() => setLocation("/")}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-6 w-6" />
          Volver
        </Button>

        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle className="text-3xl font-bold text-center">
              Información del Proyecto
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 text-lg">
            <div>
              <h2 className="text-2xl font-semibold mb-3 text-primary">
                NOMBRE DE LA OPERACIÓN/PROYECTO
              </h2>
              <p className="text-muted-foreground">
                TRIRURALTECH – Plataforma municipal de asistencia virtual y estimulación cognitiva para personas mayores en entornos rurales
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold mb-3 text-primary">
                DESCRIPCIÓN DE LA OPERACIÓN/PROYECTO
              </h2>
              <p className="text-muted-foreground">
                Desarrollo e implantación de una plataforma en la nube, con asistente virtual basado en IA y una interfaz accesible (web y pantallas táctiles municipales), para coordinar a personas mayores, familiares y personal municipal; registrar información básica, proponer ejercicios cognitivos y reducir la brecha digital mediante formación y puntos de acceso en casas de cultura, bibliotecas y centros sociales. Incluye base de datos cifrada, gestión de roles y despliegue en 6 meses (análisis, desarrollo, piloto y despliegue).
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold mb-3 text-primary">
                OBJETIVOS
              </h2>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                <li>Unificar la comunicación y coordinación entre mayores, familias y profesionales municipales/sociosanitarios.</li>
                <li>Fomentar la autonomía y el envejecimiento activo con recordatorios y ejercicios de estimulación cognitiva.</li>
                <li>Reducir la brecha digital con una interfaz adaptada y programas de formación locales.</li>
                <li>Mejorar la eficacia de la atención municipal mediante registros y paneles de seguimiento.</li>
                <li>Garantizar privacidad y seguridad (RGPD, control de acceso y cifrado TLS/HTTPS).</li>
              </ul>
            </div>

            <div>
              <h2 className="text-2xl font-semibold mb-3 text-primary">
                RESULTADOS PREVISTOS
              </h2>
              <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                <li>Plataforma operativa multiespacio municipal (web + pantallas táctiles) con roles para mayor, familiar y profesional.</li>
                <li>Adopción objetivo: alcanzar al menos al 60% de la población mayor en los municipios piloto y mejora de competencias digitales en un 50% de participantes tras los talleres.</li>
                <li>Calendario de talleres de formación (mayores, familiares y personal municipal) y plan de difusión local y digital.</li>
                <li>Despliegue en 4 fases en ~6 meses: análisis/diseño, desarrollo, piloto y despliegue final con ajustes.</li>
              </ul>
            </div>

            <div>
              <h2 className="text-2xl font-semibold mb-3 text-primary">
                PRESUPUESTO
              </h2>
              <p className="text-muted-foreground">
                100.000 euros
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold mb-3 text-primary">
                AYUDA RECIBIDA
              </h2>
              <p className="text-muted-foreground">
                100.000 euros
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-semibold mb-3 text-primary">
                FONDO/PROGRAMA
              </h2>
              <p className="text-muted-foreground">
                AYUDAS DESTINADAS A ECOSISTEMAS EMPRENDEDORES PARA UN TERRITORIO RURAL Y MARINO INTELIGENTE (TRIRURALTECH), MEDIANTE EL DESARROLLO E IMPLEMENTACIÓN DE SOLUCIONES TECNOLÓGICAS INNOVADORAS EN EL ÁMBITO DE LA ECONOMÍA PLATEADA
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
      <Footer showInfoButton={false} />
    </div>
  );
}
