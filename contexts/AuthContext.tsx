
import React, { createContext, useState, useEffect, ReactNode } from 'react';

// Simplified user type for this example
interface User {
  username: string;
  email: string;
}

interface AuthContextType {
  currentUser: User | null;
  login: (email: string, pass: string) => Promise<boolean>;
  register: (username: string, email: string, pass: string) => Promise<boolean>;
  logout: () => void;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for a logged-in user in session storage on initial load
    const loggedInUser = sessionStorage.getItem('currentUser');
    if (loggedInUser) {
      setCurrentUser(JSON.parse(loggedInUser));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, pass: string): Promise<boolean> => {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    // NOTE: In a real app, passwords would be hashed and verified on a server.
    const user = users.find((u: any) => u.email === email && u.password === pass);
    if (user) {
      const userData = { username: user.username, email: user.email };
      setCurrentUser(userData);
      sessionStorage.setItem('currentUser', JSON.stringify(userData));
      return true;
    }
    return false;
  };

  const register = async (username: string, email: string, pass: string): Promise<boolean> => {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    if (users.some((u: any) => u.email === email)) {
      return false; // User already exists
    }
    // NOTE: In a real app, passwords would be hashed before storing.
    const newUser = { username, email, password: pass };
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    
    // Automatically log in the new user
    const userData = { username: newUser.username, email: newUser.email };
    setCurrentUser(userData);
    sessionStorage.setItem('currentUser', JSON.stringify(userData));

    return true;
  };

  const logout = () => {
    setCurrentUser(null);
    sessionStorage.removeItem('currentUser');
  };
  
  const value = { currentUser, login, register, logout, loading };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};