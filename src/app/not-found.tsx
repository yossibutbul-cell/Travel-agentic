import { MapPin, Home, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="text-center max-w-md">
        <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-6">
          <MapPin className="h-8 w-8 text-muted-foreground" />
        </div>

        <h1 className="text-4xl font-bold mb-2">404</h1>
        <h2 className="text-xl font-semibold mb-2">Page Not Found</h2>
        <p className="text-muted-foreground mb-6">
          Looks like you&apos;ve wandered off the trail. The page you&apos;re
          looking for doesn&apos;t exist or has been moved.
        </p>

        <div className="space-y-3">
          <Button asChild className="w-full">
            <Link href="/">
              <Home className="mr-2 h-4 w-4" />
              Go to Home
            </Link>
          </Button>

          <Button asChild variant="outline" className="w-full">
            <Link href="/tours">
              <Search className="mr-2 h-4 w-4" />
              Browse Tours
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
