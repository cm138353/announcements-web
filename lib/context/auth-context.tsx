"use client";

import { createContext, useContext, type ReactNode } from "react";

interface AuthContextValue {
  user: string | null;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
  initialUser?: string | null;
}

/**
 * Provides authentication state to client components.
 * Accepts an initialUser prop passed down from a Server Component
 * (decoded from the session cookie on the server).
 */
export function AuthProvider({ children, initialUser = null }: AuthProviderProps) {
  const value: AuthContextValue = {
    user: initialUser,
    isAuthenticated: initialUser !== null,
  };

  return <AuthContext value={value}>{children}</AuthContext>;
}

/**
 * Hook to access the current auth context.
 * Must be used within an AuthProvider.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
