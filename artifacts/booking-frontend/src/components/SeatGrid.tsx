import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface SeatGridProps {
  totalSeats: number;
  availableSeats: number;
  selectedSeats: number;
  onSeatSelect: (count: number) => void;
}

export function SeatGrid({ totalSeats, availableSeats, selectedSeats, onSeatSelect }: SeatGridProps) {
  // Calculate how many seats are booked
  const bookedCount = totalSeats - availableSeats;

  // We'll maintain a local array of selected specific indices just for visual flair,
  // but report the total count back up to the parent.
  const [selectedIndices, setSelectedIndices] = React.useState<number[]>([]);

  // If availableSeats changes externally and we selected too many, trim it.
  React.useEffect(() => {
    if (selectedSeats > availableSeats) {
      onSeatSelect(availableSeats);
      setSelectedIndices(prev => prev.slice(0, availableSeats));
    }
  }, [availableSeats, selectedSeats, onSeatSelect]);

  const toggleSeat = (index: number) => {
    const isCurrentlySelected = selectedIndices.includes(index);
    let newIndices = [...selectedIndices];
    
    if (isCurrentlySelected) {
      newIndices = newIndices.filter(i => i !== index);
    } else {
      // Allow selecting up to availableSeats (no hard cap other than availability, 
      // but let's say max 10 at a time for practical UI limits, though API doesn't restrict)
      if (newIndices.length >= Math.min(10, availableSeats)) {
        // Drop the oldest selection to act like a rotating buffer
        newIndices.shift();
      }
      newIndices.push(index);
    }
    
    setSelectedIndices(newIndices);
    onSeatSelect(newIndices.length);
  };

  // Generate seats
  const seats = Array.from({ length: totalSeats }).map((_, i) => {
    const isBooked = i < bookedCount;
    const isSelected = selectedIndices.includes(i);
    
    return (
      <motion.button
        key={i}
        whileHover={!isBooked ? { scale: 1.1 } : {}}
        whileTap={!isBooked ? { scale: 0.95 } : {}}
        onClick={() => !isBooked && toggleSeat(i)}
        disabled={isBooked}
        className={cn(
          "w-10 h-10 sm:w-12 sm:h-12 rounded-t-xl rounded-b-md shadow-sm transition-colors duration-200 flex items-center justify-center font-medium text-xs sm:text-sm",
          isBooked && "bg-gray-200 text-gray-400 cursor-not-allowed shadow-none border border-gray-300/50",
          !isBooked && !isSelected && "bg-white border-2 border-primary/20 text-primary hover:border-primary/50 hover:bg-primary/5",
          isSelected && "bg-primary border-2 border-primary text-white shadow-primary/40 shadow-md"
        )}
        aria-label={isBooked ? "Seat booked" : isSelected ? "Seat selected" : "Seat available"}
      >
        {i + 1}
      </motion.button>
    );
  });

  return (
    <div className="w-full">
      <div className="flex items-center justify-center gap-6 mb-8 p-4 bg-secondary/50 rounded-2xl border border-border/50">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-t-md rounded-b-sm bg-gray-200 border border-gray-300/50" />
          <span className="text-sm font-medium text-muted-foreground">Booked</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-t-md rounded-b-sm bg-white border-2 border-primary/20" />
          <span className="text-sm font-medium text-muted-foreground">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-t-md rounded-b-sm bg-primary border-2 border-primary" />
          <span className="text-sm font-medium text-foreground">Selected</span>
        </div>
      </div>
      
      <div className="bg-white p-6 sm:p-10 rounded-3xl border border-border/60 shadow-xl shadow-black/5">
        <div className="w-3/4 max-w-sm h-12 bg-gradient-to-b from-gray-200 to-transparent mx-auto rounded-t-3xl mb-12 flex items-center justify-center border-t-4 border-gray-300">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Front / Screen</span>
        </div>
        
        <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-3 sm:gap-4 justify-items-center">
          {seats}
        </div>
      </div>
    </div>
  );
}
