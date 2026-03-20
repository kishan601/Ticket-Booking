import { motion } from "framer-motion";
import { Ticket, Users, Shield } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import type { Role } from "@/lib/auth-context";

export default function RoleSelect() {
  const { selectRole } = useAuth();

  const handleSelect = (role: Role) => {
    selectRole(role);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background relative overflow-hidden">
      {/* Background glows */}
      <div className="absolute top-[-15%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/8 blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[50%] h-[50%] rounded-full bg-accent/8 blur-[140px] pointer-events-none" />

      <div className="flex-1 flex flex-col items-center justify-center px-4 py-16 relative z-10">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center gap-3 mb-16"
        >
          <div className="flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-primary to-accent rounded-2xl shadow-xl shadow-primary/30">
            <Ticket className="w-8 h-8 text-white" />
          </div>
          <span className="font-bold text-3xl tracking-tight text-foreground">
            Book<span className="text-primary">It</span>
          </span>
        </motion.div>

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground mb-4 leading-tight">
            How would you like to continue?
          </h1>
          <p className="text-muted-foreground text-lg max-w-md mx-auto">
            Choose your role to access the right experience for you.
          </p>
        </motion.div>

        {/* Role Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-2xl">
          {/* User Card */}
          <motion.button
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            whileHover={{ y: -4, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleSelect("user")}
            className="group relative flex flex-col items-center gap-6 bg-card border-2 border-border hover:border-primary/40 rounded-3xl p-10 shadow-lg shadow-black/5 hover:shadow-xl hover:shadow-primary/10 transition-all duration-300 text-left cursor-pointer overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/0 to-primary/0 group-hover:from-primary/5 group-hover:to-accent/5 transition-all duration-500 rounded-3xl" />

            <div className="relative w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/15 transition-colors duration-300">
              <Users className="w-10 h-10 text-primary" />
            </div>

            <div className="relative text-center">
              <h2 className="text-2xl font-bold text-foreground mb-2">
                I'm a User
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Browse shows, bus trips, and appointments. Select seats and book instantly.
              </p>
            </div>

            <div className="relative w-full mt-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-md shadow-primary/25 group-hover:shadow-lg group-hover:shadow-primary/30 transition-all duration-300">
              Enter as User →
            </div>
          </motion.button>

          {/* Admin Card */}
          <motion.button
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            whileHover={{ y: -4, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleSelect("admin")}
            className="group relative flex flex-col items-center gap-6 bg-card border-2 border-border hover:border-foreground/30 rounded-3xl p-10 shadow-lg shadow-black/5 hover:shadow-xl hover:shadow-black/10 transition-all duration-300 text-left cursor-pointer overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-foreground/0 to-foreground/0 group-hover:from-foreground/3 group-hover:to-foreground/5 transition-all duration-500 rounded-3xl" />

            <div className="relative w-20 h-20 rounded-2xl bg-foreground/8 flex items-center justify-center group-hover:bg-foreground/12 transition-colors duration-300">
              <Shield className="w-10 h-10 text-foreground" />
            </div>

            <div className="relative text-center">
              <h2 className="text-2xl font-bold text-foreground mb-2">
                I'm an Admin
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Create and manage shows, trips, and slots. Monitor seat availability across all events.
              </p>
            </div>

            <div className="relative w-full mt-2 px-6 py-3 rounded-xl bg-foreground text-background font-bold text-sm shadow-md shadow-black/15 group-hover:shadow-lg group-hover:shadow-black/20 transition-all duration-300">
              Enter as Admin →
            </div>
          </motion.button>
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-10 text-xs text-muted-foreground/60"
        >
          No login required — this is a demo environment.
        </motion.p>
      </div>

      <footer className="w-full border-t border-border/50 py-6 relative z-10">
        <div className="max-w-7xl mx-auto px-4 text-center text-muted-foreground text-sm flex items-center justify-center gap-2">
          <Ticket className="w-4 h-4 opacity-40" />
          <span>© {new Date().getFullYear()} BookIt Inc. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
