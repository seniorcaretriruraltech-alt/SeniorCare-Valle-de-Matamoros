import { Footer } from './Footer';

interface LandingProps {
  municipalityName: string;
  imageUrl: string;
  onAnyClick: () => void;
}

export default function Landing({ municipalityName, imageUrl, onAnyClick }: LandingProps) {
  const handleClick = async () => {
    try {
      // Verificar si el municipio "Valle de Matamoros" existe
      const response = await fetch('/api/municipalities');
      if (response.ok) {
        const municipalities = await response.json();
        const valleExists = municipalities.find(
          (m: any) => m.id === 'valle-de-matamoros-default'
        );

        // Si no existe, crearlo
        if (!valleExists) {
          const createResponse = await fetch('/api/municipalities', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              id: 'valle-de-matamoros-default',
              name: 'Valle de Matamoros',
              photo: '/Valle de Matamoros.jpg'
            }),
          });

          if (!createResponse.ok) {
            console.error('Error creando municipio Valle de Matamoros');
          }
        }
      }
    } catch (error) {
      console.error('Error verificando/creando municipio:', error);
    }

    // Continuar con la navegación
    onAnyClick();
  };

  return (
    <div 
      className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/5 flex flex-col cursor-pointer overflow-hidden"
      onClick={handleClick}
    >
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 relative z-10">
        <div className="max-w-5xl w-full text-center space-y-12 animate-fade-in">
          {/* Main title */}
          <div className="space-y-4">
            <h1 className="text-7xl md:text-8xl font-bold bg-gradient-to-r from-primary via-primary/80 to-accent bg-clip-text text-transparent drop-shadow-lg animate-slide-down">
              SeniorCare
            </h1>
            <h2 className="text-4xl md:text-5xl font-semibold text-foreground/90 animate-slide-up">
              Bienvenido a {municipalityName}
            </h2>
          </div>

          {/* Image container with enhanced styling */}
          <div className="w-full max-w-3xl mx-auto transform transition-transform hover:scale-105 duration-500">
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-primary/20">
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent z-10"></div>
              <img 
                src={imageUrl}
                key={imageUrl}
                alt={municipalityName} 
                className="w-full h-auto object-cover"
                onError={(e) => {
                  console.error('Error cargando imagen:', imageUrl);
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  const parent = target.parentElement;
                  if (parent && !parent.querySelector('.fallback-placeholder')) {
                    parent.innerHTML += '<div class="fallback-placeholder w-full h-96 bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center"><span class="text-4xl text-muted-foreground">📍</span></div>';
                  }
                }}
              />
            </div>
          </div>

          {/* Call to action */}
          <div className="space-y-4 animate-bounce-slow">
            <p className="text-3xl font-medium text-foreground/80">
              Haz clic en cualquier parte para continuar
            </p>
            <div className="flex justify-center gap-2">
              <div className="w-3 h-3 rounded-full bg-primary animate-pulse"></div>
              <div className="w-3 h-3 rounded-full bg-primary animate-pulse delay-200"></div>
              <div className="w-3 h-3 rounded-full bg-primary animate-pulse delay-400"></div>
            </div>
          </div>
        </div>
      </div>

      <Footer showInfoButton={true} />
    </div>
  );
}