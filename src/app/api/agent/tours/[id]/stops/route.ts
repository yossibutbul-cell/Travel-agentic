import { NextRequest, NextResponse } from "next/server";
import { verifyIdToken } from "@/lib/firebase-admin";
import { getAgentByUserId, getTourById, getTourStops, createTourStop } from "@/lib/firestore-admin";

// GET /api/agent/tours/[id]/stops - Get all stops for a tour
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: tourId } = await params;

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

    // Get tour and verify ownership
    const tour = await getTourById(tourId);
    if (!tour) {
      return NextResponse.json({ error: "Tour not found" }, { status: 404 });
    }

    if (tour.agentId !== agent.id) {
      return NextResponse.json(
        { error: "You don't have permission to access this tour" },
        { status: 403 }
      );
    }

    // Get stops
    const stops = await getTourStops(tourId);

    return NextResponse.json({ stops });
  } catch (error) {
    console.error("Error fetching stops:", error);
    return NextResponse.json(
      { error: "Failed to fetch stops" },
      { status: 500 }
    );
  }
}

// POST /api/agent/tours/[id]/stops - Create a new stop
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: tourId } = await params;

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

    // Get tour and verify ownership
    const tour = await getTourById(tourId);
    if (!tour) {
      return NextResponse.json({ error: "Tour not found" }, { status: 404 });
    }

    if (tour.agentId !== agent.id) {
      return NextResponse.json(
        { error: "You don't have permission to modify this tour" },
        { status: 403 }
      );
    }

    // Parse request body
    const body = await request.json();
    const {
      order,
      latitude,
      longitude,
      title,
      description,
      audioUrl,
      audioDuration,
      photos,
      videoUrl,
      tips,
      estimatedMinutes,
      triggerRadiusM,
    } = body;

    // Validate required fields
    if (!title || latitude === undefined || longitude === undefined) {
      return NextResponse.json(
        { error: "Missing required fields: title, latitude, longitude" },
        { status: 400 }
      );
    }

    // Create stop
    const stop = await createTourStop(tourId, {
      order: order || 1,
      latitude: Number(latitude),
      longitude: Number(longitude),
      title,
      description: description || null,
      audioUrl: audioUrl || null,
      audioDuration: audioDuration ? Number(audioDuration) : null,
      photos: photos || [],
      videoUrl: videoUrl || null,
      tips: tips || null,
      estimatedMinutes: estimatedMinutes ? Number(estimatedMinutes) : null,
      triggerRadiusM: triggerRadiusM ? Number(triggerRadiusM) : 30,
    });

    return NextResponse.json({
      success: true,
      stop,
      message: "Stop created successfully",
    });
  } catch (error) {
    console.error("Error creating stop:", error);
    return NextResponse.json(
      { error: "Failed to create stop" },
      { status: 500 }
    );
  }
}
