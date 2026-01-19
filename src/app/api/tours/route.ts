import { NextRequest, NextResponse } from "next/server";
import { getPublishedTours } from "@/lib/firestore-admin";
import { TourCategory, Difficulty } from "@/lib/firestore/types";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || undefined;
    const city = searchParams.get("city") || undefined;
    const country = searchParams.get("country") || undefined;
    const category = searchParams.get("category") as TourCategory | undefined;
    const difficulty = searchParams.get("difficulty") as Difficulty | undefined;
    const freeOnly = searchParams.get("freeOnly") === "true";
    const sortBy = (searchParams.get("sortBy") || "newest") as
      | "newest"
      | "popular"
      | "price_low"
      | "price_high";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") || "12", 10);

    // Validate category and difficulty
    const validCategories = Object.values(TourCategory);
    const validDifficulties = Object.values(Difficulty);

    const filters = {
      search,
      city,
      country,
      category: category && validCategories.includes(category) ? category : undefined,
      difficulty: difficulty && validDifficulties.includes(difficulty) ? difficulty : undefined,
      freeOnly,
      sortBy,
      page,
      pageSize: Math.min(pageSize, 50), // Cap at 50 items per page
    };

    const result = await getPublishedTours(filters);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Error fetching tours:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch tours",
      },
      { status: 500 }
    );
  }
}
