"use client";

import { useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Loader2, Save, Trash2, MapPin } from "lucide-react";
import { TourStopDoc } from "@/lib/firestore/types";
import { toast } from "sonner";

const stopSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters").max(100),
  description: z.string().max(1000).optional(),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  tips: z.string().max(500).optional(),
  estimatedMinutes: z.coerce.number().min(1).max(60).optional(),
  triggerRadiusM: z.coerce.number().min(10).max(200).optional(),
});

type StopFormData = z.infer<typeof stopSchema>;

interface StopEditorProps {
  tourId: string;
  stop: TourStopDoc | null;
  stopOrder: number;
  onSave: (stop: TourStopDoc) => void;
  onDelete: (stopId: string) => void;
  onCancel: () => void;
}

export function StopEditor({
  tourId,
  stop,
  stopOrder,
  onSave,
  onDelete,
  onCancel,
}: StopEditorProps) {
  const { getIdToken } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StopFormData>({
    resolver: zodResolver(stopSchema),
    defaultValues: stop
      ? {
          title: stop.title,
          description: stop.description || "",
          latitude: stop.latitude,
          longitude: stop.longitude,
          tips: stop.tips || "",
          estimatedMinutes: stop.estimatedMinutes || 5,
          triggerRadiusM: stop.triggerRadiusM || 30,
        }
      : {
          estimatedMinutes: 5,
          triggerRadiusM: 30,
          latitude: 0,
          longitude: 0,
        },
  });

  const onSubmit = async (data: StopFormData) => {
    setIsSaving(true);

    try {
      const token = await getIdToken();
      const url = stop
        ? `/api/agent/tours/${tourId}/stops/${stop.id}`
        : `/api/agent/tours/${tourId}/stops`;

      const response = await fetch(url, {
        method: stop ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...data,
          order: stop?.order ?? stopOrder,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error || "Failed to save stop");
        return;
      }

      toast.success(stop ? "Stop updated!" : "Stop added!");
      onSave(result.stop);
    } catch (error) {
      console.error("Error saving stop:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!stop) return;

    setIsDeleting(true);

    try {
      const token = await getIdToken();
      const response = await fetch(`/api/agent/tours/${tourId}/stops/${stop.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const result = await response.json();
        toast.error(result.error || "Failed to delete stop");
        return;
      }

      toast.success("Stop deleted");
      onDelete(stop.id);
    } catch (error) {
      console.error("Error deleting stop:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onCancel}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <CardTitle>{stop ? "Edit Stop" : "Add New Stop"}</CardTitle>
          <CardDescription>
            {stop ? "Update the stop details" : `Stop #${stopOrder}`}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Stop Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., The Old Cathedral"
                  {...register("title")}
                  disabled={isSaving}
                />
                {errors.title && (
                  <p className="text-sm text-destructive">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe what travelers will see and experience at this stop..."
                  rows={4}
                  {...register("description")}
                  disabled={isSaving}
                />
                {errors.description && (
                  <p className="text-sm text-destructive">{errors.description.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="tips">Tips (optional)</Label>
                <Textarea
                  id="tips"
                  placeholder="Any helpful tips for visitors..."
                  rows={2}
                  {...register("tips")}
                  disabled={isSaving}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-4 border rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 mb-4">
                  <MapPin className="h-5 w-5 text-primary" />
                  <span className="font-medium">Location</span>
                </div>

                <div className="grid gap-4 grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="latitude">Latitude *</Label>
                    <Input
                      id="latitude"
                      type="number"
                      step="any"
                      placeholder="e.g., 48.8584"
                      {...register("latitude")}
                      disabled={isSaving}
                    />
                    {errors.latitude && (
                      <p className="text-sm text-destructive">{errors.latitude.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="longitude">Longitude *</Label>
                    <Input
                      id="longitude"
                      type="number"
                      step="any"
                      placeholder="e.g., 2.2945"
                      {...register("longitude")}
                      disabled={isSaving}
                    />
                    {errors.longitude && (
                      <p className="text-sm text-destructive">{errors.longitude.message}</p>
                    )}
                  </div>
                </div>

                <p className="text-xs text-muted-foreground mt-2">
                  Tip: You can get coordinates from Google Maps by right-clicking
                  on a location.
                </p>
              </div>

              <div className="grid gap-4 grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="estimatedMinutes">Time at stop (min)</Label>
                  <Input
                    id="estimatedMinutes"
                    type="number"
                    min={1}
                    max={60}
                    {...register("estimatedMinutes")}
                    disabled={isSaving}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="triggerRadiusM">Trigger radius (m)</Label>
                  <Input
                    id="triggerRadiusM"
                    type="number"
                    min={10}
                    max={200}
                    {...register("triggerRadiusM")}
                    disabled={isSaving}
                  />
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                Trigger radius determines how close a user needs to be for the
                stop to activate automatically.
              </p>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t">
            <div>
              {stop && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" type="button" disabled={isDeleting}>
                      {isDeleting ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="mr-2 h-4 w-4" />
                      )}
                      Delete Stop
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Stop?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete
                        this stop from your tour.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>

            <div className="flex gap-2">
              <Button variant="outline" type="button" onClick={onCancel}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                {stop ? "Save Changes" : "Add Stop"}
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
