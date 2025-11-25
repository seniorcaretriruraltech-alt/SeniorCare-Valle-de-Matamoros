import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Brain, Gamepad2 } from "lucide-react";

interface GamesMenuProps {
  userName: string;
  userId: string;
  onSelectCategory: (category: string) => void;
  onNavigate: (destination: any) => void;
}

export default function GamesMenu({ userName, userId, onSelectCategory, onNavigate }: GamesMenuProps) {
  const handleGameCategorySelection = (category: string) => {
    onSelectCategory(category);
  };

  const handleBack = () => {
    onNavigate('user-menu');
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
            className="h-12 w-12"
            data-testid="button-back"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div className="flex-1">
            <h1 className="text-4xl font-bold text-foreground">Juegos</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Elige una categoría para empezar
            </p>
          </div>
        </div>

        {/* Game Categories */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
          <Card
            className="cursor-pointer hover-elevate transition-all hover:border-primary/50"
            onClick={() => onSelectCategory('memory')}
          >
            <CardHeader className="text-center pb-4">
              <div className="mx-auto w-20 h-20 bg-primary/15 rounded-full flex items-center justify-center mb-4">
                <Brain className="h-10 w-10 text-primary" />
              </div>
              <CardTitle className="text-2xl">Juegos de Memoria</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-lg text-muted-foreground mb-6">
                Ejercita tu mente con juegos diseñados para fortalecer la memoria
              </p>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>• Encuentra las parejas</p>
                <p>• Secuencias de números</p>
                <p>• Recordar patrones</p>
                <p>• Y muchos más...</p>
              </div>
            </CardContent>
          </Card>

          <Card
            className="cursor-pointer hover-elevate transition-all hover:border-primary/50"
            onClick={() => onSelectCategory('other')}
          >
            <CardHeader className="text-center pb-4">
              <div className="mx-auto w-20 h-20 bg-secondary/15 rounded-full flex items-center justify-center mb-4">
                <Gamepad2 className="h-10 w-10 text-secondary" />
              </div>
              <CardTitle className="text-2xl">Otros Juegos</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-lg text-muted-foreground mb-6">
                Diferentes tipos de juegos para entretenerte y ejercitar la mente
              </p>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>• Sudoku</p>
                <p>• Rompecabezas</p>
                <p>• Lógica</p>
                <p>• Y muchos más...</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Info Card */}
        <div className="text-center p-6 bg-muted/50 rounded-lg max-w-2xl mx-auto">
          <p className="text-lg text-muted-foreground">
            Los juegos están diseñados especialmente para personas mayores,
            con interfaces grandes y fáciles de usar
          </p>
        </div>
      </div>
    </div>
  );
}