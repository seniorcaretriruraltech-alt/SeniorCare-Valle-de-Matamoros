import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Building2 } from 'lucide-react';
import CreateMunicipalityModal from './CreateMunicipalityModal';
import { Footer } from './Footer';

interface Municipality {
  id: string;
  name: string;
  photo: string | null;
  createdAt: string;
}

interface MunicipalitySelectProps {
  onSelectMunicipality: (municipalityId: string) => void;
}

export default function MunicipalitySelect({ onSelectMunicipality }: MunicipalitySelectProps) {
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchMunicipalities = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/municipalities');
      if (!response.ok) throw new Error('Error al cargar municipios');
      const data = await response.json();
      setMunicipalities(data);
    } catch (error) {
      console.error('Error fetching municipalities:', error);
      alert('Error al cargar los municipios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMunicipalities();
  }, []);

  const handleCreateSuccess = () => {
    setShowCreateModal(false);
    fetchMunicipalities();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-lg text-muted-foreground">Cargando municipios...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-primary mb-4">SeniorCare</h1>
            <p className="text-xl text-muted-foreground mb-8">
              Selecciona un municipio para acceder
            </p>
          </div>

          {/* Create Button */}
          <div className="flex justify-end mb-6">
            <Button
              onClick={() => setShowCreateModal(true)}
              size="lg"
              className="text-lg"
            >
              <Plus className="h-6 w-6 mr-2" />
              Crear Municipio
            </Button>
          </div>

          {/* Municipalities Grid */}
          {municipalities.length === 0 ? (
            <div className="text-center py-20">
              <Building2 className="h-24 w-24 text-muted-foreground mx-auto mb-6" />
              <h3 className="text-2xl font-semibold text-foreground mb-4">
                No hay municipios registrados
              </h3>
              <p className="text-lg text-muted-foreground mb-8">
                Crea el primer municipio para comenzar
              </p>
              <Button onClick={() => setShowCreateModal(true)} size="lg">
                <Plus className="h-5 w-5 mr-2" />
                Crear Municipio
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {municipalities.map((municipality) => (
                <Card
                  key={municipality.id}
                  className="hover-elevate cursor-pointer transition-all overflow-hidden"
                  onClick={() => onSelectMunicipality(municipality.id)}
                >
                  <CardContent className="p-0">
                    {municipality.photo ? (
                      <div className="h-48 w-full overflow-hidden">
                        <img
                          src={municipality.photo}
                          alt={municipality.name}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    ) : (
                      <div className="h-48 w-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                        <Building2 className="h-20 w-20 text-primary/40" />
                      </div>
                    )}
                    <div className="p-6">
                      <h3 className="text-2xl font-bold text-foreground text-center">
                        {municipality.name}
                      </h3>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <Footer />

      <CreateMunicipalityModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleCreateSuccess}
      />
    </div>
  );
}