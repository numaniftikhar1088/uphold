import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import authService, { setAuthToken } from '../services/authService';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('uphold_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('uphold_token'));
  const [tradeUpdate, setTradeUpdate] = useState(null);
  const socketRef = useRef(null);

  // Persist auth state
  useEffect(() => {
    if (token) {
      localStorage.setItem('uphold_token', token);
      setAuthToken(token);
    } else {
      localStorage.removeItem('uphold_token');
      setAuthToken(null);
    }
    if (user) {
      localStorage.setItem('uphold_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('uphold_user');
    }
  }, [user, token]);

  // Single socket connection for the logged-in user — listens for balance updates
  useEffect(() => {
    if (!user || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    const socket = io(SOCKET_URL, {
      auth: { token, role: user.role, name: user.name },
    });
    socketRef.current = socket;

    socket.on('balance_update', ({ balance, trade }) => {
      setUser((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, balance };
        localStorage.setItem('uphold_user', JSON.stringify(updated));
        return updated;
      });
      if (trade) setTradeUpdate(trade);
    });

    socket.on('connect_error', (err) => {
      console.warn('Balance socket error:', err.message);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user?.id, token]); // eslint-disable-line react-hooks/exhaustive-deps

  const login = async (credentials) => {
    const response = await authService.login(credentials);
    setUser(response.user);
    setToken(response.token);
    return response;
  };

  const register = async (payload) => {
    const response = await authService.register(payload);
    setUser(response.user);
    setToken(response.token);
    return response;
  };

  const updateUser = (updatedUser) => setUser(updatedUser);

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('uphold_user');
    localStorage.removeItem('uphold_token');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, updateUser, tradeUpdate }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
};
