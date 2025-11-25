
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw, Shuffle } from "lucide-react";

interface PuzzleGameProps {
  onBack: () => void;
  userId: string;
}

interface PuzzlePiece {
  id: number;
  currentPosition: number;
  correctPosition: number;
  isEmpty: boolean;
}

export default function PuzzleGame({ onBack, userId }: PuzzleGameProps) {
  const [pieces, setPieces] = useState<PuzzlePiece[]>([]);
  const [moves, setMoves] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [startTime, setStartTime] = useState<number>(0);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');

  const getDifficultySize = () => {
    switch (difficulty) {
      case 'easy': return 3; // 3x3
      case 'medium': return 4; // 4x4
      case 'hard': return 5; // 5x5
      default: return 3;
    }
  };

  const initializePuzzle = () => {
    const size = getDifficultySize();
    const totalPieces = size * size;
    const newPieces: PuzzlePiece[] = [];

    for (let i = 0; i < totalPieces; i++) {
      newPieces.push({
        id: i,
        currentPosition: i,
        correctPosition: i,
        isEmpty: i === totalPieces - 1
      });
    }

    // Mezclar las piezas
    shufflePuzzle(newPieces);
    setPieces(newPieces);
    setMoves(0);
    setIsComplete(false);
    setStartTime(Date.now());
  };

  const shufflePuzzle = (puzzlePieces: PuzzlePiece[]) => {
    const size = getDifficultySize();
    // Realizar movimientos válidos para asegurar que el puzzle sea resoluble
    for (let i = 0; i < 1000; i++) {
      const emptyIndex = puzzlePieces.findIndex(p => p.isEmpty);
      const validMoves = getValidMoves(emptyIndex, size);
      if (validMoves.length > 0) {
        const randomMove = validMoves[Math.floor(Math.random() * validMoves.length)];
        swapPieces(puzzlePieces, emptyIndex, randomMove);
      }
    }
  };

  const getValidMoves = (emptyIndex: number, size: number) => {
    const validMoves = [];
    const row = Math.floor(emptyIndex / size);
    const col = emptyIndex % size;

    // Arriba
    if (row > 0) validMoves.push(emptyIndex - size);
    // Abajo
    if (row < size - 1) validMoves.push(emptyIndex + size);
    // Izquierda
    if (col > 0) validMoves.push(emptyIndex - 1);
    // Derecha
    if (col < size - 1) validMoves.push(emptyIndex + 1);

    return validMoves;
  };

  const swapPieces = (puzzlePieces: PuzzlePiece[], index1: number, index2: number) => {
    const temp = puzzlePieces[index1].currentPosition;
    puzzlePieces[index1].currentPosition = puzzlePieces[index2].currentPosition;
    puzzlePieces[index2].currentPosition = temp;

    const tempPiece = puzzlePieces[index1];
    puzzlePieces[index1] = puzzlePieces[index2];
    puzzlePieces[index2] = tempPiece;
  };

  const handlePieceClick = (clickedIndex: number) => {
    if (isComplete) return;

    const emptyIndex = pieces.findIndex(p => p.isEmpty);
    const size = getDifficultySize();
    const validMoves = getValidMoves(emptyIndex, size);

    if (validMoves.includes(clickedIndex)) {
      const newPieces = [...pieces];
      swapPieces(newPieces, emptyIndex, clickedIndex);
      setPieces(newPieces);
      setMoves(moves + 1);

      // Verificar si está completo
      const complete = newPieces.every(piece => piece.currentPosition === piece.correctPosition);
      if (complete) {
        setIsComplete(true);
        saveGameScore();
      }
    }
  };

  const saveGameScore = async () => {
    const timeSeconds = Math.floor((Date.now() - startTime) / 1000);
    try {
      const response = await fetch(`/api/users/${userId}/scores`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          gameType: 'puzzle',
          score: Math.max(1000 - moves * 10 - timeSeconds, 100),
          timeSeconds: timeSeconds,
          difficulty: difficulty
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
    initializePuzzle();
  }, [difficulty]);

  const size = getDifficultySize();
  const gridStyle = {
    gridTemplateColumns: `repeat(${size}, 1fr)`,
    gridTemplateRows: `repeat(${size}, 1fr)`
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
            <h1 className="text-4xl font-bold text-foreground">Rompecabezas Deslizante</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Ordena los números del 1 al {size * size - 1}
            </p>
          </div>
        </div>

        {/* Difficulty Selection */}
        <div className="flex justify-center gap-4">
          <Button
            variant={difficulty === 'easy' ? 'default' : 'outline'}
            onClick={() => setDifficulty('easy')}
          >
            Fácil (3x3)
          </Button>
          <Button
            variant={difficulty === 'medium' ? 'default' : 'outline'}
            onClick={() => setDifficulty('medium')}
          >
            Medio (4x4)
          </Button>
          <Button
            variant={difficulty === 'hard' ? 'default' : 'outline'}
            onClick={() => setDifficulty('hard')}
          >
            Difícil (5x5)
          </Button>
        </div>

        {/* Game Stats */}
        <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary">{moves}</div>
              <div className="text-sm text-muted-foreground">Movimientos</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{difficulty}</div>
              <div className="text-sm text-muted-foreground">Dificultad</div>
            </CardContent>
          </Card>
        </div>

        {/* Puzzle Grid */}
        <div className="flex justify-center">
          <div 
            className="grid gap-2 p-4 bg-muted rounded-lg"
            style={gridStyle}
          >
            {pieces.map((piece, index) => (
              <Button
                key={piece.id}
                variant={piece.isEmpty ? "ghost" : "outline"}
                className={`w-16 h-16 text-xl font-bold ${
                  piece.isEmpty 
                    ? 'bg-transparent border-dashed border-2 cursor-default' 
                    : 'cursor-pointer hover:bg-primary hover:text-primary-foreground'
                }`}
                onClick={() => handlePieceClick(index)}
                disabled={piece.isEmpty || isComplete}
              >
                {piece.isEmpty ? '' : piece.correctPosition + 1}
              </Button>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="flex justify-center gap-4">
          <Button onClick={initializePuzzle} variant="outline">
            <Shuffle className="h-4 w-4 mr-2" />
            Mezclar
          </Button>
          {isComplete && (
            <Button onClick={initializePuzzle}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Nuevo Juego
            </Button>
          )}
        </div>

        {/* Completion Message */}
        {isComplete && (
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-bold text-green-600">¡Felicitaciones!</h2>
            <p className="text-xl">Has completado el rompecabezas en {moves} movimientos</p>
          </div>
        )}
      </div>
    </div>
  );
}
