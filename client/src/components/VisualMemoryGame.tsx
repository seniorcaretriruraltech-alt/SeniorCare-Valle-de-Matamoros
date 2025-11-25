
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw } from "lucide-react";

interface VisualMemoryGameProps {
  onBack: () => void;
  userId: string;
}

interface GridPosition {
  row: number;
  col: number;
}

export default function VisualMemoryGame({ onBack, userId }: VisualMemoryGameProps) {
  const [gridSize] = useState(4); // 4x4 grid
  const [targetPositions, setTargetPositions] = useState<GridPosition[]>([]);
  const [userSelections, setUserSelections] = useState<GridPosition[]>([]);
  const [gamePhase, setGamePhase] = useState<'showing' | 'input' | 'result'>('showing');
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [showTimer, setShowTimer] = useState(3);
  const [startTime, setStartTime] = useState<number>(0);

  const generateTargets = (count: number) => {
    const positions: GridPosition[] = [];
    while (positions.length < count) {
      const row = Math.floor(Math.random() * gridSize);
      const col = Math.floor(Math.random() * gridSize);
      if (!positions.some(p => p.row === row && p.col === col)) {
        positions.push({ row, col });
      }
    }
    return positions;
  };

  const startNewGame = () => {
    const targetCount = Math.min(2 + level, 8); // Máximo 8 objetivos
    const targets = generateTargets(targetCount);
    setTargetPositions(targets);
    setUserSelections([]);
    setGamePhase('showing');
    setShowTimer(3 + level); // Más tiempo para niveles más altos
    setStartTime(Date.now());
  };

  const handleCellClick = (row: number, col: number) => {
    if (gamePhase !== 'input') return;

    const newSelection = { row, col };
    const isAlreadySelected = userSelections.some(p => p.row === row && p.col === col);
    
    if (isAlreadySelected) return;

    const newSelections = [...userSelections, newSelection];
    setUserSelections(newSelections);

    if (newSelections.length === targetPositions.length) {
      // Check if all selections are correct
      const correct = newSelections.every(selection =>
        targetPositions.some(target => target.row === selection.row && target.col === selection.col)
      );

      if (correct) {
        const newScore = score + level * 20;
        setScore(newScore);
        setLevel(level + 1);
        setTimeout(() => {
          startNewGame();
        }, 1500);
      } else {
        setGamePhase('result');
        saveGameScore(score, Math.floor((Date.now() - startTime) / 1000));
      }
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
          gameType: 'visual-memory',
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
    if (gamePhase === 'showing' && showTimer > 0) {
      const timer = setTimeout(() => {
        setShowTimer(showTimer - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (gamePhase === 'showing' && showTimer === 0) {
      setGamePhase('input');
    }
  }, [gamePhase, showTimer]);

  const isTargetPosition = (row: number, col: number) => {
    return targetPositions.some(p => p.row === row && p.col === col);
  };

  const isSelectedPosition = (row: number, col: number) => {
    return userSelections.some(p => p.row === row && p.col === col);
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
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div className="flex-1">
            <h1 className="text-4xl font-bold text-foreground">Memoria Visual</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Recuerda las posiciones de los objetos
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
              <div className="text-2xl font-bold text-blue-600">{targetPositions.length}</div>
              <div className="text-sm text-muted-foreground">Objetivos</div>
            </CardContent>
          </Card>
        </div>

        {/* Game Area */}
        <div className="text-center space-y-6">
          {gamePhase === 'showing' && (
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold">
                Memoriza las posiciones: {showTimer}
              </h2>
              <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
                {Array.from({ length: gridSize * gridSize }, (_, index) => {
                  const row = Math.floor(index / gridSize);
                  const col = index % gridSize;
                  return (
                    <div
                      key={index}
                      className={`aspect-square rounded-lg border-2 flex items-center justify-center text-2xl ${
                        isTargetPosition(row, col)
                          ? 'bg-primary text-primary-foreground animate-pulse'
                          : 'bg-muted border-muted-foreground/20'
                      }`}
                    >
                      {isTargetPosition(row, col) && '⭐'}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {gamePhase === 'input' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold">
                Selecciona las posiciones que recuerdas ({userSelections.length}/{targetPositions.length})
              </h2>
              <div className="grid grid-cols-4 gap-2 max-w-md mx-auto">
                {Array.from({ length: gridSize * gridSize }, (_, index) => {
                  const row = Math.floor(index / gridSize);
                  const col = index % gridSize;
                  return (
                    <Button
                      key={index}
                      onClick={() => handleCellClick(row, col)}
                      className={`aspect-square rounded-lg border-2 text-2xl ${
                        isSelectedPosition(row, col)
                          ? 'bg-green-500 text-white'
                          : 'bg-muted hover:bg-muted-foreground/20'
                      }`}
                      variant="outline"
                    >
                      {isSelectedPosition(row, col) && '⭐'}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}

          {gamePhase === 'result' && (
            <div className="space-y-6">
              <div className="text-center space-y-4">
                <h2 className="text-3xl font-bold text-red-600">¡Fin del juego!</h2>
                <p className="text-xl">Puntuación final: {score}</p>
                <p className="text-lg">Llegaste al nivel {level}</p>
                <Button onClick={startNewGame} className="mt-6">
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Jugar de nuevo
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
