
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Grid3X3, Puzzle, Calculator } from "lucide-react";

interface OtherGamesMenuProps {
  onBack: () => void;
  onSelectGame: (gameType: string) => void;
}

export default function OtherGamesMenu({ onBack, onSelectGame }: OtherGamesMenuProps) {
  const otherGames = [
    {
      id: 'sudoku',
      title: 'Sudoku',
      description: 'Rompecabezas numérico con diferentes niveles de dificultad',
      icon: Grid3X3,
      color: 'green',
      difficulty: 'Variable',
      available: true
    },
    {
      id: 'puzzle',
      title: 'Rompecabezas Deslizante',
      description: 'Ordena los números deslizando las piezas',
      icon: Puzzle,
      color: 'blue',
      difficulty: 'Variable',
      available: true
    },
    {
      id: 'math-game',
      title: 'Juegos de Matemáticas',
      description: 'Ejercita tu mente con operaciones matemáticas',
      icon: Calculator,
      color: 'purple',
      difficulty: 'Variable',
      available: true
    }
  ];

  const getColorClasses = (color: string) => {
    const colors = {
      green: 'bg-secondary/15 text-secondary',
      blue: 'bg-primary/15 text-primary',
      purple: 'bg-accent/15 text-accent'
    };
    return colors[color as keyof typeof colors] || colors.green;
  };

  const getDifficultyColor = (difficulty: string) => {
    const colors = {
      'Fácil': 'text-secondary bg-secondary/15',
      'Intermedio': 'text-accent bg-accent/15',
      'Avanzado': 'text-destructive bg-destructive/15',
      'Variable': 'text-primary bg-primary/15'
    };
    return colors[difficulty as keyof typeof colors] || colors['Fácil'];
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-8">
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
            <h1 className="text-4xl font-bold text-foreground">Otros Juegos</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Diferentes tipos de juegos para entretenerte
            </p>
          </div>
        </div>

        {/* Other Games Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {otherGames.map((game) => {
            const IconComponent = game.icon;
            return (
              <Card 
                key={game.id}
                className={`cursor-pointer transition-all ${
                  game.available 
                    ? 'hover-elevate hover:border-primary/50' 
                    : 'opacity-60 cursor-not-allowed'
                }`}
                onClick={() => game.available && onSelectGame(game.id)}
              >
                <CardHeader className="text-center pb-4">
                  <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-4 ${getColorClasses(game.color)}`}>
                    <IconComponent className="h-8 w-8" />
                  </div>
                  <CardTitle className="text-xl">{game.title}</CardTitle>
                  <div className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getDifficultyColor(game.difficulty)}`}>
                    {game.difficulty}
                  </div>
                </CardHeader>
                <CardContent className="text-center">
                  <p className="text-muted-foreground mb-4">
                    {game.description}
                  </p>
                  {!game.available && (
                    <div className="text-sm text-muted-foreground italic">
                      Próximamente disponible
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Info Card */}
        <div className="text-center p-6 bg-muted/50 rounded-lg max-w-2xl mx-auto">
          <p className="text-lg text-muted-foreground">
            Más juegos se añadirán próximamente para ofrecerte una mayor variedad de entretenimiento
          </p>
        </div>
      </div>
    </div>
  );
}
