import React, { createContext, useContext, useState, ReactNode } from "react";

export type Role = "user" | "admin";

interface AuthContextType {
  role: Role | null;
  isAdmin: boolean;
  selectRole: (role: Role) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);

  const selectRole = (r: Role) => setRole(r);
  const logout = () => setRole(null);

  return (
    <AuthContext.Provider
      value={{ role, isAdmin: role === "admin", selectRole, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
