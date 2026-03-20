import { Link } from "wouter";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <div className="w-24 h-24 bg-secondary rounded-3xl flex items-center justify-center mb-8 rotate-12 shadow-inner">
        <AlertCircle className="w-12 h-12 text-muted-foreground -rotate-12" />
      </div>
      <h1 className="text-4xl font-display font-bold text-foreground mb-4">Page Not Found</h1>
      <p className="text-lg text-muted-foreground max-w-md mx-auto mb-8">
        The page you are looking for doesn't exist or has been moved.
      </p>
      <Link href="/">
        <span className="inline-block px-8 py-3.5 rounded-xl font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 transition-all cursor-pointer">
          Back to Home
        </span>
      </Link>
    </div>
  );
}
