import React from "react";
import { Link, useRoute } from "wouter";
import { motion } from "framer-motion";
import { Ticket, LayoutDashboard, Shield, Users, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

export function Layout({ children }: { children: React.ReactNode }) {
  const { isAdmin, logout, role } = useAuth();
  const [isActiveAdmin] = useRoute("/admin");

  return (
    <div className="min-h-screen flex flex-col bg-background relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-accent/5 blur-[120px] pointer-events-none" />

      <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-background/70 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 shadow-sm shadow-black/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-8">
            {/* Logo — links to correct home based on role */}
            <Link href={isAdmin ? "/admin" : "/"} className="flex items-center gap-3 group">
              <div className="relative flex items-center justify-center w-12 h-12 bg-gradient-to-tr from-primary to-accent rounded-xl shadow-lg shadow-primary/25 group-hover:shadow-primary/40 group-hover:scale-105 transition-all duration-300">
                <img
                  src={`${import.meta.env.BASE_URL}images/logo.png`}
                  alt="BookIt Logo"
                  className="w-8 h-8 object-contain drop-shadow-md invert"
                />
              </div>
              <span className="font-display font-bold text-2xl tracking-tight text-foreground">
                Book<span className="text-primary">It</span>
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {isAdmin ? (
                <NavLink href="/admin" active={isActiveAdmin}>
                  <LayoutDashboard className="w-4 h-4 mr-2" />
                  Dashboard
                </NavLink>
              ) : (
                <NavLink href="/" active={!isActiveAdmin}>Browse Shows</NavLink>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {/* Role badge */}
            <div
              className={cn(
                "hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border",
                isAdmin
                  ? "bg-foreground/5 border-foreground/15 text-foreground"
                  : "bg-primary/8 border-primary/20 text-primary"
              )}
            >
              {isAdmin ? <Shield className="w-4 h-4" /> : <Users className="w-4 h-4" />}
              <span>{isAdmin ? "Admin" : "User"}</span>
            </div>

            {/* Sign out / switch role */}
            <button
              onClick={logout}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium text-muted-foreground border border-border/60 hover:bg-secondary hover:text-foreground transition-all duration-200"
              title="Switch role"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Switch Role</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      </main>

      <footer className="w-full border-t border-border/50 bg-white/50 backdrop-blur-sm py-8 mt-auto relative z-10">
        <div className="max-w-7xl mx-auto px-4 text-center text-muted-foreground text-sm flex items-center justify-center gap-2">
          <Ticket className="w-4 h-4 opacity-50" />
          <span>© {new Date().getFullYear()} BookIt Inc. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 flex items-center",
        active
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
      )}
    >
      {children}
    </Link>
  );
}
