import React, { useState, useEffect } from "react";
import { useRoute, Link } from "wouter";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { 
  ArrowLeft, Calendar, Clock, MapPin, Ticket, ShieldCheck, 
  Loader2, CheckCircle2, XCircle, AlertCircle
} from "lucide-react";
import { 
  useGetShow, 
  useCreateBooking, 
  useGetBooking,
  useCancelBooking,
  getGetShowQueryKey,
  getGetBookingQueryKey
} from "@workspace/api-client-react";
import { SeatGrid } from "@/components/SeatGrid";

export default function Booking() {
  const [, params] = useRoute("/booking/:id");
  const showId = parseInt(params?.id || "0", 10);
  const queryClient = useQueryClient();

  // Fetch show details, polling every 10 seconds for live seat updates
  const { data: show, isLoading: isLoadingShow } = useGetShow(showId, {
    query: { refetchInterval: 10000 }
  });

  const createBookingMutation = useCreateBooking();
  const cancelBookingMutation = useCancelBooking();

  const [userName, setUserName] = useState("");
  const [selectedSeatsCount, setSelectedSeatsCount] = useState(0);
  const [bookingId, setBookingId] = useState<number | null>(null);
  const [formError, setFormError] = useState("");

  // Poll booking status if we have a pending booking
  const { data: bookingStatus } = useGetBooking(bookingId || 0, {
    query: {
      enabled: !!bookingId,
      // Refetch quickly if pending, stop once confirmed or failed
      refetchInterval: (query) => query.state.data?.status === 'PENDING' ? 2000 : false
    }
  });

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!userName.trim()) {
      setFormError("Please enter your name.");
      return;
    }
    if (selectedSeatsCount < 1) {
      setFormError("Please select at least one seat.");
      return;
    }

    createBookingMutation.mutate(
      {
        data: {
          showId,
          userName: userName.trim(),
          seatsBooked: selectedSeatsCount
        }
      },
      {
        onSuccess: (data) => {
          setBookingId(data.id);
          // Invalidate show to immediately update seat count
          queryClient.invalidateQueries({ queryKey: getGetShowQueryKey(showId) });
        },
        onError: (error: any) => {
          setFormError(error.message || "Failed to create booking.");
          queryClient.invalidateQueries({ queryKey: getGetShowQueryKey(showId) });
        }
      }
    );
  };

  const handleCancel = () => {
    if (!bookingId) return;
    if (!confirm("Are you sure you want to cancel this booking?")) return;
    
    cancelBookingMutation.mutate(
      { bookingId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetBookingQueryKey(bookingId) });
          queryClient.invalidateQueries({ queryKey: getGetShowQueryKey(showId) });
        }
      }
    );
  };

  if (isLoadingShow) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground font-medium">Preparing booking environment...</p>
      </div>
    );
  }

  if (!show) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <h2 className="text-2xl font-bold mb-4">Show not found</h2>
        <Link href="/" className="text-primary hover:underline font-medium">Return to Home</Link>
      </div>
    );
  }

  const isSoldOut = show.availableSeats === 0;

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <Link href="/" className="inline-flex items-center text-muted-foreground hover:text-foreground font-medium transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Shows
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Left Column: Show Details */}
        <div className="lg:col-span-4 space-y-8">
          <div className="bg-card p-6 sm:p-8 rounded-3xl border border-border shadow-lg shadow-black/5 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary to-accent" />
            
            <div className="mb-6">
              <span className={`inline-block px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-lg mb-4 ${isSoldOut ? 'bg-destructive/10 text-destructive' : 'bg-green-100 text-green-700'}`}>
                {isSoldOut ? 'Sold Out' : 'Available'}
              </span>
              <h1 className="text-3xl font-display font-bold text-foreground leading-tight">{show.name}</h1>
            </div>

            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-1">Date</p>
                  <p className="font-medium text-foreground">{format(new Date(show.startTime), 'EEEE, MMMM do, yyyy')}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-1">Time</p>
                  <p className="font-medium text-foreground">{format(new Date(show.startTime), 'h:mm a')}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                  <Ticket className="w-5 h-5 text-foreground/70" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-1">Availability</p>
                  <p className="font-medium text-foreground">
                    <span className="text-xl font-bold">{show.availableSeats}</span> / {show.totalSeats} seats left
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-secondary/50 p-6 rounded-3xl border border-border flex gap-4">
            <ShieldCheck className="w-8 h-8 text-green-600 shrink-0" />
            <div>
              <h4 className="font-bold text-foreground text-sm">Secure Booking</h4>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">Your reservation is protected by enterprise-grade concurrency locks ensuring zero overbooking.</p>
            </div>
          </div>
        </div>

        {/* Right Column: Interaction Area */}
        <div className="lg:col-span-8">
          
          {bookingStatus ? (
            /* Booking Status Screen */
            <div className="h-full bg-card p-8 sm:p-12 rounded-3xl border border-border shadow-xl shadow-black/5 flex flex-col items-center justify-center text-center">
              
              {bookingStatus.status === 'PENDING' && (
                <div className="space-y-6 flex flex-col items-center">
                  <div className="relative">
                    <div className="w-24 h-24 rounded-full bg-amber-100 flex items-center justify-center">
                      <Clock className="w-10 h-10 text-amber-600 animate-pulse" />
                    </div>
                    <Loader2 className="absolute -inset-2 w-28 h-28 text-amber-500 animate-spin opacity-20" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">Processing Reservation...</h2>
                    <p className="text-muted-foreground mt-2 max-w-md mx-auto">Please wait while we secure your seats. Do not refresh the page.</p>
                  </div>
                </div>
              )}

              {bookingStatus.status === 'CONFIRMED' && (
                <div className="space-y-6 flex flex-col items-center w-full">
                  <div className="w-24 h-24 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle2 className="w-12 h-12 text-green-600" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-display font-bold text-foreground">Booking Confirmed!</h2>
                    <p className="text-muted-foreground mt-2">Ticket ID: #{bookingStatus.id}</p>
                  </div>
                  
                  <div className="w-full max-w-md bg-secondary/30 border border-border rounded-2xl p-6 text-left space-y-4 mt-4">
                    <div className="flex justify-between border-b border-border/50 pb-4">
                      <span className="text-muted-foreground">Name</span>
                      <span className="font-bold">{bookingStatus.userName}</span>
                    </div>
                    <div className="flex justify-between pb-2">
                      <span className="text-muted-foreground">Seats Booked</span>
                      <span className="font-bold text-primary">{bookingStatus.seatsBooked}</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-4 pt-4">
                    <button 
                      onClick={handleCancel}
                      disabled={cancelBookingMutation.isPending}
                      className="px-6 py-3 rounded-xl font-bold bg-white text-destructive border-2 border-destructive/20 hover:bg-destructive hover:text-white transition-all disabled:opacity-50"
                    >
                      {cancelBookingMutation.isPending ? "Canceling..." : "Cancel Booking"}
                    </button>
                    <Link href="/">
                      <span className="inline-block px-8 py-3 rounded-xl font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 transition-all">
                        Browse More
                      </span>
                    </Link>
                  </div>
                </div>
              )}

              {bookingStatus.status === 'FAILED' && (
                <div className="space-y-6 flex flex-col items-center">
                  <div className="w-24 h-24 rounded-full bg-destructive/10 flex items-center justify-center">
                    <XCircle className="w-12 h-12 text-destructive" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">Booking Failed</h2>
                    <p className="text-muted-foreground mt-2 max-w-md mx-auto">We couldn't secure your seats. They might have been booked by someone else just now, or the booking expired.</p>
                  </div>
                  <button 
                    onClick={() => setBookingId(null)}
                    className="px-8 py-3 rounded-xl font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 transition-all mt-4"
                  >
                    Try Again
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Booking Flow */
            <div className="space-y-8">
              <SeatGrid 
                totalSeats={show.totalSeats} 
                availableSeats={show.availableSeats} 
                selectedSeats={selectedSeatsCount}
                onSeatSelect={setSelectedSeatsCount}
              />

              <div className="bg-card p-6 sm:p-8 rounded-3xl border border-border shadow-lg shadow-black/5">
                <h3 className="text-xl font-bold text-foreground mb-6">Complete Reservation</h3>
                
                <form onSubmit={handleBook} className="space-y-6">
                  {formError && (
                    <div className="p-4 bg-destructive/10 text-destructive text-sm font-medium rounded-xl flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      {formError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-foreground">Passenger Name</label>
                      <input
                        type="text"
                        placeholder="John Doe"
                        value={userName}
                        onChange={e => setUserName(e.target.value)}
                        className="w-full px-4 py-3.5 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-foreground font-medium"
                      />
                    </div>
                    
                    <button
                      type="submit"
                      disabled={isSoldOut || selectedSeatsCount === 0 || createBookingMutation.isPending}
                      className="w-full px-6 py-3.5 rounded-xl font-bold bg-gradient-to-r from-primary to-accent text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex justify-center items-center gap-2"
                    >
                      {createBookingMutation.isPending ? (
                        <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>
                      ) : (
                        `Book ${selectedSeatsCount > 0 ? selectedSeatsCount : ''} Seat${selectedSeatsCount > 1 ? 's' : ''}`
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
