// Fix: Corrected the import statement to properly destructure named imports from React.
import React, { createContext, useState, useEffect, ReactNode } from 'react';

interface SubscriptionContextType {
  isPremium: boolean;
  subscribe: () => void;
}

export const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export const SubscriptionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isPremium, setIsPremium] = useState<boolean>(() => {
    // Initialize state from localStorage
    return localStorage.getItem('isPremium') === 'true';
  });

  useEffect(() => {
    // Listen for changes in other tabs
    const handleStorageChange = () => {
      setIsPremium(localStorage.getItem('isPremium') === 'true');
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const subscribe = () => {
    localStorage.setItem('isPremium', 'true');
    setIsPremium(true);
  };

  return (
    <SubscriptionContext.Provider value={{ isPremium, subscribe }}>
      {children}
    </SubscriptionContext.Provider>
  );
};