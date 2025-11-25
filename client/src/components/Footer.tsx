
import React from 'react';
import { Button } from './ui/button';
import { Info } from 'lucide-react';
import { useLocation } from 'wouter';

interface FooterProps {
  showInfoButton?: boolean;
}

export function Footer({ showInfoButton = true }: FooterProps) {
  const [, setLocation] = useLocation();

  return (
    <footer className="w-full py-4 mt-auto">
      <div className="container mx-auto px-4">
        <img 
          src="/footer-logos.png" 
          alt="Logos del proyecto" 
          className="mx-auto max-w-full h-auto"
          style={{ maxHeight: '80px' }}
        />
        {showInfoButton && (
          <div className="flex justify-center mt-4">
            <Button
              variant="outline"
              size="lg"
              onClick={() => setLocation('/project-info')}
              className="gap-2"
            >
              <Info className="h-5 w-5" />
              Información Adicional
            </Button>
          </div>
        )}
      </div>
    </footer>
  );
}
