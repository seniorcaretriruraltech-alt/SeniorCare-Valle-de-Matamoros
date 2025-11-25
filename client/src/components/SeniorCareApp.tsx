import { useState, useEffect, useRef } from 'react';
import AdminLogin from '@/components/AdminLogin';
import AdminDashboard from '@/components/AdminDashboard';
import UserSelect from '@/components/UserSelect';
import UserMenu from '@/components/UserMenu';
import RemindersView from '@/components/RemindersView';
import MemoryGame from '@/components/MemoryGame';
import GalleryView from '@/components/GalleryView';
import ChatAssistant from '@/components/ChatAssistant';
import MetricsView from '@/components/MetricsView';
import UserSettings from '@/components/UserSettings';
import CreateUserModal from '@/components/CreateUserModal';
import SupportMessages from '@/components/SupportMessages';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Settings, Users, User, LogOut, Shield } from "lucide-react";

// New components for game categories
import GamesMenu from "@/components/GamesMenu";
import MemoryGamesMenu from "@/components/MemoryGamesMenu";
import NumberSequenceGame from "@/components/NumberSequenceGame";
import PatternMemoryGame from "@/components/PatternMemoryGame";
import VisualMemoryGame from "@/components/VisualMemoryGame";
import SudokuGame from "@/components/SudokuGame";
import OtherGamesMenu from "@/components/OtherGamesMenu";
import PuzzleGame from "@/components/PuzzleGame";
import MathGame from "@/components/MathGame";

// New components for support functionality
import { SupportLogin } from "./SupportLogin";
import { SupportDashboard } from "./SupportDashboard";
import { PinVerificationModal } from "./PinVerificationModal";
import { Footer } from "./Footer"; // Import the Footer component
import MunicipalitySelect from './MunicipalitySelect'; // Import MunicipalitySelect
import Landing from './Landing'; // Import the new Landing component

type ViewType =
  | 'welcome-landing' // New screen for welcome landing
  | 'landing' // Renamed from 'main-select'
  | 'main-select'
  | 'user-select'
  | 'user-menu'
  | 'admin-login'
  | 'admin-dashboard'
  | 'support-login'
  | 'support-dashboard'
  | 'reminders'
  | 'gallery'
  | 'chat'
  | 'metrics'
  | 'settings'
  | 'support-messages'
  | 'games-menu'
  | 'memory-games-menu'
  | 'memory-game'
  | 'number-sequence-game'
  | 'pattern-memory-game'
  | 'visual-memory-game'
  | 'sudoku-game'
  | 'other-games-menu'
  | 'puzzle-game'
  | 'math-game';

interface User {
  id: string;
  name: string;
  photo?: string;
  pin?: string; // Added pin to user interface
}

export default function SeniorCareApp() {
  // Estado principal de la aplicación - Iniciar directamente en welcome-landing
  const [currentView, setCurrentView] = useState<ViewType>('welcome-landing');
  const [selectedMunicipalityId, setSelectedMunicipalityId] = useState<string | null>(null); // Initialize as null
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [adminUser, setAdminUser] = useState<any>(null); // Consider creating a specific AdminUser type
  const [supportUser, setSupportUser] = useState<any>(null); // Consider creating a specific SupportUser type
  const [showPinModal, setShowPinModal] = useState(false);
  const [pendingUser, setPendingUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Debug logging for state changes
  console.log('🏗️ SeniorCareApp render - State:', {
    currentView,
    showPinModal,
    pendingUser: pendingUser ? { id: pendingUser.id, name: pendingUser.name } : null,
    currentUser: currentUser ? { id: currentUser.id, name: currentUser.name } : null,
    selectedMunicipalityId
  });
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const dashboardRef = useRef<{ refreshUsers: () => void }>(null);


  // Pantalla principal de selección
  const renderMainSelect = () => (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-4xl w-full space-y-8">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-primary mb-4">SeniorCare</h1>
            <p className="text-xl text-muted-foreground">
              Plataforma de cuidado y acompañamiento para personas mayores
            </p>
          </div>

          {/* Opciones principales */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <Card
              className="hover-elevate cursor-pointer transition-all p-8 text-center border-2 border-primary/20"
              onClick={() => setCurrentView('admin-login')}
            >
              <CardContent className="space-y-6 p-0">
                <div className="w-24 h-24 mx-auto bg-primary/15 rounded-full flex items-center justify-center">
                  <Settings className="h-12 w-12 text-primary" />
                </div>
                <h3 className="text-2xl font-bold text-foreground">
                  Administración
                </h3>
                <p className="text-lg text-muted-foreground">
                  Acceso para administradores y personal de cuidado
                </p>
              </CardContent>
            </Card>

            <Card
              className="hover-elevate cursor-pointer transition-all p-8 text-center border-2 border-secondary/20"
              onClick={() => setCurrentView('user-select')}
            >
              <CardContent className="space-y-6 p-0">
                <div className="w-24 h-24 mx-auto bg-secondary/15 rounded-full flex items-center justify-center">
                  <Users className="h-12 w-12 text-secondary" />
                </div>
                <h3 className="text-2xl font-bold text-foreground">
                  Usuarios
                </h3>
                <p className="text-lg text-muted-foreground">
                  Acceso directo para personas mayores
                </p>
              </CardContent>
            </Card>

            <Card
              className="hover-elevate cursor-pointer transition-all p-8 text-center border-2 border-accent/20"
              onClick={() => setCurrentView('support-login')}
            >
              <CardContent className="space-y-6 p-0">
                <div className="w-24 h-24 mx-auto bg-accent/15 rounded-full flex items-center justify-center">
                  <Shield className="h-12 w-12 text-accent" />
                </div>
                <h3 className="text-2xl font-bold text-foreground">
                  Personas de Apoyo
                </h3>
                <p className="text-lg text-muted-foreground">
                  Acceso para familiares y cuidadores
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Footer */}
          <div className="text-center mt-16">
            <p className="text-muted-foreground">
              Selecciona tu tipo de acceso para continuar
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );

  // New Landing page component for welcome message
  const renderLandingPage = () => {
    // Use a key to force re-render when returning to landing
    const landingKey = `landing-${Date.now()}`;

    return (
      <Landing
        key={landingKey}
        municipalityName="Valle de Matamoros"
        imageUrl="/Valle de Matamoros.jpg"
        onAnyClick={() => {
          // Set municipality ID to Valle de Matamoros when entering
          setSelectedMunicipalityId('valle-de-matamoros-default');
          localStorage.setItem('municipalityId', 'valle-de-matamoros-default');
          setCurrentView('main-select');
        }}
      />
    );
  };

  // Updated handler to use currentView and new states
  // Handler for selecting a municipality
  const handleMunicipalitySelect = (municipalityId: string) => {
    setSelectedMunicipalityId(municipalityId);
    localStorage.setItem('selectedMunicipality', municipalityId);
    localStorage.setItem('municipalityId', municipalityId); // Keep both for compatibility
    setCurrentView('landing'); // Navigate to the main landing page after selection
  };

  // Effect to navigate to welcome-landing if no municipality is selected
  useEffect(() => {
    const municipalityId = localStorage.getItem('municipalityId');
    if (municipalityId) {
      setSelectedMunicipalityId(municipalityId);
      setCurrentView('landing'); // Navigate to the main landing page
    } else {
      setCurrentView('welcome-landing'); // Start with the welcome landing page
    }
  }, []);


  // Handler to go back to the municipality selection screen
  const handleBackToMunicipalities = () => {
    setSelectedMunicipalityId(null);
    localStorage.removeItem('municipalityId');
    localStorage.removeItem('selectedMunicipality');
    setCurrentView('welcome-landing');
  };

  const handleAdminLoginSuccess = (token: string, adminId?: string) => {
    setAdminToken(token);

    // If adminId is not provided in the parameter, use the one from the response
    if (adminId) {
      localStorage.setItem('adminId', adminId);
      setAdminUser({ id: adminId });
    }

    setCurrentView('admin-dashboard');
  };

  // Unified user selection handler - works for both userId string and user object
  const handleUserSelection = async (userIdOrUser: string | User) => {
    try {
      console.log('🎯 handleUserSelection called with:', userIdOrUser);

      let selectedUser: User;

      // If we received a string, it's a userId and we need to fetch the user data
      if (typeof userIdOrUser === 'string') {
        console.log('🔄 Fetching user data for userId:', userIdOrUser);
        console.log('🔑 Admin token available:', !!adminToken);

        const headers: Record<string, string> = {};
        if (adminToken) {
          headers['Authorization'] = `Bearer ${adminToken}`;
        }

        // Get adminId from local storage to filter users
        const adminId = localStorage.getItem('adminId');
        if (!adminId) {
          console.log('❌ No adminId found in local storage.');
          // If no adminId, try to get municipalityId to filter users
          const municipalityId = localStorage.getItem('municipalityId');
          if (!municipalityId) {
            console.log('❌ No adminId or municipalityId found in local storage.');
            alert('Error de autenticación: No se encontró ID de administrador ni municipio.');
            return;
          }
          console.log(`📡 Fetching users for municipalityId: ${municipalityId}`);
          // Modify the fetch URL to include the municipalityId filter
          const response = await fetch(`/api/users?municipalityId=${municipalityId}`, { headers });
          console.log('📡 Response status:', response.status);

          if (response.ok) {
            const users = await response.json();
            console.log('👥 All users received:', users.length, 'users');

            const foundUser = users.find((user: any) => user.id === userIdOrUser);
            console.log('🔍 Found user:', foundUser);

            if (!foundUser) {
              console.error("❌ User not found with ID:", userIdOrUser);
              alert("Usuario no encontrado");
              return;
            }
            selectedUser = foundUser;
          } else {
            console.error('❌ Error fetching users:', response.statusText);
            alert("Error al cargar datos del usuario");
            return;
          }
        } else {
          console.log(`📡 Fetching users for adminId: ${adminId}`);

          // Get municipalityId for the request
          const municipalityId = localStorage.getItem('municipalityId') || localStorage.getItem('selectedMunicipality');

          if (!municipalityId) {
            console.error('❌ No municipalityId found');
            alert("Error: No se encontró el municipio");
            return;
          }

          // Modify the fetch URL to include both adminId and municipalityId
          const response = await fetch(`/api/users?adminId=${adminId}&municipalityId=${municipalityId}`, { headers });
          console.log('📡 Response status:', response.status);

          if (response.ok) {
            const users = await response.json();
            console.log('👥 All users received:', users.length, 'users');

            const foundUser = users.find((user: any) => user.id === userIdOrUser);
            console.log('🔍 Found user:', foundUser);

            if (!foundUser) {
              console.error("❌ User not found with ID:", userIdOrUser);
              alert("Usuario no encontrado");
              return;
            }

            selectedUser = foundUser;
          } else {
            console.error('❌ Error fetching users:', response.statusText);
            alert("Error al cargar datos del usuario");
            return;
          }
        }
      } else {
        // If we received an object, it's already the user data
        console.log('📦 Using provided user object:', userIdOrUser);
        selectedUser = userIdOrUser;
      }

      console.log('🎯 Final selected user:', {
        id: selectedUser.id,
        name: selectedUser.name,
        hasPin: !!selectedUser.pin,
        pinLength: selectedUser.pin ? selectedUser.pin.length : 0
      });

      // Check if user has PIN
      if (selectedUser.pin && selectedUser.pin.trim() !== '') {
        console.log('🔐 User has PIN, showing verification modal');
        console.log('🔄 Setting pendingUser to:', {
          id: selectedUser.id,
          name: selectedUser.name,
          photo: selectedUser.photo
        });
        setPendingUser({
          id: selectedUser.id,
          name: selectedUser.name,
          photo: selectedUser.photo,
          pin: selectedUser.pin
        });
        console.log('🔄 Setting showPinModal to true');
        setShowPinModal(true);
        console.log('✅ PIN modal should be visible now');
      } else {
        console.log('⚠️ User has no PIN, proceeding directly');
        console.log('🔄 Setting currentUser to:', {
          id: selectedUser.id,
          name: selectedUser.name,
          photo: selectedUser.photo
        });
        setCurrentUser({
          id: selectedUser.id,
          name: selectedUser.name,
          photo: selectedUser.photo
        });
        setCurrentView('user-menu');
        console.log('✅ Navigated to user menu directly');
      }
    } catch (error) {
      console.error('❌ Error in handleUserSelection:', error);
      alert("Error de conexión al servidor");
    }
  };

  // Wrapper for backwards compatibility
  const handleSelectUser = (userId: string) => {
    console.log('🔄 handleSelectUser wrapper called with userId:', userId);
    return handleUserSelection(userId);
  };

  // Wrapper for backwards compatibility
  const handleUserSelect = (user: User) => {
    console.log('🔄 handleUserSelect wrapper called with user:', user);
    return handleUserSelection(user);
  };

  // Handler for successful PIN verification
  const handlePinSuccess = () => {
    console.log('✅ PIN verification successful');
    console.log('👤 Pending user to set as current:', {
      id: pendingUser?.id,
      name: pendingUser?.name,
      photo: pendingUser?.photo
    });

    if (pendingUser) {
      const userToSet = {
        id: pendingUser.id,
        name: pendingUser.name,
        photo: pendingUser.photo
      };
      console.log('🔄 Setting currentUser to:', userToSet);
      setCurrentUser(userToSet);

      console.log('🔄 Setting currentView to user-menu');
      setCurrentView('user-menu');

      console.log('✅ PIN modal cleanup');
      setShowPinModal(false);
      setPendingUser(null);

      console.log('✅ PIN verification process completed successfully');
    } else {
      console.error('❌ No pending user to set as current - this should not happen');
      alert('Error: No hay usuario pendiente para establecer');
    }
  };

  // Placeholder for the actual pin verification logic if needed in the future
  // For now, it's not directly used but kept for potential expansion.
  const handlePinVerified = () => {
    console.log('PIN verified, proceed to user menu');
    // This function might be used if PinVerificationModal triggers a broader event
  };

  const handlePinModalClose = () => {
    console.log('Closing PIN modal');
    setShowPinModal(false);
    setPendingUser(null);
  };

  const handleUserNavigation = (destination: any) => {
    // If destination is a string, treat it as a screen name
    if (typeof destination === 'string') {
      setCurrentView(destination as ViewType); // Changed from setCurrentScreen to setCurrentView
    }
    // If destination is an object with a 'screen' property, use that
    else if (typeof destination === 'object' && destination !== null && 'screen' in destination) {
      setCurrentView(destination.screen as ViewType); // Changed from setCurrentScreen to setCurrentView
    } else {
      console.log('Unknown destination:', destination);
    }
  };

  const handleBackToMenu = () => {
    setCurrentView('user-menu'); // Changed from setCurrentScreen to setCurrentView
    // Force a re-render by updating the key or triggering a state change
    // The UserMenu will auto-refresh when it mounts
  };

  const handleBackToUserSelect = () => {
    setCurrentUser(null);
    setCurrentView('user-select'); // Changed from setCurrentScreen to setCurrentView
  };

  const handleBackToAdmin = () => {
    setCurrentView('admin-dashboard'); // Changed from setCurrentScreen to setCurrentView
  };

  const handleUserSettings = () => {
    setCurrentView('settings'); // Changed from setCurrentScreen to setCurrentView
  };

  const handleUserLogout = () => {
    setCurrentUser(null);
    setCurrentView('landing'); // Changed from 'user-select' to 'landing' and setCurrentScreen to setCurrentView
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    localStorage.removeItem('adminId'); // Limpiar el ID del administrador
    setAdminUser(null); // Clear admin user state
    setCurrentView('municipality-select'); // Changed from 'landing' to 'municipality-select' and setCurrentScreen to setCurrentView
  };

  const handleCreateUser = () => {
    setShowCreateUserModal(true);
  };

  const handleConfirmCreateUser = async (userData: {
    name: string;
    email: string;
    phone: string;
    photo: string;
    familyConsent: boolean;
    municipalConsent: boolean;
    pin?: string; // Added pin to user data
  }) => {
    console.log('Creating user:', userData);

    // Get adminId from local storage
    const adminId = localStorage.getItem('adminId');
    if (!adminId) {
      alert('Error: No se pudo obtener el ID del administrador.');
      return;
    }

    // Get municipalityId from local storage
    const municipalityId = localStorage.getItem('municipalityId');
    if (!municipalityId) {
      alert('Error: No se pudo obtener el ID del municipio.');
      return;
    }

    try {
      if (!adminToken) {
        alert('Error: No hay token de administrador');
        return;
      }

      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: userData.name,
          email: userData.email || null,
          photo: userData.photo || null, // Asegurar que la foto se incluye
          familyConsent: userData.familyConsent,
          municipalConsent: userData.municipalConsent,
          pin: userData.pin || null, // Include pin in the request body
          adminId: adminId, // Include adminId in the request body
          municipalityId: municipalityId // Include municipalityId in the request body
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al crear usuario');
      }

      const newUser = await response.json();
      alert(`Usuario "${newUser.name}" creado exitosamente`);

      // Recargar la lista de usuarios
      if (currentView === 'admin-dashboard' && dashboardRef.current) { // Changed from currentScreen to currentView
        dashboardRef.current.refreshUsers();
      }

      // Close modal
      setShowCreateUserModal(false);
    } catch (error: any) {
      console.error('Error creating user:', error);
      alert(`Error al crear usuario: ${error.message}`);
    } finally {
       if (currentView !== 'admin-dashboard' || !dashboardRef.current?.refreshUsers) { // Changed from currentScreen to currentView
         setShowCreateUserModal(false);
       }
    }
  };

  const handleAdminSelectUser = (userId: string) => {
    console.log('🔍 Admin selecting user profile for userId:', userId);
    return handleUserSelection(userId);
  };

  // Handler for selecting game categories
  const handleGameCategorySelection = (category: string) => {
    switch (category) {
      case 'memory':
        setCurrentView('memory-games-menu'); // Changed from setCurrentScreen to setCurrentView
        break;
      case 'other':
        setCurrentView('other-games-menu'); // Changed from setCurrentScreen to setCurrentView
        break;
      default:
        alert('Esta categoría estará disponible próximamente');
    }
  };

  // Handler for selecting memory games
  const handleMemoryGameSelection = (gameType: string) => {
    switch (gameType) {
      case 'card-pairs':
        setCurrentView('memory-game');
        break;
      case 'number-sequence':
        setCurrentView('number-sequence-game');
        break;
      case 'pattern-memory':
        setCurrentView('pattern-memory-game');
        break;
      case 'visual-memory':
        setCurrentView('visual-memory-game');
        break;
      default:
        break;
    }
  };

  // Handler for selecting other games
  const handleOtherGameSelection = (gameType: string) => {
    switch (gameType) {
      case 'sudoku':
        setCurrentView('sudoku-game'); // Changed from setCurrentScreen to setCurrentView
        break;
      case 'puzzle':
        setCurrentView('puzzle-game'); // Changed from setCurrentScreen to setCurrentView
        break;
      case 'math':
        setCurrentView('math-game'); // Changed from setCurrentScreen to setCurrentView
        break;
      default:
        alert('Este juego estará disponible próximamente');
    }
  };


  // Función de renderizado principal con switch
  const renderView = () => {
    switch (currentView) {
      case 'welcome-landing': // Página de bienvenida a Valle de Matamoros
        return renderLandingPage();

      case 'landing': // Landing page for the selected municipality
        return selectedMunicipalityId ? (
          <Landing
            key={`landing-${selectedMunicipalityId}-${Date.now()}`}
            municipalityName="Valle de Matamoros"
            imageUrl="/Valle de Matamoros.jpg"
            onAnyClick={() => {
              setSelectedMunicipalityId('valle-de-matamoros-default');
              localStorage.setItem('municipalityId', 'valle-de-matamoros-default');
              setCurrentView('main-select');
            }}
          />
        ) : renderLandingPage();

      case 'main-select':
        return renderMainSelect();

      case 'admin-login':
        return (
          <AdminLogin
            onLoginSuccess={handleAdminLoginSuccess}
            onBack={() => setCurrentView('main-select')}
            municipalityId={selectedMunicipalityId}
          />
        );

      case 'admin-dashboard':
        return (
          <AdminDashboard
            ref={dashboardRef}
            onSelectUser={handleAdminSelectUser}
            onCreateUser={handleCreateUser}
            onLogout={handleAdminLogout}
            adminToken={adminToken ?? undefined}
          />
        );

      case 'support-login': // New case for support login
        return (
          <SupportLogin
            onLoginSuccess={(supportData) => {
              setSupportUser(supportData);
              setCurrentView('support-dashboard'); // Changed from setCurrentView
            }}
            onBack={() => setCurrentView('landing')} // Changed from setCurrentView
          />
        );

      case 'support-dashboard': // New case for support dashboard
        return (
          <SupportDashboard
            supportData={supportUser}
            onLogout={() => {
              setSupportUser(null);
              setCurrentView('landing'); // Changed from setCurrentView
            }}
          />
        );

      case 'user-select':
        return (
          <UserSelect
            onSelectUser={handleUserSelect} // This is for navigating to user-menu
            onBackToMain={() => setCurrentView('landing')} // Changed from onBackToAdmin to onBackToMain and setCurrentScreen to setCurrentView
            adminToken={adminToken ?? undefined}
            municipalityId={selectedMunicipalityId ?? undefined} // Pass municipalityId for filtering
          />
        );

      case 'user-menu':
        return currentUser ? (
          <UserMenu
            userName={currentUser.name || ''}
            userPhoto={currentUser.photo}
            userId={currentUser.id} // Ensure currentUser is not null here
            onNavigate={handleUserNavigation}
            onLogout={handleUserLogout}
            onSettings={handleUserSettings} // Added handler for settings navigation
          />
        ) : null;

      case 'reminders':
        return currentUser ? (
          <RemindersView onBack={handleBackToMenu} userId={currentUser.id} />
        ) : null;

      case 'gallery': // Changed from 'memories' to 'gallery'
        return currentUser ? (
          <GalleryView onBack={handleBackToMenu} userId={currentUser.id} />
        ) : null;

      case 'chat': // Changed from 'assistant' to 'chat'
        return currentUser ? (
          <ChatAssistant onBack={handleBackToMenu} userId={currentUser.id} />
        ) : null;

      case 'metrics':
        return currentUser ? (
          <MetricsView onBack={handleBackToMenu} userId={currentUser.id} />
        ) : null;

      case 'settings':
        return currentUser ? (
          <UserSettings
            onBack={() => setCurrentView('user-menu')} // Changed to navigate back to user-menu and setCurrentScreen to setCurrentView
            userName={currentUser?.name || ''}
            userId={currentUser?.id || ''}
            adminToken={adminToken}
          />
        ) : null;

      case 'support-messages':
        return currentUser ? (
          <SupportMessages
            onBack={handleBackToMenu}
            userId={currentUser.id}
          />
        ) : null;

      case 'games-menu':
        return currentUser ? (
          <GamesMenu
            userName={currentUser.name}
            userId={currentUser.id}
            onSelectCategory={handleGameCategorySelection}
            onNavigate={handleUserNavigation}
          />
        ) : null;

      case 'memory-games-menu': // New case for memory games
        return currentUser ? (
          <MemoryGamesMenu onBack={() => setCurrentView('games-menu')} onSelectGame={handleMemoryGameSelection} /> // Changed from setCurrentScreen to setCurrentView
        ) : null;

      case 'memory-game': // Existing memory game (card pairs)
        return currentUser ? (
          <MemoryGame onBack={() => setCurrentView('memory-games-menu')} userId={currentUser.id} /> // Changed from setCurrentScreen to setCurrentView
        ) : null;

      case 'number-sequence-game': // Number sequence memory game
        return currentUser ? (
          <NumberSequenceGame onBack={() => setCurrentView('memory-games-menu')} userId={currentUser.id} /> // Changed from setCurrentScreen to setCurrentView
        ) : null;

      case 'pattern-memory-game': // Pattern memory game
        return currentUser ? (
          <PatternMemoryGame onBack={() => setCurrentView('memory-games-menu')} userId={currentUser.id} /> // Changed from setCurrentScreen to setCurrentView
        ) : null;

      case 'visual-memory-game': // Visual memory game
        return currentUser ? (
          <VisualMemoryGame onBack={() => setCurrentView('memory-games-menu')} userId={currentUser.id} /> // Changed from setCurrentScreen to setCurrentView
        ) : null;

      case 'other-games-menu': // New case for other games
        return currentUser ? (
          <OtherGamesMenu onBack={() => setCurrentView('games-menu')} onSelectGame={handleOtherGameSelection} /> // Changed from setCurrentScreen to setCurrentView
        ) : null;

      case 'sudoku-game': // Sudoku game
        return currentUser ? (
          <SudokuGame onBack={() => setCurrentView('other-games-menu')} userId={currentUser.id} /> // Changed from setCurrentScreen to setCurrentView
        ) : null;

      case 'puzzle-game': // Puzzle game
        return currentUser ? (
          <PuzzleGame onBack={() => setCurrentView('other-games-menu')} userId={currentUser.id} /> // Changed from setCurrentScreen to setCurrentView
        ) : null;

      case 'math-game': // Math game
        return currentUser ? (
          <MathGame onBack={() => setCurrentView('other-games-menu')} userId={currentUser.id} /> // Changed from setCurrentScreen to setCurrentView
        ) : null;

      default:
        // If no municipality is selected, go to welcome-landing
        if (!selectedMunicipalityId) {
          return <MunicipalitySelect onSelectMunicipality={handleMunicipalitySelect} />;
        }
        // Fallback to the main landing page if municipality is selected but currentView is unknown
        return renderMainSelect();
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col"> {/* Added flex and flex-col */}
      {/* Main Content */}
      <main className="relative flex-grow"> {/* Added flex-grow to main */}
        {renderView()}
      </main>

      {/* Create User Modal */}
      <CreateUserModal
        open={showCreateUserModal}
        onClose={() => setShowCreateUserModal(false)}
        onCreateUser={handleConfirmCreateUser}
      />

      {/* Pin Verification Modal */}
      <PinVerificationModal
        open={showPinModal}
        onClose={() => {
          console.log('🚪 PIN modal closed by user');
          setShowPinModal(false);
          setPendingUser(null);
        }}
        onSuccess={handlePinSuccess}
        userId={pendingUser?.id || ''}
        userName={pendingUser?.name || ''}
      />
    </div>
  );
}