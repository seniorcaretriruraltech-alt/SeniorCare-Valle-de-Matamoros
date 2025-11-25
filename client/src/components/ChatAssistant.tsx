import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Send, Mic, MicOff, Bot, User, AlertCircle, Volume2, VolumeX } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface Message {
  id: string;
  content: string;
  sender: 'user' | 'assistant';
  timestamp: string;
}

interface ChatAssistantProps {
  userId: string;
  onBack: () => void;
}

export default function ChatAssistant({ userId, onBack }: ChatAssistantProps) {
  const [inputValue, setInputValue] = useState("");
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAudioResponseEnabled, setIsAudioResponseEnabled] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const speechSynthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Obtener mensajes de chat
  const { data: messages = [], isLoading: loadingMessages } = useQuery({
    queryKey: ['/api/users', userId, 'chat'],
    enabled: !!userId
  });

  // Mutación para enviar mensajes
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      return apiRequest(`/api/users/${userId}/chat`, {
        method: 'POST',
        body: { content }
      });
    },
    onSuccess: (data) => {
      // Refrescar la lista de mensajes
      queryClient.invalidateQueries({ queryKey: ['/api/users', userId, 'chat'] });
      setInputValue('');

      // Leer respuesta del asistente en voz alta si está habilitado
      console.log('📨 Respuesta del asistente recibida:', {
        hasAssistantMessage: !!data?.assistantMessage,
        hasContent: !!data?.assistantMessage?.content,
        isAudioEnabled: isAudioResponseEnabled,
        content: data?.assistantMessage?.content?.substring(0, 100) + '...'
      });

      // Usar setTimeout para asegurar que el DOM se actualice antes de leer
      if (isAudioResponseEnabled && data?.assistantMessage?.content) {
        console.log('🔊 Programando reproducción de audio en 500ms...');
        setTimeout(() => {
          console.log('🎵 Ejecutando reproducción de audio ahora');
          speakText(data.assistantMessage.content);
        }, 500);
      } else {
        console.log('🔇 No se reproducirá audio:', {
          audioEnabled: isAudioResponseEnabled,
          hasContent: !!data?.assistantMessage?.content
        });
      }
    },
    onError: (error) => {
      console.error('Error enviando mensaje:', error);
      toast({
        title: "Error",
        description: "No se pudo enviar tu mensaje. Por favor, inténtalo de nuevo.",
        variant: "destructive"
      });
    }
  });

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Inicializar voces y limpiar recursos al desmontar
  useEffect(() => {
    // Cargar voces disponibles
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      console.log('🎙️ Voces disponibles:', voices.map(v => `${v.name} (${v.lang})`));
    };

    // Cargar voces inmediatamente si están disponibles
    loadVoices();

    // También escuchar el evento voiceschanged por si se cargan después
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (speechSynthesisRef.current) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const sendMessage = async () => {
    if (!inputValue.trim() || sendMessageMutation.isPending) return;

    // Validar longitud del mensaje
    if (inputValue.length > 500) {
      toast({
        title: "Mensaje muy largo",
        description: "Por favor, acorta tu mensaje. Máximo 500 caracteres.",
        variant: "destructive"
      });
      return;
    }

    await sendMessageMutation.mutateAsync(inputValue);
  };

  const toggleVoiceInput = () => {
    if (!isVoiceEnabled) {
      // Verificar soporte del navegador
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        setIsVoiceEnabled(true);
        startListening();
      } else {
        toast({
          title: "Función no disponible",
          description: "Tu navegador no soporta reconocimiento de voz. Puedes escribir tu mensaje.",
          variant: "destructive"
        });
      }
    } else {
      setIsVoiceEnabled(false);
      stopListening();
    }
  };

  const startListening = () => {
    setIsListening(true);

    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      recognition.lang = 'es-ES';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputValue(transcript);
        setIsListening(false);

        toast({
          title: "Voz reconocida",
          description: "Tu mensaje ha sido transcrito. Puedes editarlo antes de enviarlo."
        });
      };

      recognition.onerror = () => {
        setIsListening(false);
        toast({
          title: "Error de reconocimiento",
          description: "No se pudo entender tu voz. Inténtalo de nuevo.",
          variant: "destructive"
        });
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (error) {
      setIsListening(false);
      toast({
        title: "Error",
        description: "No se pudo iniciar el reconocimiento de voz.",
        variant: "destructive"
      });
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  };

  // Función simplificada para síntesis de voz
  const speakText = (text: string) => {
    console.log('🎬 INICIANDO SÍNTESIS DE VOZ SIMPLIFICADA');
    console.log('📝 Texto:', text);
    console.log('🔊 Audio habilitado:', isAudioResponseEnabled);

    if (!isAudioResponseEnabled) {
      console.log('🔇 Audio deshabilitado por configuración');
      return;
    }

    if (!('speechSynthesis' in window)) {
      console.error('❌ speechSynthesis no soportado');
      return;
    }

    // Cancelar síntesis anterior
    window.speechSynthesis.cancel();

    // Crear utterance
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-ES';
    utterance.rate = 0.9;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    // Eventos
    utterance.onstart = () => {
      console.log('🔊 SÍNTESIS INICIADA');
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      console.log('✅ SÍNTESIS TERMINADA');
      setIsSpeaking(false);
    };

    utterance.onerror = (event) => {
      console.error('❌ ERROR SÍNTESIS:', event.error);
      setIsSpeaking(false);
    };

    // Obtener y asignar voz
    const voices = window.speechSynthesis.getVoices();
    console.log('🎤 Voces disponibles:', voices.length);

    if (voices.length > 0) {
      const spanishVoice = voices.find(voice =>
        voice.lang.includes('es') || voice.lang.includes('ES')
      ) || voices[0];
      utterance.voice = spanishVoice;
      console.log('🎯 Voz seleccionada:', spanishVoice?.name);
    }

    // Reproducir con interacción del usuario
    console.log('🚀 EJECUTANDO speechSynthesis.speak()');

    // Intentar múltiples veces si es necesario
    const attemptSpeak = () => {
      try {
        window.speechSynthesis.speak(utterance);
        console.log('✅ speak() ejecutado');

        // Verificar si realmente está funcionando
        setTimeout(() => {
          if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
            console.warn('⚠️ No se detecta audio, reintentando...');
            window.speechSynthesis.speak(utterance);
          }
        }, 100);

      } catch (error) {
        console.error('💥 Error en speak():', error);
      }
    };

    // Si no hay voces cargadas, esperar y reintentar
    if (voices.length === 0) {
      console.log('⏳ Esperando voces...');
      window.speechSynthesis.onvoiceschanged = () => {
        console.log('🔄 Voces cargadas');
        window.speechSynthesis.onvoiceschanged = null;
        const newVoices = window.speechSynthesis.getVoices();
        if (newVoices.length > 0) {
          const spanishVoice = newVoices.find(voice =>
            voice.lang.includes('es') || voice.lang.includes('ES')
          ) || newVoices[0];
          utterance.voice = spanishVoice;
        }
        attemptSpeak();
      };
    } else {
      attemptSpeak();
    }
  };

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Sugerencias rápidas para personas mayores
  const quickSuggestions = [
    "¿Cómo está el clima hoy?",
    "Cuéntame un chiste",
    "¿Qué ejercicios puedo hacer?",
    "Háblame de mis recordatorios"
  ];

  const sendQuickMessage = (suggestion: string) => {
    setInputValue(suggestion);
    // Focus en el input para que puedan editar si quieren
    inputRef.current?.focus();
  };

  const deleteChatMessagesAndRecordMetrics = async () => {
    try {
      // Primero registrar las métricas basadas en los mensajes actuales
      const totalMessages = (messages as Message[]).filter(m => m.sender === 'user').length;
      
      if (totalMessages > 0) {
        // Registrar métricas de chat antes de borrar
        await fetch(`/api/users/${userId}/activity`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ chatSessionMessages: totalMessages })
        });
      }
      
      // Luego borrar todos los mensajes del chat
      await fetch(`/api/users/${userId}/chat`, {
        method: 'DELETE'
      });
      
      console.log('Mensajes del chat borrados y métricas registradas al cerrar sesión');
    } catch (error) {
      console.error("Error deleting chat messages and recording metrics:", error);
    }
  };

  const handleBack = () => {
    // Registrar métricas y borrar mensajes al volver/cerrar sesión
    deleteChatMessagesAndRecordMetrics();
    onBack();
  };

  return (
    <div className="flex flex-col h-full">
      <Card className="flex flex-col h-full">
        <CardHeader className="flex flex-col space-y-4 pb-4">
          {/* Controles de audio centrados en la parte superior */}
          <div className="flex justify-center items-center gap-2">
            <Button
              variant={isAudioResponseEnabled ? "default" : "outline"}
              size="sm"
              onClick={() => setIsAudioResponseEnabled(!isAudioResponseEnabled)}
              data-testid="button-toggle-audio-response"
              title={isAudioResponseEnabled ? "Desactivar respuestas de audio" : "Activar respuestas de audio"}
              className="flex items-center gap-2"
            >
              {isAudioResponseEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              <span className="text-sm">
                {isAudioResponseEnabled ? "Audio activado" : "Audio desactivado"}
              </span>
            </Button>

            {/* Control para detener lectura actual */}
            {isSpeaking && (
              <Button
                variant="outline"
                size="sm"
                onClick={stopSpeaking}
                data-testid="button-stop-speaking"
                title="Detener lectura"
                className="flex items-center gap-2"
              >
                <VolumeX className="h-4 w-4" />
                <span className="text-sm">Detener</span>
              </Button>
            )}

            {/* Botón de prueba de audio */}
            {isAudioResponseEnabled && !isSpeaking && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  console.log('🧪 PRUEBA DE AUDIO DIRECTA');
                  // Prueba directa sin función intermedia
                  const testUtterance = new SpeechSynthesisUtterance("Prueba de audio funcionando");
                  testUtterance.lang = 'es-ES';
                  testUtterance.rate = 0.9;
                  testUtterance.volume = 1.0;
                  testUtterance.onstart = () => console.log('🔊 PRUEBA INICIADA');
                  testUtterance.onend = () => console.log('✅ PRUEBA TERMINADA');
                  testUtterance.onerror = (e) => console.error('❌ ERROR PRUEBA:', e);
                  window.speechSynthesis.speak(testUtterance);
                  console.log('🎯 Comando speak() de prueba enviado');
                }}
                data-testid="button-test-audio"
                title="Probar audio"
                className="flex items-center gap-2"
              >
                <Volume2 className="h-4 w-4" />
                <span className="text-sm">Probar</span>
              </Button>
            )}
          </div>

          {/* Header principal */}
          <div className="flex flex-row items-center space-y-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBack}
              className="mr-2"
              data-testid="button-back"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center space-x-2 flex-1">
              <Avatar>
                <AvatarFallback className="bg-blue-100 text-blue-600">
                  <Bot className="h-5 w-5" />
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <CardTitle className="text-lg">Tu Asistente Virtual</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {loadingMessages ? "Cargando..." :
                   isSpeaking ? "Reproduciendo respuesta..." :
                   "Siempre aquí para acompañarte"}
                </p>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 flex flex-col space-y-4">
          {/* Sugerencias rápidas para personas mayores */}
          {(!messages || (messages as Message[]).length === 0) && !loadingMessages && (
            <div className="mb-4">
              <p className="text-sm font-medium mb-2 text-muted-foreground">Puedes empezar con:</p>
              <div className="grid grid-cols-1 gap-2">
                {quickSuggestions.map((suggestion, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    className="text-left justify-start h-auto p-3 text-wrap"
                    onClick={() => sendQuickMessage(suggestion)}
                    data-testid={`button-suggestion-${index}`}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-4 max-h-96">
            {loadingMessages ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-start space-x-3">
                    <Skeleton className="w-8 h-8 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="h-12 w-3/4 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                {(messages as Message[]).map((message: Message) => (
                  <div
                    key={message.id}
                    className={`flex items-start space-x-3 ${
                      message.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                    }`}
                    data-testid={`message-${message.sender}`}
                  >
                    <Avatar className="w-8 h-8 flex-shrink-0">
                      <AvatarFallback className={message.sender === 'user' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'}>
                        {message.sender === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                      </AvatarFallback>
                    </Avatar>
                    <div className={`flex-1 ${message.sender === 'user' ? 'text-right' : ''}`}>
                      <div className="relative group">
                        <div
                          className={`inline-block p-3 rounded-lg max-w-xs break-words text-base ${
                            message.sender === 'user'
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {message.content}
                        </div>
                        
                        {/* Botón de altavoz para mensajes del asistente */}
                        {message.sender === 'assistant' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 h-6 w-6 p-0 ${
                              message.sender === 'user' ? 'left-1 right-auto' : ''
                            }`}
                            onClick={() => speakText(message.content)}
                            disabled={isSpeaking}
                            title="Escuchar mensaje"
                            data-testid={`button-speak-${message.id}`}
                          >
                            <Volume2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatTime(message.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
                {sendMessageMutation.isPending && (
                  <div className="flex items-start space-x-3">
                    <Avatar className="w-8 h-8 flex-shrink-0">
                      <AvatarFallback className="bg-blue-100 text-blue-600">
                        <Bot className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="inline-block p-3 rounded-lg bg-muted">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="flex space-x-2">
            <Input
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Escribe tu mensaje aquí..."
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              disabled={sendMessageMutation.isPending}
              className="flex-1 text-base"
              maxLength={500}
              data-testid="input-message"
            />
            <Button
              variant={isVoiceEnabled ? "destructive" : "outline"}
              size="icon"
              onClick={toggleVoiceInput}
              disabled={sendMessageMutation.isPending}
              className="flex-shrink-0"
              data-testid="button-voice"
              title={isListening ? "Detener grabación" : "Usar micrófono"}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </Button>
            <Button
              onClick={sendMessage}
              disabled={!inputValue.trim() || sendMessageMutation.isPending}
              className="flex-shrink-0"
              data-testid="button-send"
              title="Enviar mensaje"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>

          {/* Información del carácter límite */}
          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <span>
              {sendMessageMutation.isError && (
                <span className="text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  Error al enviar mensaje
                </span>
              )}
            </span>
            <span>{inputValue.length}/500</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}