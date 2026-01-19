import { NextRequest, NextResponse } from "next/server";
import { verifyIdToken } from "@/lib/firebase-admin";
import { getAgentByUserId } from "@/lib/firestore-admin";
import { getToursByAgent, createTour } from "@/lib/firestore-admin";
import { TourCategory, Difficulty } from "@/lib/firestore/types";

// GET /api/agent/tours - Get all tours for the authenticated agent
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Missing or invalid authorization header" },
        { status: 401 }
      );
    }

    const token = authHeader.split("Bearer ")[1];
    const { uid, error: tokenError } = await verifyIdToken(token);

    if (tokenError || !uid) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // Get agent
    const agent = await getAgentByUserId(uid);
    if (!agent) {
      return NextResponse.json(
        { error: "Agent profile not found" },
        { status: 404 }
      );
    }

    // Get tours
    const tours = await getToursByAgent(agent.id);

    // TODO: Add stops count and starts count to each tour
    const toursWithStats = tours.map((tour) => ({
      ...tour,
      stopsCount: 0,
      startsCount: 0,
    }));

    return NextResponse.json({ tours: toursWithStats });
  } catch (error) {
    console.error("Error fetching agent tours:", error);
    return NextResponse.json(
      { error: "Failed to fetch tours" },
      { status: 500 }
    );
  }
}

// POST /api/agent/tours - Create a new tour
export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Missing or invalid authorization header" },
        { status: 401 }
      );
    }

    const token = authHeader.split("Bearer ")[1];
    const { uid, error: tokenError } = await verifyIdToken(token);

    if (tokenError || !uid) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // Get agent
    const agent = await getAgentByUserId(uid);
    if (!agent) {
      return NextResponse.json(
        { error: "Agent profile not found. Please register as an agent first." },
        { status: 404 }
      );
    }

    // Parse request body
    const body = await request.json();
    const {
      title,
      description,
      coverImage,
      city,
      country,
      category,
      difficulty,
      language,
      estimatedMinutes,
      paidPrice,
    } = body;

    // Validate required fields
    if (!title || !description || !city || !country || !category || !difficulty || !language) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate enums
    if (!Object.values(TourCategory).includes(category)) {
      return NextResponse.json(
        { error: "Invalid category" },
        { status: 400 }
      );
    }

    if (!Object.values(Difficulty).includes(difficulty)) {
      return NextResponse.json(
        { error: "Invalid difficulty" },
        { status: 400 }
      );
    }

    // Create tour
    const tour = await createTour(agent.id, {
      title,
      description,
      coverImage: coverImage || "/images/default-tour.jpg",
      city,
      country,
      category,
      difficulty,
      language,
      estimatedMinutes: Number(estimatedMinutes) || 60,
      distanceMeters: null,
      paidPrice: Number(paidPrice) || 0,
    });

    return NextResponse.json({
      success: true,
      tour,
      message: "Tour created successfully",
    });
  } catch (error) {
    console.error("Error creating tour:", error);
    return NextResponse.json(
      { error: "Failed to create tour" },
      { status: 500 }
    );
  }
}
