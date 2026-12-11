import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

export interface DriverProfile {
  id: string;
  userId: string;
  vehicleMake: string;
  vehicleModel: string;
  plateNumber: string;
  licenseNumber: string;
  isOnline: boolean;
  currentLat: number;
  currentLng: number;
  ratingAvg: number;
  totalRides: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'rider' | 'driver';
  phone?: string;
  driverProfile?: DriverProfile | null;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: any) => Promise<void>;
  logout: () => void;
  updateDriverStatus: (isOnline: boolean, lat?: number, lng?: number) => Promise<void>;
  loginAsDemoRider: () => Promise<void>;
  loginAsDemoDriver: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('ride_easy_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Configure axios authorization header
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchCurrentUser();
    } else {
      delete axios.defaults.headers.common['Authorization'];
      setUser(null);
      setIsLoading(false);
    }
  }, [token]);

  const fetchCurrentUser = async () => {
    try {
      setIsLoading(true);
      const res = await axios.get('/api/auth/me');
      setUser(res.data.user);
    } catch (error) {
      console.error('Failed to fetch user session:', error);
      logout();
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const res = await axios.post('/api/auth/login', { email, password });
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('ride_easy_token', newToken);
    setToken(newToken);
    setUser(userData);
  };

  const signup = async (data: any) => {
    const res = await axios.post('/api/auth/signup', data);
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('ride_easy_token', newToken);
    setToken(newToken);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('ride_easy_token');
    delete axios.defaults.headers.common['Authorization'];
    setToken(null);
    setUser(null);
  };

  const updateDriverStatus = async (isOnline: boolean, lat?: number, lng?: number) => {
    try {
      const res = await axios.patch('/api/auth/driver-status', { isOnline, lat, lng });
      if (user && res.data.driver) {
        setUser({
          ...user,
          driverProfile: res.data.driver,
        });
      }
    } catch (err) {
      console.error('Failed to update driver status:', err);
    }
  };

  const loginAsDemoRider = async () => {
    await login('rider@example.com', 'password123');
  };

  const loginAsDemoDriver = async () => {
    await login('driver@example.com', 'password123');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        signup,
        logout,
        updateDriverStatus,
        loginAsDemoRider,
        loginAsDemoDriver,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
