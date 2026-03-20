import React from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Calendar, Clock, MapPin, Users, ChevronRight, Ticket } from "lucide-react";
import { useListShows } from "@workspace/api-client-react";

export default function Home() {
  const { data, isLoading, error } = useListShows();

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative rounded-3xl overflow-hidden shadow-2xl shadow-primary/10 border border-white/20">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/90 to-accent/90 mix-blend-multiply z-10" />
        <img 
          src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
          alt="Hero background" 
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="relative z-20 px-8 py-20 sm:px-16 sm:py-32 flex flex-col items-center text-center text-white">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-6"
          >
            <Ticket className="w-4 h-4 text-white" />
            <span className="text-sm font-medium tracking-wide">Premium Booking Experience</span>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-display font-bold tracking-tight mb-6 max-w-4xl"
          >
            Find your next great <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-200 to-white">adventure.</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg sm:text-xl text-blue-100 max-w-2xl"
          >
            Discover exclusive trips, shows, and appointments. Reserve your seats instantly with real-time availability.
          </motion.p>
        </div>
      </section>

      {/* Shows Listing */}
      <section>
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-display font-bold text-foreground">Available Experiences</h2>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-64 rounded-3xl bg-secondary/50 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center bg-destructive/5 rounded-3xl border border-destructive/20">
            <p className="text-destructive font-medium">Failed to load experiences. Please try again.</p>
          </div>
        ) : data?.shows.length === 0 ? (
          <div className="p-16 text-center bg-secondary/30 rounded-3xl border border-border flex flex-col items-center justify-center">
            <Ticket className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-xl font-bold text-foreground mb-2">No shows available</h3>
            <p className="text-muted-foreground">Check back later for new experiences.</p>
          </div>
        ) : (
          <motion.div 
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {data?.shows.map((show) => {
              const date = new Date(show.startTime);
              const isSoldOut = show.availableSeats === 0;

              return (
                <motion.div key={show.id} variants={item}>
                  <Link href={`/booking/${show.id}`} className="block h-full">
                    <div className="group h-full bg-card p-6 rounded-3xl border border-border shadow-lg shadow-black/5 hover:shadow-xl hover:shadow-primary/10 hover:border-primary/20 transition-all duration-300 flex flex-col relative overflow-hidden">
                      {/* Hover Gradient */}
                      <div className="absolute inset-0 bg-gradient-to-br from-primary/0 to-accent/0 group-hover:from-primary/5 group-hover:to-accent/5 transition-colors duration-500" />
                      
                      <div className="flex-1 relative z-10">
                        <div className="flex justify-between items-start mb-4">
                          <div className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-lg ${isSoldOut ? 'bg-destructive/10 text-destructive' : 'bg-green-100 text-green-700'}`}>
                            {isSoldOut ? 'Sold Out' : 'Available'}
                          </div>
                          <div className="flex items-center gap-1.5 text-muted-foreground bg-secondary px-2.5 py-1 rounded-lg text-sm font-medium">
                            <Users className="w-4 h-4" />
                            <span>{show.availableSeats} left</span>
                          </div>
                        </div>
                        
                        <h3 className="text-xl font-bold text-foreground mb-4 group-hover:text-primary transition-colors line-clamp-2">
                          {show.name}
                        </h3>
                        
                        <div className="space-y-3">
                          <div className="flex items-center text-muted-foreground text-sm font-medium">
                            <Calendar className="w-4 h-4 mr-3 text-primary/70" />
                            {format(date, 'EEEE, MMM do, yyyy')}
                          </div>
                          <div className="flex items-center text-muted-foreground text-sm font-medium">
                            <Clock className="w-4 h-4 mr-3 text-primary/70" />
                            {format(date, 'h:mm a')}
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-8 pt-4 border-t border-border/60 flex items-center justify-between relative z-10">
                        <span className="text-sm font-semibold text-foreground/70">View Details</span>
                        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                          <ChevronRight className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </section>
    </div>
  );
}
