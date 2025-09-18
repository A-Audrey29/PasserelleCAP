import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

// Define User type based on API response
interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'SUIVI_PROJETS' | 'EMETTEUR' | 'RELATIONS_EVS' | 'EVS_CS' | 'CD'; // Assuming these roles
  structure?: string;
  phone?: string;
  orgId?: string;
  // Add other user properties if they exist in the API response
}

// Define the shape of the AuthContext value
interface AuthContextType {
  user: { user: User } | null; // The API returns { user: User }
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (role: User['role']) => boolean;
  hasAnyRole: (roles: User['role'][]) => boolean;
  isLoginPending: boolean;
  isLogoutPending: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isInitialized, setIsInitialized] = useState(false);
  const queryClient = useQueryClient();

  // Query to check if user is authenticated
  const { data: userResponse, isLoading, error } = useQuery<{ user: User } | null>({
    queryKey: ['/api/auth/me'],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
    queryFn: async () => {
      try {
        const response = await fetch('/api/auth/me', {
          credentials: 'include'
        });
        if (response.status === 401) {
          return null; // User not authenticated
        }
        if (!response.ok) {
          throw new Error(`Error: ${response.status}`);
        }
        return await response.json();
      } catch (error) {
        return null; // Return null on any error
      }
    },
    onSettled: () => {
      setIsInitialized(true);
    }
  });

  // Login mutation
  const loginMutation = useMutation<any, Error, { email: string; password: string }>({
    mutationFn: async ({ email, password }) => {
      const response = await apiRequest('POST', '/api/auth/login', {
        email,
        password
      });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['/api/auth/me'], data);
      queryClient.invalidateQueries();
    }
  });

  // Logout mutation
  const logoutMutation = useMutation<any, Error, void>({
    mutationFn: async () => {
      await apiRequest('POST', '/api/auth/logout');
    },
    onSuccess: () => {
      queryClient.setQueryData(['/api/auth/me'], null);
      queryClient.clear();
    }
  });

  const login = async (email: string, password: string) => {
    try {
      await loginMutation.mutateAsync({ email, password });
    } catch (error: any) {
      throw new Error(error.message || 'Erreur de connexion');
    }
  };

  const logout = async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch (error) {
      // Even if logout fails on server, clear local state
      queryClient.setQueryData(['/api/auth/me'], null);
      queryClient.clear();
    }
  };

  const isAuthenticated = !isLoading && !!userResponse?.user;

  const hasRole = (role: User['role']) => {
    return userResponse?.user?.role === role;
  };

  const hasAnyRole = (roles: User['role'][]) => {
    return roles.includes(userResponse?.user?.role as User['role']);
  };

  const value: AuthContextType = {
    user: userResponse,
    isAuthenticated,
    isLoading: isLoading,
    login,
    logout,
    hasRole,
    hasAnyRole,
    isLoginPending: loginMutation.isPending,
    isLogoutPending: logoutMutation.isPending
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
