
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw } from "lucide-react";

interface NumberSequenceGameProps {
  onBack: () => void;
  userId: string;
}

export default function NumberSequenceGame({ onBack, userId }: NumberSequenceGameProps) {
  const [sequence, setSequence] = useState<number[]>([]);
  const [userInput, setUserInput] = useState<number[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [gamePhase, setGamePhase] = useState<'showing' | 'input' | 'result'>('showing');
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [showingIndex, setShowingIndex] = useState(0);

  const generateSequence = (length: number) => {
    const newSequence = [];
    for (let i = 0; i < length; i++) {
      newSequence.push(Math.floor(Math.random() * 9) + 1);
    }
    return newSequence;
  };

  const saveGameScore = async (finalScore: number, timeSeconds: number) => {
    try {
      const response = await fetch(`/api/users/${userId}/scores`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          gameType: 'number-sequence',
          score: finalScore,
          timeSeconds: timeSeconds,
          difficulty: level > 5 ? 'hard' : level > 2 ? 'normal' : 'easy'
        })
      });
      
      if (response.ok) {
        console.log('Puntuación guardada exitosamente');
      } else {
        console.error('Error guardando puntuación');
      }
    } catch (error) {
      console.error('Error al guardar puntuación:', error);
    }
  };

  const startNewGame = () => {
    const newSequence = generateSequence(2 + level);
    setSequence(newSequence);
    setUserInput([]);
    setCurrentStep(0);
    setGamePhase('showing');
    setShowingIndex(0);
  };

  const handleNumberClick = (number: number) => {
    if (gamePhase !== 'input') return;

    const newInput = [...userInput, number];
    setUserInput(newInput);

    if (newInput[newInput.length - 1] !== sequence[newInput.length - 1]) {
      // Wrong number
      setGamePhase('result');
      return;
    }

    if (newInput.length === sequence.length) {
      // Completed sequence correctly
      const newScore = score + level * 10;
      setScore(newScore);
      setLevel(level + 1);
      
      // Guardar puntuación en la base de datos
      saveGameScore(newScore, sequence.length * 1500 + 5000); // Tiempo estimado basado en la secuencia
      
      setTimeout(() => {
        startNewGame();
      }, 1500);
    }
  };

  useEffect(() => {
    startNewGame();
  }, []);

  useEffect(() => {
    if (gamePhase === 'showing') {
      // Mostrar toda la secuencia inmediatamente
      setShowingIndex(sequence.length);
      
      // Después de 3 segundos, cambiar a fase de input
      const timer = setTimeout(() => {
        setGamePhase('input');
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [gamePhase, sequence.length]);

  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];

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
            <h1 className="text-4xl font-bold text-foreground">Secuencia de Números</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Memoriza y repite la secuencia
            </p>
          </div>
        </div>

        {/* Game Stats */}
        <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary">{score}</div>
              <div className="text-sm text-muted-foreground">Puntuación</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{level}</div>
              <div className="text-sm text-muted-foreground">Nivel</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{sequence.length}</div>
              <div className="text-sm text-muted-foreground">Números</div>
            </CardContent>
          </Card>
        </div>

        {/* Game Area */}
        <div className="text-center space-y-6">
          {gamePhase === 'showing' && (
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold">Memoriza esta secuencia:</h2>
              <div className="flex justify-center gap-4 flex-wrap">
                {sequence.map((num, index) => (
                  <div
                    key={index}
                    className="w-16 h-16 rounded-lg flex items-center justify-center text-2xl font-bold bg-primary text-primary-foreground animate-pulse"
                  >
                    {num}
                  </div>
                ))}
              </div>
            </div>
          )}

          {gamePhase === 'input' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold">Repite la secuencia:</h2>
              <div className="flex justify-center gap-2 flex-wrap mb-6">
                {userInput.map((num, index) => (
                  <div
                    key={index}
                    className="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 flex items-center justify-center text-xl font-bold"
                  >
                    {num}
                  </div>
                ))}
                {userInput.length < sequence.length && (
                  <div className="w-12 h-12 rounded-lg border-2 border-dashed border-primary flex items-center justify-center">
                    <span className="text-primary">?</span>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-4 max-w-xs mx-auto">
                {numbers.map((num) => (
                  <Button
                    key={num}
                    onClick={() => handleNumberClick(num)}
                    className="h-16 text-2xl font-bold"
                    variant="outline"
                  >
                    {num}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {gamePhase === 'result' && (
            <div className="space-y-6">
              {userInput.length === sequence.length ? (
                <div className="text-center">
                  <h2 className="text-3xl font-bold text-green-600 mb-4">¡Perfecto!</h2>
                  <p className="text-xl">Has completado el nivel {level - 1}</p>
                  <p className="text-lg text-muted-foreground">Preparando el siguiente nivel...</p>
                </div>
              ) : (
                <div className="text-center space-y-4">
                  <h2 className="text-3xl font-bold text-red-600">¡Inténtalo de nuevo!</h2>
                  <p className="text-xl">La secuencia correcta era:</p>
                  <div className="flex justify-center gap-2">
                    {sequence.map((num, index) => (
                      <div
                        key={index}
                        className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 flex items-center justify-center text-xl font-bold"
                      >
                        {num}
                      </div>
                    ))}
                  </div>
                  <Button onClick={startNewGame} className="mt-6">
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Intentar de nuevo
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
