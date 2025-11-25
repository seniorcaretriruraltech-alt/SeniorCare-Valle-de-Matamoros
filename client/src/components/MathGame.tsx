
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw, Clock } from "lucide-react";

interface MathGameProps {
  onBack: () => void;
  userId: string;
}

interface Question {
  question: string;
  answer: number;
  options: number[];
}

export default function MathGame({ onBack, userId }: MathGameProps) {
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [score, setScore] = useState(0);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [timeLeft, setTimeLeft] = useState(30);
  const [gameActive, setGameActive] = useState(false);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [totalQuestions] = useState(10);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [startTime, setStartTime] = useState<number>(0);

  const generateQuestion = (): Question => {
    let num1: number, num2: number, operation: string, answer: number;
    
    switch (difficulty) {
      case 'easy':
        num1 = Math.floor(Math.random() * 10) + 1;
        num2 = Math.floor(Math.random() * 10) + 1;
        operation = Math.random() > 0.5 ? '+' : '-';
        if (operation === '+') {
          answer = num1 + num2;
        } else {
          // Asegurar que la resta no sea negativa
          if (num1 < num2) [num1, num2] = [num2, num1];
          answer = num1 - num2;
        }
        break;
      
      case 'medium':
        num1 = Math.floor(Math.random() * 50) + 1;
        num2 = Math.floor(Math.random() * 20) + 1;
        const ops = ['+', '-', '*'];
        operation = ops[Math.floor(Math.random() * ops.length)];
        if (operation === '+') {
          answer = num1 + num2;
        } else if (operation === '-') {
          if (num1 < num2) [num1, num2] = [num2, num1];
          answer = num1 - num2;
        } else {
          // Limitar multiplicación para facilidad
          num1 = Math.floor(Math.random() * 12) + 1;
          num2 = Math.floor(Math.random() * 12) + 1;
          answer = num1 * num2;
        }
        break;
      
      case 'hard':
        num1 = Math.floor(Math.random() * 100) + 1;
        num2 = Math.floor(Math.random() * 50) + 1;
        const hardOps = ['+', '-', '*', '/'];
        operation = hardOps[Math.floor(Math.random() * hardOps.length)];
        if (operation === '+') {
          answer = num1 + num2;
        } else if (operation === '-') {
          if (num1 < num2) [num1, num2] = [num2, num1];
          answer = num1 - num2;
        } else if (operation === '*') {
          num1 = Math.floor(Math.random() * 20) + 1;
          num2 = Math.floor(Math.random() * 15) + 1;
          answer = num1 * num2;
        } else {
          // División exacta
          answer = Math.floor(Math.random() * 20) + 1;
          num1 = answer * (Math.floor(Math.random() * 10) + 1);
          num2 = num1 / answer;
        }
        break;
      
      default:
        num1 = 1;
        num2 = 1;
        operation = '+';
        answer = 2;
    }

    const question = `${num1} ${operation} ${num2} = ?`;
    
    // Generar opciones incorrectas
    const options = [answer];
    while (options.length < 4) {
      const wrongAnswer = answer + Math.floor(Math.random() * 20) - 10;
      if (wrongAnswer !== answer && wrongAnswer > 0 && !options.includes(wrongAnswer)) {
        options.push(wrongAnswer);
      }
    }
    
    // Mezclar opciones
    options.sort(() => Math.random() - 0.5);

    return { question, answer, options };
  };

  const startGame = () => {
    setGameActive(true);
    setScore(0);
    setCorrectAnswers(0);
    setQuestionNumber(1);
    setTimeLeft(30);
    setStartTime(Date.now());
    setCurrentQuestion(generateQuestion());
  };

  const handleAnswer = (selectedAnswer: number) => {
    if (!currentQuestion || !gameActive) return;

    const isCorrect = selectedAnswer === currentQuestion.answer;
    if (isCorrect) {
      setScore(score + (difficulty === 'hard' ? 15 : difficulty === 'medium' ? 10 : 5));
      setCorrectAnswers(correctAnswers + 1);
    }

    if (questionNumber >= totalQuestions) {
      endGame();
    } else {
      setQuestionNumber(questionNumber + 1);
      setCurrentQuestion(generateQuestion());
    }
  };

  const endGame = async () => {
    setGameActive(false);
    const timeSeconds = Math.floor((Date.now() - startTime) / 1000);
    
    try {
      const response = await fetch(`/api/users/${userId}/scores`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          gameType: 'math',
          score: score,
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
    let timer: NodeJS.Timeout;
    if (gameActive && timeLeft > 0) {
      timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
    } else if (gameActive && timeLeft === 0) {
      endGame();
    }
    return () => clearTimeout(timer);
  }, [gameActive, timeLeft]);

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
            <h1 className="text-4xl font-bold text-foreground">Juegos de Matemáticas</h1>
            <p className="text-xl text-muted-foreground mt-2">
              Ejercita tu mente con operaciones matemáticas
            </p>
          </div>
        </div>

        {!gameActive && (
          <div className="space-y-6">
            {/* Difficulty Selection */}
            <div className="text-center space-y-4">
              <h2 className="text-2xl font-semibold">Selecciona la dificultad:</h2>
              <div className="flex justify-center gap-4">
                <Button
                  variant={difficulty === 'easy' ? 'default' : 'outline'}
                  onClick={() => setDifficulty('easy')}
                >
                  Fácil (+ -)
                </Button>
                <Button
                  variant={difficulty === 'medium' ? 'default' : 'outline'}
                  onClick={() => setDifficulty('medium')}
                >
                  Medio (+ - ×)
                </Button>
                <Button
                  variant={difficulty === 'hard' ? 'default' : 'outline'}
                  onClick={() => setDifficulty('hard')}
                >
                  Difícil (+ - × ÷)
                </Button>
              </div>
            </div>

            {/* Start Game */}
            <div className="text-center">
              <Button onClick={startGame} size="lg" className="text-xl py-6 px-12">
                Comenzar Juego
              </Button>
              <p className="text-muted-foreground mt-4">
                Responde {totalQuestions} preguntas en 30 segundos
              </p>
            </div>

            {/* Last Game Results */}
            {score > 0 && (
              <div className="text-center space-y-2">
                <h3 className="text-xl font-semibold">Último resultado:</h3>
                <p className="text-lg">Puntuación: {score}</p>
                <p className="text-lg">Respuestas correctas: {correctAnswers}/{totalQuestions}</p>
              </div>
            )}
          </div>
        )}

        {gameActive && currentQuestion && (
          <div className="space-y-6">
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
                  <div className="text-2xl font-bold text-green-600">{questionNumber}/{totalQuestions}</div>
                  <div className="text-sm text-muted-foreground">Pregunta</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <div className={`text-2xl font-bold ${timeLeft <= 10 ? 'text-red-600' : 'text-blue-600'}`}>
                    <Clock className="h-5 w-5 inline mr-1" />
                    {timeLeft}
                  </div>
                  <div className="text-sm text-muted-foreground">Segundos</div>
                </CardContent>
              </Card>
            </div>

            {/* Question */}
            <div className="text-center space-y-6">
              <h2 className="text-4xl font-bold">{currentQuestion.question}</h2>
              
              {/* Answer Options */}
              <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                {currentQuestion.options.map((option, index) => (
                  <Button
                    key={index}
                    onClick={() => handleAnswer(option)}
                    className="h-16 text-2xl font-bold"
                    variant="outline"
                  >
                    {option}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
