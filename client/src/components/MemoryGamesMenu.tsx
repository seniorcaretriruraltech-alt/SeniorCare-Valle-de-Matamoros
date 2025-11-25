
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Grid3X3, Hash, Lightbulb, Eye } from "lucide-react";

interface MemoryGamesMenuProps {
  onBack: () => void;
  onSelectGame: (gameType: string) => void;
}

export default function MemoryGamesMenu({ onBack, onSelectGame }: MemoryGamesMenuProps) {
  const memoryGames = [
    {
      id: 'card-pairs',
      title: 'Parejas de Tarjetas',
      description: 'Encuentra todas las parejas de cartas iguales',
      icon: Grid3X3,
      color: 'blue',
      difficulty: 'Fácil',
      available: true
    },
    {
      id: 'number-sequence',
      title: 'Secuencia de Números',
      description: 'Memoriza y repite la secuencia de números',
      icon: Hash,
      color: 'green',
      difficulty: 'Intermedio',
      available: true
    },
    {
      id: 'pattern-memory',
      title: 'Patrones de Colores',
      description: 'Recuerda el patrón de colores mostrado',
      icon: Lightbulb,
      color: 'yellow',
      difficulty: 'Intermedio',
      available: true
    },
    {
      id: 'visual-memory',
      title: 'Memoria Visual',
      description: 'Observa y recuerda las posiciones de los objetos',
      icon: Eye,
      color: 'purple',
      difficulty: 'Avanzado',
      available: true
    }
  ];

  const getColorClasses = (color: string) => {
    const colors = {
      blue: 'bg-primary/15 text-primary',
      green: 'bg-secondary/15 text-secondary',
      yellow: 'bg-accent/15 text-accent',
      purple: 'bg-muted/15 text-muted-foreground'
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  const getDifficultyColor = (difficulty: string) => {
    const colors = {
      'Fácil': 'text-secondary bg-secondary/15',
      'Intermedio': 'text-accent bg-accent/15',
      'Avanzado': 'text-destructive bg-destructive/15'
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
            <h1 className="text-4xl font-bold text-foreground">Juegos de Memoria</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Ejercita tu memoria con estos divertidos juegos
            </p>
          </div>
        </div>

        {/* Memory Games Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {memoryGames.map((game) => {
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
                  {game.available && (
                    <Button className="w-full" data-testid={`play-${game.id}`}>
                      Jugar Ahora
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Coming Soon Notice */}
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-8 text-center">
            <h3 className="text-2xl font-semibold text-primary mb-3">
              ¡Más juegos en camino!
            </h3>
            <p className="text-lg text-muted-foreground">
              Estamos trabajando en más juegos de memoria para que puedas seguir 
              ejercitando tu mente de formas divertidas y variadas.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
