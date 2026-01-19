"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  MapPin,
  Clock,
  Star,
  Navigation,
  Loader2,
  ArrowLeft,
  Lock,
  Headphones,
} from "lucide-react";
import { formatDistance } from "@/lib/maps";
import { useAuth } from "@/components/providers/AuthProvider";

// Dynamic import for map to avoid SSR issues
const MapView = dynamic(
  () => import("@/components/maps/MapView").then((mod) => mod.MapView),
  { ssr: false, loading: () => <div className="h-64 bg-muted animate-pulse rounded-lg" /> }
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
}

interface Tour {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  category: string;
  difficulty: string;
  estimatedMinutes: number;
  distanceMeters: number;
  city: string;
  country: string;
  paidPrice: number;
  language: string;
  agent: {
    id: string;
    bio?: string;
    user: {
      id: string;
      name: string;
      image?: string;
    };
  };
  stops: TourStop[];
  reviews: Array<{
    id: string;
    rating: number;
    comment?: string;
    createdAt: string;
    user: {
      name: string;
      image?: string;
    };
  }>;
  averageRating: number | null;
  _count: {
    starts: number;
    reviews: number;
  };
  userTourStatus?: {
    tier: "FREE" | "PAID";
    startedAt: string;
    completedAt?: string;
    isSaved?: boolean;
  };
}

const categoryLabels: Record<string, string> = {
  HISTORICAL: "Historical",
  FOOD_DRINK: "Food & Drink",
  ART_CULTURE: "Art & Culture",
  NATURE: "Nature",
  ARCHITECTURE: "Architecture",
  NIGHTLIFE: "Nightlife",
  HIDDEN_GEMS: "Hidden Gems",
  PHOTOGRAPHY: "Photography",
};

const difficultyLabels: Record<string, string> = {
  EASY: "Easy",
  MODERATE: "Moderate",
  CHALLENGING: "Challenging",
};

export default function TourDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, getIdToken } = useAuth();
  const [tour, setTour] = useState<Tour | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);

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

  const handleStartTour = async (tier: "FREE" | "PAID") => {
    if (!user) {
      router.push(`/login?callbackUrl=/tour/${id}`);
      return;
    }

    setIsStarting(true);
    try {
      const token = await getIdToken();
      const response = await fetch(`/api/tours/${id}/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tier }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`Tour started! (${tier.toLowerCase()} tier)`);
        router.push(`/tour/${id}/navigate?tier=${tier.toLowerCase()}`);
      } else {
        toast.error(data.error || "Failed to start tour");
      }
    } catch (error) {
      console.error("Error starting tour:", error);
      toast.error("Failed to start tour");
    } finally {
      setIsStarting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
        <MobileNav />
      </div>
    );
  }

  if (!tour) {
    return null;
  }

  const markers = tour.stops.map((stop, index) => ({
    id: stop.id,
    position: { lat: stop.latitude, lng: stop.longitude },
    title: stop.title,
    color: index === 0 ? "green" as const : "blue" as const,
  }));

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 pb-32 md:pb-8">
        {/* Back Button */}
        <div className="container px-4 pt-4">
          <Button variant="ghost" onClick={() => router.back()} className="mb-2">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </div>

        {/* Hero Section */}
        <div className="relative">
          <div className="aspect-video md:aspect-[3/1] relative">
            <img
              src={tour.coverImage}
              alt={tour.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-4 md:p-8 text-white">
            <div className="container mx-auto">
              <div className="flex flex-wrap gap-2 mb-2">
                <Badge variant="secondary">
                  {categoryLabels[tour.category] || tour.category}
                </Badge>
                <Badge variant="secondary">
                  {difficultyLabels[tour.difficulty] || tour.difficulty}
                </Badge>
              </div>
              <h1 className="text-2xl md:text-4xl font-bold mb-2">
                {tour.title}
              </h1>
              <p className="flex items-center gap-1 text-white/80">
                <MapPin className="h-4 w-4" />
                {tour.city}, {tour.country}
              </p>
            </div>
          </div>
        </div>

        <div className="container px-4 py-6 mx-auto">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Quick Stats */}
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-muted-foreground" />
                  <span>{tour.stops.length} stops</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <span>{tour.estimatedMinutes} min</span>
                </div>
                <div className="flex items-center gap-2">
                  <Navigation className="h-5 w-5 text-muted-foreground" />
                  <span>{formatDistance(tour.distanceMeters)}</span>
                </div>
                {tour.averageRating && (
                  <div className="flex items-center gap-1">
                    <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                    <span className="font-medium">
                      {tour.averageRating.toFixed(1)}
                    </span>
                    <span className="text-muted-foreground">
                      ({tour._count.reviews} reviews)
                    </span>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <h2 className="text-xl font-semibold mb-3">About this tour</h2>
                <p className="text-muted-foreground whitespace-pre-line">
                  {tour.description}
                </p>
              </div>

              {/* Route Map */}
              <div>
                <h2 className="text-xl font-semibold mb-3">Route Preview</h2>
                <div className="rounded-lg overflow-hidden border">
                  <MapView
                    markers={markers}
                    className="h-64 md:h-80"
                    fitBounds
                    interactive={false}
                  />
                </div>
              </div>

              {/* Stops List */}
              <div>
                <h2 className="text-xl font-semibold mb-3">Tour Stops</h2>
                <div className="space-y-3">
                  {tour.stops.map((stop, index) => (
                    <div
                      key={stop.id}
                      className="flex items-start gap-4 p-4 border rounded-lg"
                    >
                      <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold flex-shrink-0">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium">{stop.title}</h4>
                        {stop.audioUrl && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                            <Headphones className="h-3 w-3" />
                            Audio guide available
                            <Lock className="h-3 w-3 ml-1" />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Guide Info */}
              <div>
                <h2 className="text-xl font-semibold mb-3">Your Guide</h2>
                <Card>
                  <CardContent className="flex items-start gap-4 p-4">
                    <Avatar className="h-16 w-16">
                      <AvatarImage
                        src={tour.agent.user.image || undefined}
                        alt={tour.agent.user.name}
                      />
                      <AvatarFallback className="text-lg">
                        {tour.agent.user.name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-semibold">{tour.agent.user.name}</h4>
                      {tour.agent.bio && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {tour.agent.bio}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Reviews */}
              {tour.reviews.length > 0 && (
                <div>
                  <h2 className="text-xl font-semibold mb-3">Reviews</h2>
                  <div className="space-y-4">
                    {tour.reviews.map((review) => (
                      <Card key={review.id}>
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <Avatar className="h-10 w-10">
                              <AvatarImage
                                src={review.user.image || undefined}
                                alt={review.user.name}
                              />
                              <AvatarFallback>
                                {review.user.name?.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">
                                  {review.user.name}
                                </span>
                                <div className="flex items-center">
                                  {Array.from({ length: 5 }).map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`h-4 w-4 ${
                                        i < review.rating
                                          ? "fill-yellow-400 text-yellow-400"
                                          : "text-gray-300"
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                              {review.comment && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  {review.comment}
                                </p>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar - Pricing & CTA */}
            <div className="lg:col-span-1">
              <div className="sticky top-20 space-y-4">
                {/* Pricing Card */}
                <Card>
                  <CardContent className="p-6 space-y-4">
                    <h3 className="font-semibold text-lg">Choose your experience</h3>

                    {/* Free Option */}
                    <div className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold">Free</span>
                        <Badge variant="secondary">Route Only</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">
                        Access to the full route with GPS navigation
                      </p>
                      <Button
                        onClick={() => handleStartTour("FREE")}
                        variant="outline"
                        className="w-full"
                        disabled={isStarting}
                      >
                        {isStarting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Start Free Tour"
                        )}
                      </Button>
                    </div>

                    <Separator />

                    {/* Paid Option */}
                    <div className="p-4 border-2 border-primary rounded-lg bg-primary/5">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xl font-bold">
                          ${Number(tour.paidPrice).toFixed(2)}
                        </span>
                        <Badge>Full Experience</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        Includes everything in free, plus:
                      </p>
                      <ul className="text-sm space-y-1 mb-4">
                        <li className="flex items-center gap-2">
                          <Headphones className="h-4 w-4 text-primary" />
                          Audio guides at every stop
                        </li>
                        <li className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-primary" />
                          Photos & detailed descriptions
                        </li>
                        <li className="flex items-center gap-2">
                          <Star className="h-4 w-4 text-primary" />
                          Local tips from the guide
                        </li>
                      </ul>
                      <Button
                        onClick={() => handleStartTour("PAID")}
                        className="w-full"
                        disabled={isStarting}
                      >
                        {isStarting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Get Full Experience"
                        )}
                      </Button>
                    </div>

                    <p className="text-xs text-muted-foreground text-center">
                      Payment tracking only (no actual charges in MVP)
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Fixed Bottom CTA for Mobile */}
      <div className="fixed bottom-16 md:hidden left-0 right-0 p-4 bg-background border-t safe-area-pb">
        <div className="flex gap-2">
          <Button
            onClick={() => handleStartTour("FREE")}
            variant="outline"
            className="flex-1"
            disabled={isStarting}
          >
            Free Tour
          </Button>
          <Button
            onClick={() => handleStartTour("PAID")}
            className="flex-1"
            disabled={isStarting}
          >
            ${Number(tour.paidPrice).toFixed(2)} Full
          </Button>
        </div>
      </div>

      <MobileNav />
    </div>
  );
}
