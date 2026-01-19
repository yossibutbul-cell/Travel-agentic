"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Edit,
  Eye,
  Loader2,
  MapPin,
  Clock,
  Users,
  Star,
  Play,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { TourDoc, TourStopDoc, TourStatus } from "@/lib/firestore/types";

interface TourWithStops extends TourDoc {
  stops: TourStopDoc[];
  stopsCount: number;
  startsCount: number;
  averageRating: number | null;
}

export default function TourDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { getIdToken } = useAuth();
  const [tour, setTour] = useState<TourWithStops | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const tourId = params.id as string;

  useEffect(() => {
    async function fetchTour() {
      try {
        const token = await getIdToken();
        const response = await fetch(`/api/agent/tours/${tourId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setTour(data.tour);
        } else if (response.status === 404) {
          router.push("/dashboard/tours");
        }
      } catch (error) {
        console.error("Error fetching tour:", error);
      } finally {
        setIsLoading(false);
      }
    }

    if (tourId) {
      fetchTour();
    }
  }, [tourId, getIdToken, router]);

  const getStatusBadge = (status: TourStatus) => {
    switch (status) {
      case TourStatus.PUBLISHED:
        return <Badge className="bg-green-500">Published</Badge>;
      case TourStatus.DRAFT:
        return <Badge variant="secondary">Draft</Badge>;
      case TourStatus.ARCHIVED:
        return <Badge variant="outline">Archived</Badge>;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!tour) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Tour not found</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href="/dashboard/tours">Back to Tours</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/tours">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold">{tour.title}</h1>
              {getStatusBadge(tour.status)}
            </div>
            <p className="text-muted-foreground flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {tour.city}, {tour.country}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {tour.status === TourStatus.PUBLISHED && (
            <Button variant="outline" asChild>
              <Link href={`/tour/${tour.id}`} target="_blank">
                <Eye className="mr-2 h-4 w-4" />
                View Public Page
              </Link>
            </Button>
          )}
          <Button asChild>
            <Link href={`/dashboard/tours/${tour.id}/edit`}>
              <Edit className="mr-2 h-4 w-4" />
              Edit Tour
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{tour.stopsCount || tour.stops?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Stops</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{tour.estimatedMinutes}</p>
                <p className="text-sm text-muted-foreground">Minutes</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{tour.startsCount || 0}</p>
                <p className="text-sm text-muted-foreground">Starts</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">
                  {tour.averageRating?.toFixed(1) || "-"}
                </p>
                <p className="text-sm text-muted-foreground">Rating</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Cover Image */}
          <Card className="overflow-hidden">
            <div className="relative aspect-video">
              {tour.coverImage ? (
                <Image
                  src={tour.coverImage}
                  alt={tour.title}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full bg-muted flex items-center justify-center">
                  <MapPin className="h-16 w-16 text-muted-foreground" />
                </div>
              )}
            </div>
          </Card>

          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle>Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap">{tour.description}</p>
            </CardContent>
          </Card>

          {/* Stops */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Tour Stops</CardTitle>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/dashboard/tours/${tour.id}/edit`}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Stops
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {tour.stops && tour.stops.length > 0 ? (
                <div className="space-y-4">
                  {tour.stops.map((stop, index) => (
                    <div
                      key={stop.id}
                      className="flex gap-4 p-4 border rounded-lg"
                    >
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold">{stop.title}</h4>
                        {stop.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {stop.description}
                          </p>
                        )}
                        <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                          {stop.audioUrl && <span>Has audio</span>}
                          {stop.photos && stop.photos.length > 0 && (
                            <span>{stop.photos.length} photos</span>
                          )}
                          {stop.estimatedMinutes && (
                            <span>{stop.estimatedMinutes} min</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Play className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                  <p className="text-muted-foreground mb-4">
                    No stops added yet
                  </p>
                  <Button asChild>
                    <Link href={`/dashboard/tours/${tour.id}/edit`}>
                      Add Your First Stop
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Tour Info */}
          <Card>
            <CardHeader>
              <CardTitle>Tour Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Category</span>
                <span className="font-medium">{tour.category.replace("_", " ")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Difficulty</span>
                <span className="font-medium">{tour.difficulty}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Language</span>
                <span className="font-medium">{tour.language.toUpperCase()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Price</span>
                <span className="font-medium">
                  {tour.paidPrice === 0 ? "Free" : `$${tour.paidPrice.toFixed(2)}`}
                </span>
              </div>
              {tour.distanceMeters && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Distance</span>
                  <span className="font-medium">
                    {(tour.distanceMeters / 1000).toFixed(1)} km
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardContent className="pt-6 space-y-2">
              <Button className="w-full" asChild>
                <Link href={`/dashboard/tours/${tour.id}/edit`}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Tour
                </Link>
              </Button>
              {tour.status === TourStatus.DRAFT && (
                <p className="text-xs text-muted-foreground text-center">
                  Add at least one stop to publish this tour
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
