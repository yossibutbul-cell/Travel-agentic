import { NextRequest, NextResponse } from "next/server";
import { verifyIdToken } from "@/lib/firebase-admin";
import { getAgentByUserId, getTourById, getTourStops, updateTour, deleteTour } from "@/lib/firestore-admin";
import { TourCategory, Difficulty, TourStatus } from "@/lib/firestore/types";

// GET /api/agent/tours/[id] - Get a single tour with stops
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

    // Get tour
    const tour = await getTourById(tourId);
    if (!tour) {
      return NextResponse.json({ error: "Tour not found" }, { status: 404 });
    }

    // Verify ownership
    if (tour.agentId !== agent.id) {
      return NextResponse.json(
        { error: "You don't have permission to access this tour" },
        { status: 403 }
      );
    }

    // Get stops
    const stops = await getTourStops(tourId);

    return NextResponse.json({
      tour: {
        ...tour,
        stops,
        stopsCount: stops.length,
        startsCount: 0, // TODO: Implement
        averageRating: null, // TODO: Implement
      },
    });
  } catch (error) {
    console.error("Error fetching tour:", error);
    return NextResponse.json(
      { error: "Failed to fetch tour" },
      { status: 500 }
    );
  }
}

// PUT /api/agent/tours/[id] - Update a tour
export async function PUT(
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

    // Get tour
    const tour = await getTourById(tourId);
    if (!tour) {
      return NextResponse.json({ error: "Tour not found" }, { status: 404 });
    }

    // Verify ownership
    if (tour.agentId !== agent.id) {
      return NextResponse.json(
        { error: "You don't have permission to modify this tour" },
        { status: 403 }
      );
    }

    // Parse request body
    const body = await request.json();
    const updateData: Record<string, unknown> = {};

    // Only include fields that are provided
    if (body.title !== undefined) updateData.title = body.title;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.coverImage !== undefined) updateData.coverImage = body.coverImage;
    if (body.city !== undefined) updateData.city = body.city;
    if (body.country !== undefined) updateData.country = body.country;
    if (body.language !== undefined) updateData.language = body.language;
    if (body.estimatedMinutes !== undefined) updateData.estimatedMinutes = Number(body.estimatedMinutes);
    if (body.distanceMeters !== undefined) updateData.distanceMeters = body.distanceMeters;
    if (body.paidPrice !== undefined) updateData.paidPrice = Number(body.paidPrice);

    // Validate and update category
    if (body.category !== undefined) {
      if (!Object.values(TourCategory).includes(body.category)) {
        return NextResponse.json({ error: "Invalid category" }, { status: 400 });
      }
      updateData.category = body.category;
    }

    // Validate and update difficulty
    if (body.difficulty !== undefined) {
      if (!Object.values(Difficulty).includes(body.difficulty)) {
        return NextResponse.json({ error: "Invalid difficulty" }, { status: 400 });
      }
      updateData.difficulty = body.difficulty;
    }

    // Validate and update status
    if (body.status !== undefined) {
      if (!Object.values(TourStatus).includes(body.status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }

      // If publishing, check if tour has at least one stop
      if (body.status === TourStatus.PUBLISHED) {
        const stops = await getTourStops(tourId);
        if (stops.length === 0) {
          return NextResponse.json(
            { error: "Cannot publish a tour without any stops" },
            { status: 400 }
          );
        }
      }

      updateData.status = body.status;
    }

    // Update tour
    await updateTour(tourId, updateData);

    // Get updated tour
    const updatedTour = await getTourById(tourId);
    const stops = await getTourStops(tourId);

    return NextResponse.json({
      success: true,
      tour: {
        ...updatedTour,
        stops,
        stopsCount: stops.length,
      },
      message: "Tour updated successfully",
    });
  } catch (error) {
    console.error("Error updating tour:", error);
    return NextResponse.json(
      { error: "Failed to update tour" },
      { status: 500 }
    );
  }
}

// DELETE /api/agent/tours/[id] - Delete a tour
export async function DELETE(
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

    // Get tour
    const tour = await getTourById(tourId);
    if (!tour) {
      return NextResponse.json({ error: "Tour not found" }, { status: 404 });
    }

    // Verify ownership
    if (tour.agentId !== agent.id) {
      return NextResponse.json(
        { error: "You don't have permission to delete this tour" },
        { status: 403 }
      );
    }

    // Delete tour (and its stops)
    await deleteTour(tourId);

    return NextResponse.json({
      success: true,
      message: "Tour deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting tour:", error);
    return NextResponse.json(
      { error: "Failed to delete tour" },
      { status: 500 }
    );
  }
}
