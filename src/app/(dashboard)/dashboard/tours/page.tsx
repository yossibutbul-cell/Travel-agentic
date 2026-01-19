"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Map,
  Loader2,
  Clock,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { TourDoc, TourStatus } from "@/lib/firestore/types";

interface TourWithStats extends TourDoc {
  stopsCount: number;
  startsCount: number;
}

export default function ToursPage() {
  const { user, getIdToken } = useAuth();
  const [tours, setTours] = useState<TourWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchTours() {
      if (!user?.agentId) return;

      try {
        const token = await getIdToken();
        const response = await fetch("/api/agent/tours", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setTours(data.tours || []);
        }
      } catch (error) {
        console.error("Error fetching tours:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchTours();
  }, [user?.agentId, getIdToken]);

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">My Tours</h1>
          <p className="text-muted-foreground">
            Manage your walking tours
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/tours/new">
            <Plus className="mr-2 h-4 w-4" />
            Create Tour
          </Link>
        </Button>
      </div>

      {/* Tours Grid */}
      {tours.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Map className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No tours yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Create your first walking tour and start sharing your local expertise.
            </p>
            <Button asChild>
              <Link href="/dashboard/tours/new">
                <Plus className="mr-2 h-4 w-4" />
                Create Your First Tour
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tours.map((tour) => (
            <Card key={tour.id} className="overflow-hidden">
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
                    <Map className="h-12 w-12 text-muted-foreground" />
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  {getStatusBadge(tour.status)}
                </div>
              </div>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{tour.title}</h3>
                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {tour.city}, {tour.country}
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/dashboard/tours/${tour.id}`}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/dashboard/tours/${tour.id}/edit`}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Tour
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {tour.estimatedMinutes} min
                  </span>
                  <span>{tour.stopsCount || 0} stops</span>
                  <span>{tour.startsCount || 0} starts</span>
                </div>

                <div className="flex items-center justify-between mt-3 pt-3 border-t">
                  <span className="font-semibold">
                    {tour.paidPrice === 0 ? "Free" : `$${tour.paidPrice.toFixed(2)}`}
                  </span>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/dashboard/tours/${tour.id}/edit`}>
                      Edit
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
