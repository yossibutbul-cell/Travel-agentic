"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { ArrowLeft, Loader2, Upload } from "lucide-react";
import Link from "next/link";
import { TourCategory, Difficulty } from "@/lib/firestore/types";
import { toast } from "sonner";
import { StartingPointPicker } from "@/components/dashboard/StartingPointPicker";

const createTourSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(100),
  description: z.string().min(20, "Description must be at least 20 characters").max(2000),
  city: z.string().min(2, "City is required"),
  country: z.string().min(2, "Country is required"),
  category: z.nativeEnum(TourCategory),
  difficulty: z.nativeEnum(Difficulty),
  language: z.string().min(2, "Language is required"),
  estimatedMinutes: z.coerce.number().min(5, "Duration must be at least 5 minutes").max(480),
  paidPrice: z.coerce.number().min(0, "Price cannot be negative"),
});

type CreateTourFormData = z.infer<typeof createTourSchema>;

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
  { value: Difficulty.EASY, label: "Easy - Flat terrain, slow pace" },
  { value: Difficulty.MODERATE, label: "Moderate - Some hills, medium pace" },
  { value: Difficulty.CHALLENGING, label: "Challenging - Steep hills, fast pace" },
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

export default function NewTourPage() {
  const router = useRouter();
  const { getIdToken } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [coverImage, setCoverImage] = useState<string>("");
  const [startingPoint, setStartingPoint] = useState<{ lat: number; lng: number } | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateTourFormData>({
    resolver: zodResolver(createTourSchema),
    defaultValues: {
      language: "en",
      category: TourCategory.HISTORICAL,
      difficulty: Difficulty.MODERATE,
      estimatedMinutes: 60,
      paidPrice: 0,
    },
  });

  const watchCategory = watch("category");
  const watchDifficulty = watch("difficulty");
  const watchLanguage = watch("language");
  const watchCity = watch("city");
  const watchCountry = watch("country");

  const onSubmit = async (data: CreateTourFormData) => {
    if (!startingPoint) {
      toast.error("Please select a starting point on the map");
      return;
    }

    setIsLoading(true);

    try {
      const token = await getIdToken();

      // Step 1: Create the tour
      const tourResponse = await fetch("/api/agent/tours", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...data,
          coverImage: coverImage || "/images/default-tour.jpg",
        }),
      });

      const tourResult = await tourResponse.json();

      if (!tourResponse.ok) {
        toast.error(tourResult.error || "Failed to create tour");
        return;
      }

      const tourId = tourResult.tour.id;

      // Step 2: Create the first stop (starting point)
      const stopResponse = await fetch(`/api/agent/tours/${tourId}/stops`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          order: 1,
          latitude: startingPoint.lat,
          longitude: startingPoint.lng,
          title: "Starting Point",
          description: "This is where the tour begins.",
        }),
      });

      const stopResult = await stopResponse.json();

      if (!stopResponse.ok) {
        // Tour was created but stop failed - still redirect to edit
        toast.warning("Tour created, but there was an issue adding the starting point. You can add it manually.");
        router.push(`/dashboard/tours/${tourId}/edit`);
        return;
      }

      toast.success("Tour created with starting point!");
      router.push(`/dashboard/tours/${tourId}/edit`);
    } catch (error) {
      console.error("Error creating tour:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/tours">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Create New Tour</h1>
          <p className="text-muted-foreground">
            Set up the basic details and starting point for your walking tour
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>
                  Give your tour a compelling title and description
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Tour Title *</Label>
                  <Input
                    id="title"
                    placeholder="e.g., Historic Old Town Walking Tour"
                    {...register("title")}
                    disabled={isLoading}
                  />
                  {errors.title && (
                    <p className="text-sm text-destructive">{errors.title.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe what makes this tour special, what travelers will see and experience..."
                    rows={5}
                    {...register("description")}
                    disabled={isLoading}
                  />
                  {errors.description && (
                    <p className="text-sm text-destructive">{errors.description.message}</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Location */}
            <Card>
              <CardHeader>
                <CardTitle>Location</CardTitle>
                <CardDescription>
                  Where does this tour take place?
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      placeholder="e.g., Paris"
                      {...register("city")}
                      disabled={isLoading}
                    />
                    {errors.city && (
                      <p className="text-sm text-destructive">{errors.city.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="country">Country *</Label>
                    <Input
                      id="country"
                      placeholder="e.g., France"
                      {...register("country")}
                      disabled={isLoading}
                    />
                    {errors.country && (
                      <p className="text-sm text-destructive">{errors.country.message}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Starting Point Map */}
            <StartingPointPicker
              onLocationSelect={(lat, lng) => setStartingPoint({ lat, lng })}
              onLocationClear={() => setStartingPoint(null)}
              selectedLocation={startingPoint}
              city={watchCity}
              country={watchCountry}
            />

            {/* Tour Details */}
            <Card>
              <CardHeader>
                <CardTitle>Tour Details</CardTitle>
                <CardDescription>
                  Help travelers understand what to expect
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Category *</Label>
                    <Select
                      value={watchCategory}
                      onValueChange={(v) => setValue("category", v as TourCategory)}
                      disabled={isLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {cat.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.category && (
                      <p className="text-sm text-destructive">{errors.category.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Difficulty *</Label>
                    <Select
                      value={watchDifficulty}
                      onValueChange={(v) => setValue("difficulty", v as Difficulty)}
                      disabled={isLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select difficulty" />
                      </SelectTrigger>
                      <SelectContent>
                        {difficulties.map((diff) => (
                          <SelectItem key={diff.value} value={diff.value}>
                            {diff.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.difficulty && (
                      <p className="text-sm text-destructive">{errors.difficulty.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Language *</Label>
                    <Select
                      value={watchLanguage}
                      onValueChange={(v) => setValue("language", v)}
                      disabled={isLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        {languages.map((lang) => (
                          <SelectItem key={lang.value} value={lang.value}>
                            {lang.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.language && (
                      <p className="text-sm text-destructive">{errors.language.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="estimatedMinutes">Duration (minutes) *</Label>
                    <Input
                      id="estimatedMinutes"
                      type="number"
                      min={5}
                      max={480}
                      {...register("estimatedMinutes")}
                      disabled={isLoading}
                    />
                    {errors.estimatedMinutes && (
                      <p className="text-sm text-destructive">{errors.estimatedMinutes.message}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Cover Image */}
            <Card>
              <CardHeader>
                <CardTitle>Cover Image</CardTitle>
                <CardDescription>
                  Add an attractive cover photo
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="border-2 border-dashed rounded-lg p-6 text-center">
                  {coverImage ? (
                    <div className="space-y-2">
                      <img
                        src={coverImage}
                        alt="Cover preview"
                        className="w-full aspect-video object-cover rounded"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setCoverImage("")}
                      >
                        Remove
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Image upload coming soon
                      </p>
                      <p className="text-xs text-muted-foreground">
                        For now, a default image will be used
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Pricing */}
            <Card>
              <CardHeader>
                <CardTitle>Pricing</CardTitle>
                <CardDescription>
                  Set your tour price (0 for free)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="paidPrice">Price (USD)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                      $
                    </span>
                    <Input
                      id="paidPrice"
                      type="number"
                      min={0}
                      step={0.01}
                      className="pl-7"
                      {...register("paidPrice")}
                      disabled={isLoading}
                    />
                  </div>
                  {errors.paidPrice && (
                    <p className="text-sm text-destructive">{errors.paidPrice.message}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Set to 0 to offer the tour for free
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardContent className="pt-6">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading || !startingPoint}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating Tour...
                    </>
                  ) : (
                    "Create Tour"
                  )}
                </Button>
                {!startingPoint && (
                  <p className="text-xs text-amber-600 text-center mt-2">
                    Please select a starting point on the map
                  </p>
                )}
                <p className="text-xs text-muted-foreground text-center mt-2">
                  You can add more stops and publish after creating
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
