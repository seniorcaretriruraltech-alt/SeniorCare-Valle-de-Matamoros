
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw } from "lucide-react";

interface SudokuGameProps {
  onBack: () => void;
  userId: string;
}

type SudokuGrid = (number | null)[][];
type Difficulty = 'easy' | 'medium' | 'hard';

export default function SudokuGame({ onBack, userId }: SudokuGameProps) {
  const [grid, setGrid] = useState<SudokuGrid>([]);
  const [initialGrid, setInitialGrid] = useState<SudokuGrid>([]);
  const [selectedCell, setSelectedCell] = useState<{row: number, col: number} | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [score, setScore] = useState(0);
  const [startTime, setStartTime] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState(false);

  const getDifficultySettings = (diff: Difficulty) => {
    switch (diff) {
      case 'easy': return { size: 4, cellsToRemove: 6 }; // 4x4 con 6 celdas vacías
      case 'medium': return { size: 6, cellsToRemove: 18 }; // 6x6 con 18 celdas vacías
      case 'hard': return { size: 9, cellsToRemove: 45 }; // 9x9 con 45 celdas vacías
    }
  };

  const generateCompleteSudoku = (size: number): SudokuGrid => {
    const grid: SudokuGrid = Array(size).fill(null).map(() => Array(size).fill(null));
    
    // Función simple para generar un Sudoku válido (simplificado)
    if (size === 4) {
      // 4x4 Sudoku predefinido
      return [
        [1, 2, 3, 4],
        [3, 4, 1, 2],
        [2, 1, 4, 3],
        [4, 3, 2, 1]
      ];
    } else if (size === 6) {
      // 6x6 Sudoku predefinido
      return [
        [1, 2, 3, 4, 5, 6],
        [4, 5, 6, 1, 2, 3],
        [2, 3, 1, 5, 6, 4],
        [5, 6, 4, 2, 3, 1],
        [3, 1, 2, 6, 4, 5],
        [6, 4, 5, 3, 1, 2]
      ];
    } else {
      // 9x9 Sudoku predefinido (simplificado)
      return [
        [5, 3, 4, 6, 7, 8, 9, 1, 2],
        [6, 7, 2, 1, 9, 5, 3, 4, 8],
        [1, 9, 8, 3, 4, 2, 5, 6, 7],
        [8, 5, 9, 7, 6, 1, 4, 2, 3],
        [4, 2, 6, 8, 5, 3, 7, 9, 1],
        [7, 1, 3, 9, 2, 4, 8, 5, 6],
        [9, 6, 1, 5, 3, 7, 2, 8, 4],
        [2, 8, 7, 4, 1, 9, 6, 3, 5],
        [3, 4, 5, 2, 8, 6, 1, 7, 9]
      ];
    }
  };

  const createPuzzle = (completeGrid: SudokuGrid, cellsToRemove: number): SudokuGrid => {
    const puzzle = completeGrid.map(row => [...row]);
    let removed = 0;
    const size = puzzle.length;
    
    while (removed < cellsToRemove) {
      const row = Math.floor(Math.random() * size);
      const col = Math.floor(Math.random() * size);
      
      if (puzzle[row][col] !== null) {
        puzzle[row][col] = null;
        removed++;
      }
    }
    
    return puzzle;
  };

  const startNewGame = () => {
    const settings = getDifficultySettings(difficulty);
    const completeGrid = generateCompleteSudoku(settings.size);
    const puzzleGrid = createPuzzle(completeGrid, settings.cellsToRemove);
    
    setGrid(puzzleGrid);
    setInitialGrid(puzzleGrid.map(row => [...row]));
    setSelectedCell(null);
    setStartTime(Date.now());
    setIsCompleted(false);
    setScore(0);
  };

  const handleCellClick = (row: number, col: number) => {
    if (initialGrid[row][col] === null) { // Solo permitir editar celdas vacías inicialmente
      setSelectedCell({ row, col });
    }
  };

  const handleNumberInput = (number: number) => {
    if (!selectedCell) return;
    
    const newGrid = grid.map(row => [...row]);
    newGrid[selectedCell.row][selectedCell.col] = number;
    setGrid(newGrid);
    
    // Verificar si el Sudoku está completado
    checkCompletion(newGrid);
  };

  const clearCell = () => {
    if (!selectedCell) return;
    
    const newGrid = grid.map(row => [...row]);
    newGrid[selectedCell.row][selectedCell.col] = null;
    setGrid(newGrid);
  };

  const checkCompletion = (currentGrid: SudokuGrid) => {
    const size = currentGrid.length;
    
    // Verificar que no hay celdas vacías
    const hasEmptyCells = currentGrid.some(row => row.some(cell => cell === null));
    if (hasEmptyCells) return;
    
    // Verificar filas, columnas y subcuadros (simplificado)
    let isValid = true;
    
    // Verificar filas
    for (let row = 0; row < size; row++) {
      const numbers = new Set(currentGrid[row]);
      if (numbers.size !== size) {
        isValid = false;
        break;
      }
    }
    
    // Verificar columnas
    if (isValid) {
      for (let col = 0; col < size; col++) {
        const numbers = new Set();
        for (let row = 0; row < size; row++) {
          numbers.add(currentGrid[row][col]);
        }
        if (numbers.size !== size) {
          isValid = false;
          break;
        }
      }
    }
    
    if (isValid) {
      setIsCompleted(true);
      const timeSeconds = Math.floor((Date.now() - startTime) / 1000);
      const finalScore = Math.max(1000 - timeSeconds, 100) * (difficulty === 'hard' ? 3 : difficulty === 'medium' ? 2 : 1);
      setScore(finalScore);
      saveGameScore(finalScore, timeSeconds);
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
          gameType: 'sudoku',
          score: finalScore,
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
    startNewGame();
  }, [difficulty]);

  const size = grid.length;
  const numbers = Array.from({ length: size }, (_, i) => i + 1);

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
            <h1 className="text-4xl font-bold text-foreground">Sudoku</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Completa el puzzle con números únicos
            </p>
          </div>
        </div>

        {/* Difficulty Selection */}
        <div className="flex justify-center gap-4">
          <Button
            variant={difficulty === 'easy' ? 'default' : 'outline'}
            onClick={() => setDifficulty('easy')}
          >
            Fácil (4×4)
          </Button>
          <Button
            variant={difficulty === 'medium' ? 'default' : 'outline'}
            onClick={() => setDifficulty('medium')}
          >
            Medio (6×6)
          </Button>
          <Button
            variant={difficulty === 'hard' ? 'default' : 'outline'}
            onClick={() => setDifficulty('hard')}
          >
            Difícil (9×9)
          </Button>
        </div>

        {/* Game Stats */}
        {isCompleted && (
          <Card className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
            <CardHeader>
              <CardTitle className="text-center text-green-800 dark:text-green-200">
                ¡Felicitaciones! Puntuación: {score}
              </CardTitle>
            </CardHeader>
          </Card>
        )}

        {/* Sudoku Grid */}
        <div className="flex justify-center">
          <div 
            className="grid gap-1 p-4 bg-muted rounded-lg"
            style={{ 
              gridTemplateColumns: `repeat(${size}, 1fr)`,
              maxWidth: size <= 4 ? '300px' : size <= 6 ? '400px' : '500px'
            }}
          >
            {grid.map((row, rowIndex) =>
              row.map((cell, colIndex) => (
                <Button
                  key={`${rowIndex}-${colIndex}`}
                  variant="outline"
                  className={`aspect-square text-lg font-bold ${
                    selectedCell?.row === rowIndex && selectedCell?.col === colIndex
                      ? 'ring-2 ring-primary'
                      : ''
                  } ${
                    initialGrid[rowIndex][colIndex] !== null
                      ? 'bg-muted-foreground/10 font-extrabold'
                      : 'bg-background'
                  }`}
                  onClick={() => handleCellClick(rowIndex, colIndex)}
                  disabled={isCompleted}
                  style={{ minHeight: size <= 4 ? '60px' : size <= 6 ? '50px' : '45px' }}
                >
                  {cell || ''}
                </Button>
              ))
            )}
          </div>
        </div>

        {/* Number Input */}
        {selectedCell && !isCompleted && (
          <div className="flex justify-center">
            <div className="grid grid-cols-5 gap-2 max-w-md">
              {numbers.map(number => (
                <Button
                  key={number}
                  variant="outline"
                  onClick={() => handleNumberInput(number)}
                  className="aspect-square"
                >
                  {number}
                </Button>
              ))}
              <Button
                variant="destructive"
                onClick={clearCell}
                className="aspect-square"
              >
                ✕
              </Button>
            </div>
          </div>
        )}

        {/* Control Buttons */}
        <div className="flex justify-center gap-4">
          <Button onClick={startNewGame}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Nuevo Juego
          </Button>
        </div>
      </div>
    </div>
  );
}
