import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw, Trophy, Timer, Target } from "lucide-react";

interface GameCard {
  id: number;
  value: string;
  isFlipped: boolean;
  isMatched: boolean;
}

interface MemoryGameProps {
  onBack: () => void;
  userId: string;
}

export default function MemoryGame({ onBack, userId }: MemoryGameProps) {
  const [cards, setCards] = useState<GameCard[]>([]);
  const [flippedCards, setFlippedCards] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [gameTime, setGameTime] = useState(0);
  const [isGameActive, setIsGameActive] = useState(false);
  const [gameCompleted, setGameCompleted] = useState(false);

  // TODO: remove mock functionality - replace with configurable card sets
  const cardValues = ['🍎', '🌸', '🎯', '⭐', '🎨', '🎵', '🌟', '🌺'];

  const initializeGame = () => {
    const duplicatedCards = [...cardValues, ...cardValues];
    const shuffledCards = duplicatedCards
      .sort(() => Math.random() - 0.5)
      .map((value, index) => ({
        id: index,
        value,
        isFlipped: false,
        isMatched: false
      }));
    
    setCards(shuffledCards);
    setFlippedCards([]);
    setMatchedPairs(0);
    setAttempts(0);
    setGameTime(0);
    setIsGameActive(true);
    setGameCompleted(false);
  };

  const saveGameScore = async (finalScore: number, timeSeconds: number) => {
    try {
      const response = await fetch(`/api/users/${userId}/scores`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          gameType: 'memory-cards',
          score: finalScore,
          timeSeconds: timeSeconds,
          difficulty: 'normal'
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

  useEffect(() => {
    initializeGame();
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isGameActive && !gameCompleted) {
      interval = setInterval(() => {
        setGameTime(time => time + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isGameActive, gameCompleted]);

  useEffect(() => {
    if (matchedPairs === cardValues.length) {
      setIsGameActive(false);
      setGameCompleted(true);
      console.log('Juego completado:', { time: gameTime, attempts });
      
      // Calcular puntuación basada en tiempo y intentos
      const baseScore = 1000;
      const timeBonus = Math.max(0, 300 - gameTime) * 2;
      const attemptsBonus = Math.max(0, 20 - attempts) * 10;
      const finalScore = baseScore + timeBonus + attemptsBonus;
      
      saveGameScore(finalScore, gameTime);
    }
  }, [matchedPairs, cardValues.length, gameTime, attempts, userId]);

  const handleCardClick = (cardId: number) => {
    if (!isGameActive || flippedCards.length >= 2) return;
    
    const card = cards.find(c => c.id === cardId);
    if (!card || card.isFlipped || card.isMatched) return;

    const newFlippedCards = [...flippedCards, cardId];
    setFlippedCards(newFlippedCards);
    
    setCards(prev => prev.map(c => 
      c.id === cardId ? { ...c, isFlipped: true } : c
    ));

    if (newFlippedCards.length === 2) {
      setAttempts(prev => prev + 1);
      
      const [firstId, secondId] = newFlippedCards;
      const firstCard = cards.find(c => c.id === firstId);
      const secondCard = cards.find(c => c.id === secondId);
      
      if (firstCard?.value === secondCard?.value) {
        // Match found
        setTimeout(() => {
          setCards(prev => prev.map(c => 
            (c.id === firstId || c.id === secondId) 
              ? { ...c, isMatched: true }
              : c
          ));
          setMatchedPairs(prev => prev + 1);
          setFlippedCards([]);
        }, 1000);
      } else {
        // No match
        setTimeout(() => {
          setCards(prev => prev.map(c => 
            (c.id === firstId || c.id === secondId) 
              ? { ...c, isFlipped: false }
              : c
          ));
          setFlippedCards([]);
        }, 1500);
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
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
            data-testid="button-back"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div className="flex-1">
            <h1 className="text-4xl font-bold text-foreground">Juego de Memoria</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Encuentra las parejas
            </p>
          </div>
          <Button
            onClick={initializeGame}
            className="h-12 px-6"
            data-testid="button-restart"
          >
            <RotateCcw className="mr-2 h-5 w-5" />
            Nuevo Juego
          </Button>
        </div>

        {/* Game Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="p-6 text-center">
              <Timer className="h-8 w-8 mx-auto mb-2 text-blue-600" />
              <div className="text-3xl font-bold text-primary">{formatTime(gameTime)}</div>
              <p className="text-muted-foreground">Tiempo</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <Target className="h-8 w-8 mx-auto mb-2 text-green-600" />
              <div className="text-3xl font-bold text-green-600">{attempts}</div>
              <p className="text-muted-foreground">Intentos</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <Trophy className="h-8 w-8 mx-auto mb-2 text-yellow-600" />
              <div className="text-3xl font-bold text-yellow-600">{matchedPairs}</div>
              <p className="text-muted-foreground">Parejas</p>
            </CardContent>
          </Card>
        </div>

        {/* Game Completed Message */}
        {gameCompleted && (
          <Card className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
            <CardHeader>
              <CardTitle className="text-center text-green-800 dark:text-green-200 flex items-center justify-center gap-2">
                <Trophy className="h-8 w-8" />
                ¡Felicitaciones!
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-lg text-green-700 dark:text-green-300 mb-4">
                Has completado el juego en {formatTime(gameTime)} con {attempts} intentos
              </p>
              <Button onClick={initializeGame} data-testid="button-play-again">
                Jugar de Nuevo
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Game Board */}
        <div className="grid grid-cols-4 gap-4 max-w-2xl mx-auto">
          {cards.map((card) => (
            <Card
              key={card.id}
              className={`aspect-square cursor-pointer hover-elevate transition-all ${
                card.isMatched ? 'bg-green-100 dark:bg-green-900' : ''
              }`}
              onClick={() => handleCardClick(card.id)}
              data-testid={`card-game-${card.id}`}
            >
              <CardContent className="h-full flex items-center justify-center p-4">
                {card.isFlipped || card.isMatched ? (
                  <span className="text-4xl">{card.value}</span>
                ) : (
                  <div className="w-full h-full bg-primary/10 rounded-lg flex items-center justify-center">
                    <span className="text-2xl text-primary">?</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Instructions */}
        <div className="text-center p-6 bg-muted/50 rounded-lg">
          <p className="text-lg text-muted-foreground">
            Toca las cartas para voltearlas y encuentra las parejas
          </p>
        </div>
      </div>
    </div>
  );
}