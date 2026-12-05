/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';

interface User {
  id: number;
  email: string;
  role: string;
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(null);

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
  };

  const login = (newToken: string) => {
    setToken(newToken);
    localStorage.setItem('token', newToken);
  };

  useEffect(() => {
    if (token) {
      try {
        const decoded = jwtDecode<{ exp?: number; user_id: number; email: string; role: string }>(token);
        
        // Check if token is expired
        const currentTime = Date.now() / 1000;
        if (decoded.exp && decoded.exp < currentTime) {
          console.log('Token expired, logging out automatically.');
          // eslint-disable-next-line react-hooks/set-state-in-effect
          logout();
          return;
        }

        setUser({
          id: decoded.user_id,
          email: decoded.email,
          role: decoded.role
        });

        // Set up timeout to automatically logout when token expires
        if (decoded.exp) {
          const timeUntilExpiry = (decoded.exp - currentTime) * 1000;
          const timeoutId = setTimeout(() => {
            console.log('Token just expired, logging out.');
            logout();
          }, timeUntilExpiry);
          
          return () => clearTimeout(timeoutId);
        }

      } catch (error) {
        console.error('Invalid token format', error);
        logout();
      }
    } else {
      setUser(null);
    }
  }, [token]);

  return (
    <AuthContext.Provider value={{ token, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
