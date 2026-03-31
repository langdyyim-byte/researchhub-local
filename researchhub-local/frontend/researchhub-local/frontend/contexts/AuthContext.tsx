import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { User, getTokenFromStorage, saveTokenToStorage, removeTokenFromStorage, decodeToken } from '../authService';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
  updateProfile: (profile_image: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  showWelcome: boolean;
  hideWelcome: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);

  // Check for existing token on mount
  useEffect(() => {
    const savedToken = getTokenFromStorage();
    if (savedToken) {
      const decoded = decodeToken(savedToken);
      if (decoded) {
        setToken(savedToken);
        setUser(decoded);
      } else {
        removeTokenFromStorage();
      }
    }
    setIsLoading(false);
  }, []);

  // Auto logout after 10 minutes of inactivity
  useEffect(() => {
    if (!user) return;

    const TIMEOUT_DURATION = 10 * 60 * 1000; // 10 minutes in milliseconds
    let timeoutId: NodeJS.Timeout;

    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        // Auto logout
        removeTokenFromStorage();
        setToken(null);
        setUser(null);
        console.log('Auto logged out due to inactivity');
      }, TIMEOUT_DURATION);
    };

    // Events that indicate user activity
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];

    // Add event listeners for user activity
    events.forEach(event => {
      document.addEventListener(event, resetTimer, true);
    });

    // Start the timer
    resetTimer();

    // Cleanup
    return () => {
      clearTimeout(timeoutId);
      events.forEach(event => {
        document.removeEventListener(event, resetTimer, true);
      });
    };
  }, [user]);

  // Check for approved password change requests and auto-logout
  useEffect(() => {
    if (!user || user.role === 'admin') return; // Only for regular users

    const checkPasswordChangeStatus = async () => {
      try {
        const { getUserPasswordChangeRequests } = await import('../authService');
        const requests = await getUserPasswordChangeRequests();
        
        // Check if there's a recently approved request (within last 5 seconds)
        const recentlyApproved = requests.find(req => 
          req.status === 'approved' && 
          req.processedAt && 
          Date.now() - req.processedAt < 5000
        );

        if (recentlyApproved) {
          alert('Your password has been changed by the administrator. Please login again with your new password.');
          logout();
        }
      } catch (error) {
        console.error('Failed to check password change status:', error);
      }
    };

    // Check every 3 seconds for password changes
    const intervalId = setInterval(checkPasswordChangeStatus, 3000);

    return () => clearInterval(intervalId);
  }, [user]);

  const login = async (email: string, password: string) => {
    const { loginUser } = await import('../authService');
    const response = await loginUser(email, password);
    saveTokenToStorage(response.token);
    setToken(response.token);
    setUser(response.user);
    setShowWelcome(true); // Show welcome popup after successful login
  };

  const register = async (email: string, password: string) => {
    const { registerUser } = await import('../authService');
    const response = await registerUser(email, password);
    saveTokenToStorage(response.token);
    setToken(response.token);
    setUser(response.user);
    setShowWelcome(true); // Show welcome popup after successful registration
  };

  const logout = () => {
    removeTokenFromStorage();
    setToken(null);
    setUser(null);
  };

  const updateProfile = async (profile_image: string) => {
    const { updateUserProfile } = await import('../authService');
    await updateUserProfile(profile_image);
    if (user) {
      setUser({ ...user, profile_image });
    }
  };

  const refreshUser = async () => {
    const { getUserProfile } = await import('../authService');
    const userData = await getUserProfile();
    setUser(userData);
  };

  const hideWelcome = () => {
    setShowWelcome(false);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, isLoading, updateProfile, refreshUser, showWelcome, hideWelcome }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
