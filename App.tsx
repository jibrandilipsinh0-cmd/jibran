
import React, { useState, useCallback } from 'react';
import BottomNav from './components/Layout/BottomNav';
import { View } from './types';
import ChatView from './components/Views/ChatView';
import JournalView from './components/Views/JournalView';
import CravingHelperView from './components/Views/CravingHelperView';
import VisualizeView from './components/Views/VisualizeView';
import SOSView from './components/Views/SOSView';
import ImageEditView from './components/Views/ImageEditView';
import AnimateView from './components/Views/AnimateView';
import DashboardView from './components/Views/DashboardView';
import LoginView from './components/Views/LoginView';
import RegisterView from './components/Views/RegisterView';
import NutritionView from './components/Views/NutritionView';
import MusicView from './components/Views/MusicView';
import ExerciseView from './components/Views/ExerciseView';
import LibraryView from './components/Views/LibraryView';
import GameView from './components/Views/GameView';
import { LocalizationProvider } from './contexts/LocalizationContext';
import { SubscriptionProvider } from './contexts/SubscriptionContext';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './hooks/useAuth';


const AppContent: React.FC = () => {
  const { currentUser, loading } = useAuth();
  const [activeView, setActiveView] = useState<View>('dashboard');
  const [authView, setAuthView] = useState<'login' | 'register'>('login');

  const renderView = useCallback(() => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView setActiveView={setActiveView} />;
      case 'chat':
        return <ChatView />;
      case 'journal':
        return <JournalView />;
      case 'nutrition':
        return <NutritionView />;
      case 'music':
        return <MusicView />;
      case 'exercise':
        return <ExerciseView />;
      case 'library':
        return <LibraryView />;
      case 'sos':
        return <SOSView />;
      case 'visualize':
        return <VisualizeView setActiveView={setActiveView} />;
      case 'edit':
        return <ImageEditView setActiveView={setActiveView} />;
      case 'animate':
        return <AnimateView setActiveView={setActiveView} />;
      case 'craving':
        return <CravingHelperView />;
      case 'game':
        return <GameView />;
      default:
        return <DashboardView setActiveView={setActiveView} />;
    }
  }, [activeView]);
  
  if (loading) {
    return (
        <div className="min-h-screen flex items-center justify-center">
            {/* Can add a loading spinner here */}
        </div>
    );
  }

  if (!currentUser) {
    if (authView === 'login') {
      return <LoginView switchToRegister={() => setAuthView('register')} />;
    }
    return <RegisterView switchToLogin={() => setAuthView('login')} />;
  }

  return (
    <div className="min-h-screen text-gray-800 dark:text-gray-200 font-sans flex flex-col">
      <main className="flex-grow pb-24">
        {renderView()}
      </main>
      <BottomNav activeView={activeView} setActiveView={setActiveView} />
    </div>
  );
};


const App: React.FC = () => {
  return (
    <LocalizationProvider>
      <SubscriptionProvider>
        <AuthProvider>
            <AppContent />
        </AuthProvider>
      </SubscriptionProvider>
    </LocalizationProvider>
  );
};

export default App;
