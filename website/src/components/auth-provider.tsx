import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AuthContext, type AuthContextValue } from "../hooks/auth-context";
import { authService, type AuthUser } from "../services/auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    authService
      .getCurrentUser()
      .then(setUser)
      .finally(() => setIsLoading(false));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      signIn: async (email, password) => {
        setUser(await authService.signIn(email, password));
      },
      signUp: async (input) => {
        setUser(await authService.signUp(input));
      },
      signOut: async () => {
        await authService.signOut();
        setUser(null);
      },
    }),
    [isLoading, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
