"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { TourCard } from "@/components/tours/TourCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, X, Loader2 } from "lucide-react";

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
}

const categories = [
  { value: "HISTORICAL", label: "Historical" },
  { value: "FOOD_DRINK", label: "Food & Drink" },
  { value: "ART_CULTURE", label: "Art & Culture" },
  { value: "NATURE", label: "Nature" },
  { value: "ARCHITECTURE", label: "Architecture" },
  { value: "NIGHTLIFE", label: "Nightlife" },
  { value: "HIDDEN_GEMS", label: "Hidden Gems" },
  { value: "PHOTOGRAPHY", label: "Photography" },
];

const difficulties = [
  { value: "EASY", label: "Easy" },
  { value: "MODERATE", label: "Moderate" },
  { value: "CHALLENGING", label: "Challenging" },
];

export default function ToursPage() {
  const searchParams = useSearchParams();
  const [tours, setTours] = useState<Tour[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);

  // Filters
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [difficulty, setDifficulty] = useState(
    searchParams.get("difficulty") || "all"
  );
  const [sortBy, setSortBy] = useState("newest");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    async function fetchTours() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (search) params.set("search", search);
        if (category && category !== "all") params.set("category", category);
        if (difficulty && difficulty !== "all") params.set("difficulty", difficulty);
        params.set("sortBy", sortBy);
        params.set("page", currentPage.toString());

        const response = await fetch(`/api/tours?${params.toString()}`);
        const data = await response.json();

        if (data.success) {
          setTours(data.data.items);
          setTotalPages(data.data.totalPages);
        }
      } catch (error) {
        console.error("Error fetching tours:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchTours();
  }, [search, category, difficulty, sortBy, currentPage]);

  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    setDifficulty("all");
    setCurrentPage(1);
  };

  const hasActiveFilters = search || (category && category !== "all") || (difficulty && difficulty !== "all");

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 pb-20 md:pb-8">
        <div className="container px-4 py-6 mx-auto">
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold mb-2">Explore Tours</h1>
            <p className="text-muted-foreground">
              Discover amazing self-guided walking tours
            </p>
          </div>

          {/* Search & Filters */}
          <div className="space-y-4 mb-6">
            {/* Search Bar */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tours, cities, countries..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-9"
                />
              </div>
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="md:hidden"
              >
                <Filter className="h-4 w-4" />
              </Button>
            </div>

            {/* Desktop Filters */}
            <div
              className={`flex flex-wrap gap-3 ${showFilters ? "block" : "hidden md:flex"}`}
            >
              <Select
                value={category}
                onValueChange={(v) => {
                  setCategory(v);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={difficulty}
                onValueChange={(v) => {
                  setDifficulty(v);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  {difficulties.map((diff) => (
                    <SelectItem key={diff.value} value={diff.value}>
                      {diff.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest</SelectItem>
                  <SelectItem value="popular">Most Popular</SelectItem>
                  <SelectItem value="price_low">Price: Low to High</SelectItem>
                  <SelectItem value="price_high">Price: High to Low</SelectItem>
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button variant="ghost" onClick={clearFilters} className="h-10">
                  <X className="h-4 w-4 mr-1" />
                  Clear filters
                </Button>
              )}
            </div>

            {/* Active Filter Tags */}
            {hasActiveFilters && (
              <div className="flex flex-wrap gap-2">
                {search && (
                  <Badge variant="secondary" className="gap-1">
                    Search: {search}
                    <button onClick={() => setSearch("")}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                )}
                {category && category !== "all" && (
                  <Badge variant="secondary" className="gap-1">
                    {categories.find((c) => c.value === category)?.label}
                    <button onClick={() => setCategory("all")}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                )}
                {difficulty && difficulty !== "all" && (
                  <Badge variant="secondary" className="gap-1">
                    {difficulties.find((d) => d.value === difficulty)?.label}
                    <button onClick={() => setDifficulty("all")}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Tours Grid */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : tours.length > 0 ? (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {tours.map((tour) => (
                  <TourCard key={tour.id} tour={tour} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-8">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <span className="flex items-center px-4 text-sm text-muted-foreground">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12">
              <p className="text-xl font-semibold mb-2">No tours found</p>
              <p className="text-muted-foreground mb-4">
                {hasActiveFilters
                  ? "Try adjusting your filters"
                  : "Check back later for new tours"}
              </p>
              {hasActiveFilters && (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </div>
          )}
        </div>
      </main>

      <MobileNav />
    </div>
  );
}
