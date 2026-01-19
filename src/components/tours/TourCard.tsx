import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, Clock, Star } from "lucide-react";
import { formatDistance } from "@/lib/maps";

interface TourCardProps {
  tour: {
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
    agent: {
      user: {
        name: string;
        image: string | null;
      };
    };
    stopsCount: number;
    averageRating: number | null;
    _count: {
      reviews: number;
    };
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

export function TourCard({ tour }: TourCardProps) {
  return (
    <Link href={`/tour/${tour.id}`}>
      <Card className="overflow-hidden hover:shadow-lg transition-shadow h-full">
        {/* Cover Image */}
        <div className="aspect-video relative bg-muted">
          {tour.coverImage ? (
            <img
              src={tour.coverImage}
              alt={tour.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <MapPin className="h-12 w-12 text-muted-foreground" />
            </div>
          )}
          <Badge className="absolute top-2 left-2 bg-white/90 text-foreground hover:bg-white/90">
            {categoryLabels[tour.category] || tour.category}
          </Badge>
          {tour.paidPrice === 0 ? (
            <Badge className="absolute top-2 right-2 bg-green-500 hover:bg-green-500">
              Free
            </Badge>
          ) : (
            <Badge className="absolute top-2 right-2 bg-primary hover:bg-primary">
              ${Number(tour.paidPrice).toFixed(2)}
            </Badge>
          )}
        </div>

        <CardContent className="p-4">
          {/* Title & Location */}
          <h3 className="font-semibold text-lg mb-1 line-clamp-1">
            {tour.title}
          </h3>
          <p className="text-sm text-muted-foreground mb-3 flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {tour.city}, {tour.country}
          </p>

          {/* Stats */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {tour.stopsCount} stops
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {tour.estimatedMinutes} min
            </span>
            <span>{formatDistance(tour.distanceMeters)}</span>
          </div>

          {/* Rating & Agent */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Avatar className="h-6 w-6">
                <AvatarImage
                  src={tour.agent.user.image || undefined}
                  alt={tour.agent.user.name}
                />
                <AvatarFallback className="text-xs">
                  {tour.agent.user.name?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm text-muted-foreground truncate max-w-[100px]">
                {tour.agent.user.name}
              </span>
            </div>

            {tour.averageRating && (
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span className="text-sm font-medium">
                  {tour.averageRating.toFixed(1)}
                </span>
                <span className="text-xs text-muted-foreground">
                  ({tour._count.reviews})
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
