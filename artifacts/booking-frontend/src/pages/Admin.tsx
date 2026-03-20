import React, { useState } from "react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Users, Calendar, AlertCircle, Loader2, CheckCircle2 } from "lucide-react";
import { 
  useListShows, 
  useCreateShow, 
  getListShowsQueryKey 
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth-context";
import { useLocation } from "wouter";

export default function Admin() {
  const { isAdmin } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data, isLoading } = useListShows();
  const createShowMutation = useCreateShow();

  const [formData, setFormData] = useState({
    name: "",
    date: "",
    time: "",
    totalSeats: 40
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Security redirect
  React.useEffect(() => {
    if (!isAdmin) {
      setLocation("/");
    }
  }, [isAdmin, setLocation]);

  if (!isAdmin) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (!formData.name || !formData.date || !formData.time || formData.totalSeats < 1) {
      setError("Please fill out all fields correctly.");
      return;
    }

    try {
      // Combine date and time
      const dateTimeStr = `${formData.date}T${formData.time}:00`;
      const startTime = new Date(dateTimeStr).toISOString();

      createShowMutation.mutate(
        {
          data: {
            name: formData.name,
            startTime,
            totalSeats: Number(formData.totalSeats)
          }
        },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListShowsQueryKey() });
            setSuccess(true);
            setFormData({ name: "", date: "", time: "", totalSeats: 40 });
            setTimeout(() => setSuccess(false), 3000);
          },
          onError: (err: any) => {
            setError(err.message || "Failed to create show.");
          }
        }
      );
    } catch (err) {
      setError("Invalid date or time format.");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-12">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">Admin Dashboard</h1>
        <p className="text-muted-foreground">Manage your booking inventory and create new events.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Create Form */}
        <div className="lg:col-span-1">
          <div className="bg-card p-6 sm:p-8 rounded-3xl border border-border shadow-lg shadow-black/5 sticky top-28">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <Plus className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-foreground">Create Event</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="p-4 bg-destructive/10 text-destructive text-sm font-medium rounded-xl flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  {error}
                </div>
              )}
              {success && (
                <div className="p-4 bg-green-50 text-green-700 text-sm font-medium rounded-xl flex items-start gap-3 border border-green-200">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  Event created successfully!
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-bold text-foreground">Event Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Express Bus to Pune"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">Date</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">Time</label>
                  <input
                    type="time"
                    required
                    value={formData.time}
                    onChange={e => setFormData({ ...formData, time: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-foreground">Total Seats</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formData.totalSeats}
                  onChange={e => setFormData({ ...formData, totalSeats: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-3 rounded-xl bg-secondary/50 border border-border focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={createShowMutation.isPending}
                className="w-full mt-4 px-6 py-3.5 rounded-xl font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50 flex justify-center items-center gap-2"
              >
                {createShowMutation.isPending ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Creating...</>
                ) : (
                  "Publish Event"
                )}
              </button>
            </form>
          </div>
        </div>

        {/* List View */}
        <div className="lg:col-span-2">
          <div className="bg-card rounded-3xl border border-border shadow-lg shadow-black/5 overflow-hidden">
            <div className="p-6 sm:p-8 border-b border-border flex justify-between items-center bg-secondary/20">
              <h2 className="text-xl font-bold text-foreground">Active Inventory</h2>
              <span className="px-3 py-1 bg-white rounded-full text-sm font-bold text-primary shadow-sm">
                {data?.shows.length || 0} Total
              </span>
            </div>
            
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading inventory...</div>
            ) : data?.shows.length === 0 ? (
              <div className="p-16 text-center text-muted-foreground">
                <Calendar className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No events found. Create one to get started.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {data?.shows.map(show => {
                  const percentBooked = ((show.totalSeats - show.availableSeats) / show.totalSeats) * 100;
                  return (
                    <div key={show.id} className="p-6 hover:bg-secondary/30 transition-colors">
                      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-4">
                        <div>
                          <h3 className="text-lg font-bold text-foreground">{show.name}</h3>
                          <p className="text-sm text-muted-foreground font-medium mt-1">
                            {format(new Date(show.startTime), 'MMM do, yyyy • h:mm a')}
                          </p>
                        </div>
                        <div className="flex gap-4 sm:flex-col sm:items-end sm:gap-1 text-sm font-medium">
                          <span className="flex items-center gap-1.5 text-foreground">
                            <Users className="w-4 h-4 text-primary" /> {show.totalSeats} Total
                          </span>
                          <span className={show.availableSeats === 0 ? "text-destructive" : "text-green-600"}>
                            {show.availableSeats} Available
                          </span>
                        </div>
                      </div>
                      
                      {/* Mini capacity bar */}
                      <div className="w-full h-2.5 bg-secondary rounded-full overflow-hidden flex">
                        <div 
                          className="h-full bg-primary transition-all duration-1000 ease-out"
                          style={{ width: `${percentBooked}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
