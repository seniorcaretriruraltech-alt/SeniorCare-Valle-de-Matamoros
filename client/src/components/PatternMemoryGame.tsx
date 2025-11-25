
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw } from "lucide-react";

interface PatternMemoryGameProps {
  onBack: () => void;
  userId: string;
}

export default function PatternMemoryGame({ onBack, userId }: PatternMemoryGameProps) {
  const [pattern, setPattern] = useState<string[]>([]);
  const [userInput, setUserInput] = useState<string[]>([]);
  const [gamePhase, setGamePhase] = useState<'showing' | 'input' | 'result'>('showing');
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [showingIndex, setShowingIndex] = useState(0);
  const [startTime, setStartTime] = useState<number>(0);

  const colors = [
    { name: 'red', class: 'bg-red-500', label: 'Rojo' },
    { name: 'blue', class: 'bg-blue-500', label: 'Azul' },
    { name: 'green', class: 'bg-green-500', label: 'Verde' },
    { name: 'yellow', class: 'bg-yellow-500', label: 'Amarillo' },
    { name: 'purple', class: 'bg-purple-500', label: 'Morado' },
    { name: 'orange', class: 'bg-orange-500', label: 'Naranja' }
  ];

  const generatePattern = (length: number) => {
    const newPattern = [];
    for (let i = 0; i < length; i++) {
      newPattern.push(colors[Math.floor(Math.random() * colors.length)].name);
    }
    return newPattern;
  };

  const startNewGame = () => {
    const newPattern = generatePattern(2 + level);
    setPattern(newPattern);
    setUserInput([]);
    setGamePhase('showing');
    setShowingIndex(0);
    setStartTime(Date.now());
  };

  const handleColorClick = (colorName: string) => {
    if (gamePhase !== 'input') return;

    const newInput = [...userInput, colorName];
    setUserInput(newInput);

    if (newInput[newInput.length - 1] !== pattern[newInput.length - 1]) {
      // Wrong color
      setGamePhase('result');
      saveGameScore(score, Math.floor((Date.now() - startTime) / 1000));
      return;
    }

    if (newInput.length === pattern.length) {
      // Completed pattern correctly
      const newScore = score + level * 15;
      setScore(newScore);
      setLevel(level + 1);
      setTimeout(() => {
        startNewGame();
      }, 1500);
    }
  };

  const saveGameScore = async (finalScore: number, timeSeconds: number) => {
    try {
      const response = await fetch(`/api/users/${userId}/scores`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          gameType: 'pattern-memory',
          score: finalScore,
          timeSeconds: timeSeconds,
          difficulty: level > 5 ? 'hard' : level > 2 ? 'normal' : 'easy'
        })
      });
      
      if (response.ok) {
        console.log('Puntuación guardada exitosamente');
      }
    } catch (error) {
      console.error('Error al guardar puntuación:', error);
    }
  };

  useEffect(() => {
    startNewGame();
  }, []);

  useEffect(() => {
    if (gamePhase === 'showing') {
      // Mostrar toda la secuencia inmediatamente
      setShowingIndex(pattern.length);
      
      // Después de 4 segundos, cambiar a fase de input
      const timer = setTimeout(() => {
        setGamePhase('input');
      }, 4000);
      
      return () => clearTimeout(timer);
    }
  }, [gamePhase, pattern.length]);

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
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div className="flex-1">
            <h1 className="text-4xl font-bold text-foreground">Patrones de Colores</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Memoriza y repite la secuencia de colores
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
              <div className="text-2xl font-bold text-blue-600">{pattern.length}</div>
              <div className="text-sm text-muted-foreground">Colores</div>
            </CardContent>
          </Card>
        </div>

        {/* Game Area */}
        <div className="text-center space-y-6">
          {gamePhase === 'showing' && (
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold">Memoriza esta secuencia:</h2>
              <div className="flex justify-center gap-4 flex-wrap">
                {pattern.map((colorName, index) => {
                  const color = colors.find(c => c.name === colorName);
                  return (
                    <div
                      key={index}
                      className={`w-20 h-20 rounded-lg flex items-center justify-center text-sm font-bold transition-all border-4 ${color?.class} border-gray-800 animate-pulse scale-110`}
                    >
                      <span className="text-white drop-shadow-lg">{color?.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {gamePhase === 'input' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold">Repite la secuencia:</h2>
              <div className="flex justify-center gap-2 flex-wrap mb-6">
                {userInput.map((colorName, index) => {
                  const color = colors.find(c => c.name === colorName);
                  return (
                    <div
                      key={index}
                      className={`w-16 h-16 rounded-lg ${color?.class} border-2 border-gray-800 flex items-center justify-center`}
                    >
                      <span className="text-white text-xs font-bold">{color?.label}</span>
                    </div>
                  );
                })}
                {userInput.length < pattern.length && (
                  <div className="w-16 h-16 rounded-lg border-2 border-dashed border-primary flex items-center justify-center">
                    <span className="text-primary">?</span>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto">
                {colors.map((color) => (
                  <Button
                    key={color.name}
                    onClick={() => handleColorClick(color.name)}
                    className={`h-20 ${color.class} hover:scale-105 text-white font-bold border-2 border-gray-800`}
                    variant="outline"
                  >
                    {color.label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {gamePhase === 'result' && (
            <div className="space-y-6">
              {userInput.length === pattern.length ? (
                <div className="text-center">
                  <h2 className="text-3xl font-bold text-green-600 mb-4">¡Perfecto!</h2>
                  <p className="text-xl">Has completado el nivel {level - 1}</p>
                </div>
              ) : (
                <div className="text-center space-y-4">
                  <h2 className="text-3xl font-bold text-red-600">¡Inténtalo de nuevo!</h2>
                  <p className="text-xl">La secuencia correcta era:</p>
                  <div className="flex justify-center gap-2">
                    {pattern.map((colorName, index) => {
                      const color = colors.find(c => c.name === colorName);
                      return (
                        <div
                          key={index}
                          className={`w-16 h-16 rounded-lg ${color?.class} border-2 border-gray-800 flex items-center justify-center`}
                        >
                          <span className="text-white text-xs font-bold">{color?.label}</span>
                        </div>
                      );
                    })}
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
