"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Loader2,
  Save,
  Trash2,
  Plus,
  GripVertical,
  MapPin,
  Send,
} from "lucide-react";
import Link from "next/link";
import { TourDoc, TourStopDoc, TourCategory, Difficulty, TourStatus } from "@/lib/firestore/types";
import { toast } from "sonner";
import { StopEditor } from "@/components/dashboard/StopEditor";
import { MapStopPicker } from "@/components/dashboard/MapStopPicker";

const editTourSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(100),
  description: z.string().min(20, "Description must be at least 20 characters").max(2000),
  city: z.string().min(2, "City is required"),
  country: z.string().min(2, "Country is required"),
  category: z.nativeEnum(TourCategory),
  difficulty: z.nativeEnum(Difficulty),
  language: z.string().min(2, "Language is required"),
  estimatedMinutes: z.coerce.number().min(5).max(480),
  paidPrice: z.coerce.number().min(0),
});

type EditTourFormData = z.infer<typeof editTourSchema>;

interface TourWithStops extends TourDoc {
  stops: TourStopDoc[];
}

const categories = [
  { value: TourCategory.HISTORICAL, label: "Historical" },
  { value: TourCategory.FOOD_DRINK, label: "Food & Drink" },
  { value: TourCategory.ART_CULTURE, label: "Art & Culture" },
  { value: TourCategory.NATURE, label: "Nature" },
  { value: TourCategory.ARCHITECTURE, label: "Architecture" },
  { value: TourCategory.NIGHTLIFE, label: "Nightlife" },
  { value: TourCategory.HIDDEN_GEMS, label: "Hidden Gems" },
  { value: TourCategory.PHOTOGRAPHY, label: "Photography" },
];

const difficulties = [
  { value: Difficulty.EASY, label: "Easy" },
  { value: Difficulty.MODERATE, label: "Moderate" },
  { value: Difficulty.CHALLENGING, label: "Challenging" },
];

const languages = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "it", label: "Italian" },
  { value: "pt", label: "Portuguese" },
  { value: "zh", label: "Chinese" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
  { value: "he", label: "Hebrew" },
];

export default function EditTourPage() {
  const params = useParams();
  const router = useRouter();
  const { getIdToken } = useAuth();
  const [tour, setTour] = useState<TourWithStops | null>(null);
  const [stops, setStops] = useState<TourStopDoc[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editingStop, setEditingStop] = useState<TourStopDoc | null>(null);
  const [showStopEditor, setShowStopEditor] = useState(false);

  const tourId = params.id as string;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm<EditTourFormData>({
    resolver: zodResolver(editTourSchema),
  });

  const watchCategory = watch("category");
  const watchDifficulty = watch("difficulty");
  const watchLanguage = watch("language");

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
          setStops(data.tour.stops || []);

          // Reset form with tour data
          reset({
            title: data.tour.title,
            description: data.tour.description,
            city: data.tour.city,
            country: data.tour.country,
            category: data.tour.category,
            difficulty: data.tour.difficulty,
            language: data.tour.language,
            estimatedMinutes: data.tour.estimatedMinutes,
            paidPrice: data.tour.paidPrice,
          });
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
  }, [tourId, getIdToken, router, reset]);

  const onSubmit = async (data: EditTourFormData) => {
    setIsSaving(true);

    try {
      const token = await getIdToken();
      const response = await fetch(`/api/agent/tours/${tourId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error || "Failed to save changes");
        return;
      }

      setTour(result.tour);
      reset(data);
      toast.success("Changes saved successfully!");
    } catch (error) {
      console.error("Error saving tour:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    if (stops.length === 0) {
      toast.error("Add at least one stop before publishing");
      return;
    }

    setIsPublishing(true);

    try {
      const token = await getIdToken();
      const response = await fetch(`/api/agent/tours/${tourId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: TourStatus.PUBLISHED }),
      });

      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error || "Failed to publish tour");
        return;
      }

      setTour(result.tour);
      toast.success("Tour published successfully!");
    } catch (error) {
      console.error("Error publishing tour:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    setIsPublishing(true);

    try {
      const token = await getIdToken();
      const response = await fetch(`/api/agent/tours/${tourId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: TourStatus.DRAFT }),
      });

      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error || "Failed to unpublish tour");
        return;
      }

      setTour(result.tour);
      toast.success("Tour unpublished");
    } catch (error) {
      console.error("Error unpublishing tour:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);

    try {
      const token = await getIdToken();
      const response = await fetch(`/api/agent/tours/${tourId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const result = await response.json();
        toast.error(result.error || "Failed to delete tour");
        return;
      }

      toast.success("Tour deleted successfully");
      router.push("/dashboard/tours");
    } catch (error) {
      console.error("Error deleting tour:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAddStop = () => {
    setEditingStop(null);
    setShowStopEditor(true);
  };

  const handleAddStopFromMap = async (lat: number, lng: number) => {
    try {
      const token = await getIdToken();
      const newOrder = stops.length + 1;

      const response = await fetch(`/api/agent/tours/${tourId}/stops`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          order: newOrder,
          latitude: lat,
          longitude: lng,
          title: `Stop ${newOrder}`,
          description: "",
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error || "Failed to add stop");
        return;
      }

      setStops([...stops, result.stop]);
      toast.success("Stop added! Click to edit details.");
      // Automatically open editor for the new stop
      setEditingStop(result.stop);
      setShowStopEditor(true);
    } catch (error) {
      console.error("Error adding stop from map:", error);
      toast.error("Failed to add stop");
    }
  };

  const handleSelectStopFromMap = (stop: TourStopDoc) => {
    setEditingStop(stop);
    setShowStopEditor(true);
  };

  const handleDeleteStopFromMap = async (stopId: string) => {
    try {
      const token = await getIdToken();
      const response = await fetch(`/api/agent/tours/${tourId}/stops/${stopId}`, {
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

      setStops(stops.filter((s) => s.id !== stopId));
      toast.success("Stop deleted");
    } catch (error) {
      console.error("Error deleting stop:", error);
      toast.error("Failed to delete stop");
    }
  };

  const handleEditStop = (stop: TourStopDoc) => {
    setEditingStop(stop);
    setShowStopEditor(true);
  };

  const handleStopSaved = (savedStop: TourStopDoc) => {
    if (editingStop) {
      // Update existing stop
      setStops(stops.map((s) => (s.id === savedStop.id ? savedStop : s)));
    } else {
      // Add new stop
      setStops([...stops, savedStop]);
    }
    setShowStopEditor(false);
    setEditingStop(null);
  };

  const handleStopDeleted = (stopId: string) => {
    setStops(stops.filter((s) => s.id !== stopId));
    setShowStopEditor(false);
    setEditingStop(null);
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
              <h1 className="text-3xl font-bold">Edit Tour</h1>
              <Badge variant={tour.status === TourStatus.PUBLISHED ? "default" : "secondary"}>
                {tour.status}
              </Badge>
            </div>
            <p className="text-muted-foreground">{tour.title}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {tour.status === TourStatus.DRAFT ? (
            <Button
              onClick={handlePublish}
              disabled={isPublishing || stops.length === 0}
            >
              {isPublishing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              Publish
            </Button>
          ) : (
            <Button variant="outline" onClick={handleUnpublish} disabled={isPublishing}>
              {isPublishing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Unpublish
            </Button>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={isDeleting}>
                {isDeleting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="mr-2 h-4 w-4" />
                )}
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Tour?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete the
                  tour and all its stops.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <Tabs defaultValue="details" className="space-y-6">
        <TabsList>
          <TabsTrigger value="details">Tour Details</TabsTrigger>
          <TabsTrigger value="stops">
            Stops ({stops.length})
          </TabsTrigger>
        </TabsList>

        {/* Tour Details Tab */}
        <TabsContent value="details">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Basic Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Tour Title</Label>
                      <Input
                        id="title"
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
                        rows={5}
                        {...register("description")}
                        disabled={isSaving}
                      />
                      {errors.description && (
                        <p className="text-sm text-destructive">{errors.description.message}</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Location & Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="city">City</Label>
                        <Input id="city" {...register("city")} disabled={isSaving} />
                        {errors.city && (
                          <p className="text-sm text-destructive">{errors.city.message}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="country">Country</Label>
                        <Input id="country" {...register("country")} disabled={isSaving} />
                        {errors.country && (
                          <p className="text-sm text-destructive">{errors.country.message}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-2">
                        <Label>Category</Label>
                        <Select
                          value={watchCategory}
                          onValueChange={(v) => setValue("category", v as TourCategory, { shouldDirty: true })}
                          disabled={isSaving}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((cat) => (
                              <SelectItem key={cat.value} value={cat.value}>
                                {cat.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Difficulty</Label>
                        <Select
                          value={watchDifficulty}
                          onValueChange={(v) => setValue("difficulty", v as Difficulty, { shouldDirty: true })}
                          disabled={isSaving}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {difficulties.map((diff) => (
                              <SelectItem key={diff.value} value={diff.value}>
                                {diff.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Language</Label>
                        <Select
                          value={watchLanguage}
                          onValueChange={(v) => setValue("language", v, { shouldDirty: true })}
                          disabled={isSaving}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {languages.map((lang) => (
                              <SelectItem key={lang.value} value={lang.value}>
                                {lang.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Duration & Price</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="estimatedMinutes">Duration (minutes)</Label>
                      <Input
                        id="estimatedMinutes"
                        type="number"
                        {...register("estimatedMinutes")}
                        disabled={isSaving}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="paidPrice">Price (USD)</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                          $
                        </span>
                        <Input
                          id="paidPrice"
                          type="number"
                          step="0.01"
                          className="pl-7"
                          {...register("paidPrice")}
                          disabled={isSaving}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={isSaving || !isDirty}
                    >
                      {isSaving ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="mr-2 h-4 w-4" />
                      )}
                      Save Changes
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </form>
        </TabsContent>

        {/* Stops Tab */}
        <TabsContent value="stops">
          {showStopEditor ? (
            <StopEditor
              tourId={tourId}
              stop={editingStop}
              stopOrder={editingStop?.order ?? stops.length + 1}
              onSave={handleStopSaved}
              onDelete={handleStopDeleted}
              onCancel={() => {
                setShowStopEditor(false);
                setEditingStop(null);
              }}
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Map Section */}
              <MapStopPicker
                stops={stops}
                onAddStop={handleAddStopFromMap}
                onSelectStop={handleSelectStopFromMap}
                onDeleteStop={handleDeleteStopFromMap}
                city={tour.city}
                country={tour.country}
              />

              {/* Stops List Section */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Tour Stops</CardTitle>
                    <CardDescription>
                      Click on the map or use the button to add stops
                    </CardDescription>
                  </div>
                  <Button onClick={handleAddStop} size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Manually
                  </Button>
                </CardHeader>
                <CardContent>
                  {stops.length === 0 ? (
                    <div className="text-center py-12">
                      <MapPin className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No stops yet</h3>
                      <p className="text-muted-foreground mb-4">
                        Click on the map to add your first stop
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[500px] overflow-y-auto">
                      {stops
                        .sort((a, b) => a.order - b.order)
                        .map((stop, index) => (
                          <div
                            key={stop.id}
                            className="flex items-center gap-4 p-4 border rounded-lg hover:bg-muted/50 cursor-pointer"
                            onClick={() => handleEditStop(stop)}
                          >
                            <GripVertical className="h-5 w-5 text-muted-foreground" />
                            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                              {index + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium truncate">{stop.title}</h4>
                              {stop.description && (
                                <p className="text-sm text-muted-foreground truncate">
                                  {stop.description}
                                </p>
                              )}
                            </div>
                            <div className="flex gap-2 text-xs text-muted-foreground">
                              {stop.audioUrl && <Badge variant="outline">Audio</Badge>}
                              {stop.photos && stop.photos.length > 0 && (
                                <Badge variant="outline">{stop.photos.length} Photos</Badge>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
