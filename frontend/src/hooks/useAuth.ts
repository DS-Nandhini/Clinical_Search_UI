import { useAuthStore } from '@store/authStore';
import type { User } from '@/types';

/**
 * Custom hook for authentication operations
 * Provides access to auth state and actions
 */
export const useAuth = () => {
  const { user, token, isAuthenticated, isLoading, login, logout, setLoading } = useAuthStore();

  /**
   * Handle user login
   */
  const handleLogin = async (userData: User, authToken: string) => {
    setLoading(true);
    try {
      login(userData, authToken);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle user logout
   */
  const handleLogout = () => {
    logout();
  };

  return {
    user,
    token,
    isAuthenticated,
    isLoading,
    login: handleLogin,
    logout: handleLogout,
  };
};
