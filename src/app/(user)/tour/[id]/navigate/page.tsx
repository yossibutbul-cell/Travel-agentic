"use client";

import { useState, useEffect, use, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { toast } from "sonner";
import { useGeolocation } from "@/hooks/useGeolocation";
import { isWithinRadius, formatDistance, calculateDistance } from "@/lib/maps";
import {
  MapPin,
  ChevronUp,
  ArrowLeft,
  Navigation,
  Headphones,
  X,
  Check,
  Loader2,
  Volume2,
  List,
} from "lucide-react";

// Dynamic imports
const NavigationMap = dynamic(
  () => import("@/components/maps/NavigationMap").then((mod) => mod.NavigationMap),
  { ssr: false, loading: () => <div className="h-[60vh] bg-muted animate-pulse" /> }
);

const AudioPlayer = dynamic(
  () => import("@/components/audio/AudioPlayer").then((mod) => mod.AudioPlayer),
  { ssr: false }
);

interface TourStop {
  id: string;
  order: number;
  latitude: number;
  longitude: number;
  title: string;
  description?: string;
  audioUrl?: string;
  audioDuration?: number;
  photos?: string[];
  tips?: string;
  triggerRadiusM: number;
}

interface Tour {
  id: string;
  title: string;
  stops: TourStop[];
}

export default function NavigateTourPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const tier = (searchParams.get("tier") || "free").toUpperCase() as "FREE" | "PAID";

  const [tour, setTour] = useState<Tour | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentStopIndex, setCurrentStopIndex] = useState(0);
  const [visitedStopIds, setVisitedStopIds] = useState<Set<string>>(new Set());
  const [isAtStop, setIsAtStop] = useState(false);
  const [showAudioPlayer, setShowAudioPlayer] = useState(false);
  const [tourStarted, setTourStarted] = useState(false);
  const lastNotifiedStopRef = useRef<string | null>(null);

  const {
    location: userLocation,
    error: locationError,
    isLoading: locationLoading,
    startWatching,
    stopWatching,
  } = useGeolocation({ enableHighAccuracy: true });

  // Fetch tour data
  useEffect(() => {
    async function fetchTour() {
      try {
        const response = await fetch(`/api/tours/${id}`);
        const data = await response.json();

        if (data.success) {
          setTour(data.data);
        } else {
          toast.error("Tour not found");
          router.push("/tours");
        }
      } catch (error) {
        console.error("Error fetching tour:", error);
        toast.error("Failed to load tour");
      } finally {
        setIsLoading(false);
      }
    }

    fetchTour();
  }, [id, router]);

  // Start location tracking when tour is loaded
  useEffect(() => {
    if (tour && !locationLoading) {
      startWatching();
    }

    return () => {
      stopWatching();
    };
  }, [tour, locationLoading, startWatching, stopWatching]);

  // Check if user is at a stop
  useEffect(() => {
    if (!tour || !userLocation || !tourStarted) return;

    const currentStop = tour.stops[currentStopIndex];
    if (!currentStop) return;

    const atStop = isWithinRadius(
      userLocation,
      { lat: currentStop.latitude, lng: currentStop.longitude },
      currentStop.triggerRadiusM
    );

    setIsAtStop(atStop);

    // Notify when entering a stop for the first time
    if (atStop && lastNotifiedStopRef.current !== currentStop.id) {
      lastNotifiedStopRef.current = currentStop.id;

      // Play notification sound
      const audio = new Audio("/sounds/notification.mp3");
      audio.volume = 0.5;
      audio.play().catch(() => {});

      // Vibrate on mobile
      if (navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
      }

      toast.success(`You've arrived at: ${currentStop.title}`, {
        duration: 5000,
      });

      // Auto-show audio player for paid tier
      if (tier === "PAID" && currentStop.audioUrl) {
        setShowAudioPlayer(true);
      }
    }
  }, [tour, userLocation, currentStopIndex, tourStarted, tier]);

  // Calculate distance to current stop
  const distanceToStop = useCallback(() => {
    if (!tour || !userLocation) return null;

    const currentStop = tour.stops[currentStopIndex];
    if (!currentStop) return null;

    return calculateDistance(userLocation, {
      lat: currentStop.latitude,
      lng: currentStop.longitude,
    });
  }, [tour, userLocation, currentStopIndex]);

  const handleMarkVisited = useCallback(() => {
    if (!tour) return;

    const currentStop = tour.stops[currentStopIndex];
    setVisitedStopIds((prev) => new Set([...prev, currentStop.id]));

    // Move to next stop or complete tour
    if (currentStopIndex < tour.stops.length - 1) {
      setCurrentStopIndex((prev) => prev + 1);
      setIsAtStop(false);
      lastNotifiedStopRef.current = null;
      toast.success("Stop completed! Head to the next stop.");
    } else {
      // Tour complete
      toast.success("Congratulations! You've completed the tour!", {
        duration: 10000,
      });
      // Could call an API to mark tour as completed
    }
  }, [tour, currentStopIndex]);

  const handleStartTour = () => {
    if (!tour) return;

    // Check distance to first stop
    const firstStop = tour.stops[0];
    const distance = userLocation
      ? calculateDistance(userLocation, {
          lat: firstStop.latitude,
          lng: firstStop.longitude,
        })
      : null;

    if (distance && distance > 500) {
      toast.info(`You're ${formatDistance(distance)} from the start. Navigate there first.`);
    }

    setTourStarted(true);
  };

  const handleExitTour = () => {
    if (visitedStopIds.size > 0) {
      const confirmed = window.confirm(
        "Are you sure you want to exit? Your progress will be saved."
      );
      if (!confirmed) return;
    }
    router.push(`/tour/${id}`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!tour) return null;

  const currentStop = tour.stops[currentStopIndex];
  const isPaidTier = tier === "PAID";
  const progress = (visitedStopIds.size / tour.stops.length) * 100;
  const distance = distanceToStop();

  // Pre-tour screen (not started yet)
  if (!tourStarted) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container max-w-lg mx-auto px-4 py-8">
          <Button variant="ghost" onClick={() => router.back()} className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>

          <Card>
            <CardContent className="p-6 space-y-6">
              <div className="text-center">
                <h1 className="text-2xl font-bold mb-2">{tour.title}</h1>
                <Badge variant={isPaidTier ? "default" : "secondary"}>
                  {isPaidTier ? "Full Experience" : "Free (Route Only)"}
                </Badge>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3 text-muted-foreground">
                  <MapPin className="h-5 w-5" />
                  <span>{tour.stops.length} stops to explore</span>
                </div>

                {locationError && (
                  <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                    {locationError}. Please enable location access.
                  </div>
                )}

                {locationLoading && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Getting your location...
                  </div>
                )}

                {userLocation && tour.stops[0] && (
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm text-blue-700">
                      <Navigation className="inline h-4 w-4 mr-1" />
                      Start point is{" "}
                      {formatDistance(
                        calculateDistance(userLocation, {
                          lat: tour.stops[0].latitude,
                          lng: tour.stops[0].longitude,
                        })
                      )}{" "}
                      away
                    </p>
                  </div>
                )}
              </div>

              <Button
                onClick={handleStartTour}
                className="w-full"
                size="lg"
                disabled={!userLocation}
              >
                {!userLocation ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Waiting for location...
                  </>
                ) : (
                  <>
                    <Navigation className="mr-2 h-4 w-4" />
                    Start Tour
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-background z-10">
        <Button variant="ghost" size="icon" onClick={handleExitTour}>
          <X className="h-5 w-5" />
        </Button>
        <div className="text-center">
          <p className="font-medium truncate max-w-[200px]">{tour.title}</p>
          <p className="text-xs text-muted-foreground">
            Stop {currentStopIndex + 1} of {tour.stops.length}
          </p>
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <List className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Tour Stops</SheetTitle>
            </SheetHeader>
            <div className="mt-4 space-y-2">
              {tour.stops.map((stop, index) => (
                <button
                  key={stop.id}
                  onClick={() => {
                    setCurrentStopIndex(index);
                    lastNotifiedStopRef.current = null;
                  }}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${
                    index === currentStopIndex
                      ? "bg-primary/10 border-primary border"
                      : visitedStopIds.has(stop.id)
                        ? "bg-green-50"
                        : "hover:bg-muted"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      visitedStopIds.has(stop.id)
                        ? "bg-green-500 text-white"
                        : index === currentStopIndex
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                    }`}
                  >
                    {visitedStopIds.has(stop.id) ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      index + 1
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{stop.title}</p>
                    {isPaidTier && stop.audioUrl && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Headphones className="h-3 w-3" />
                        Audio guide
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Progress Bar */}
      <div className="h-1 bg-muted">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Map */}
      <div className="flex-1 relative">
        <NavigationMap
          stops={tour.stops}
          userLocation={userLocation}
          currentStopIndex={currentStopIndex}
          visitedStopIds={visitedStopIds}
          className="h-full"
        />
      </div>

      {/* Bottom Panel */}
      <div className="bg-background border-t safe-area-pb">
        {/* Current Stop Info */}
        <div className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Badge
                  variant={isAtStop ? "default" : "secondary"}
                  className={isAtStop ? "bg-green-500" : ""}
                >
                  {isAtStop ? "You're here!" : "Next stop"}
                </Badge>
                {distance && !isAtStop && (
                  <span className="text-sm text-muted-foreground">
                    {formatDistance(distance)}
                  </span>
                )}
              </div>
              <h3 className="font-semibold text-lg truncate">
                {currentStopIndex + 1}. {currentStop.title}
              </h3>
              {isPaidTier && currentStop.tips && (
                <p className="text-sm text-muted-foreground mt-1">
                  Tip: {currentStop.tips}
                </p>
              )}
            </div>

            {/* Audio button for paid tier */}
            {isPaidTier && currentStop.audioUrl && (
              <Button
                variant={showAudioPlayer ? "default" : "outline"}
                size="icon"
                onClick={() => setShowAudioPlayer(!showAudioPlayer)}
              >
                <Volume2 className="h-5 w-5" />
              </Button>
            )}
          </div>

          {/* Audio Player */}
          {isPaidTier && showAudioPlayer && currentStop.audioUrl && (
            <div className="mt-4">
              <AudioPlayer
                src={currentStop.audioUrl}
                title={currentStop.title}
                autoPlay={isAtStop}
                compact
              />
            </div>
          )}

          {/* Mark as visited button */}
          <div className="mt-4">
            {currentStopIndex < tour.stops.length - 1 ? (
              <Button
                onClick={handleMarkVisited}
                className="w-full"
                disabled={!isAtStop && !visitedStopIds.has(currentStop.id)}
              >
                <Check className="mr-2 h-4 w-4" />
                {isAtStop ? "Continue to Next Stop" : "Mark Visited & Continue"}
              </Button>
            ) : (
              <Button
                onClick={handleMarkVisited}
                className="w-full bg-green-500 hover:bg-green-600"
              >
                <Check className="mr-2 h-4 w-4" />
                Complete Tour
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
