import { NextRequest, NextResponse } from "next/server";
import { verifyIdToken } from "@/lib/firebase-admin";
import {
  getAgentByUserId,
  getTourById,
  getStopById,
  updateTourStop,
  deleteTourStop,
} from "@/lib/firestore-admin";

// GET /api/agent/tours/[id]/stops/[stopId] - Get a single stop
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; stopId: string }> }
) {
  try {
    const { id: tourId, stopId } = await params;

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

    // Get stop
    const stop = await getStopById(tourId, stopId);
    if (!stop) {
      return NextResponse.json({ error: "Stop not found" }, { status: 404 });
    }

    return NextResponse.json({ stop });
  } catch (error) {
    console.error("Error fetching stop:", error);
    return NextResponse.json(
      { error: "Failed to fetch stop" },
      { status: 500 }
    );
  }
}

// PUT /api/agent/tours/[id]/stops/[stopId] - Update a stop
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; stopId: string }> }
) {
  try {
    const { id: tourId, stopId } = await params;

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

    // Verify stop exists
    const existingStop = await getStopById(tourId, stopId);
    if (!existingStop) {
      return NextResponse.json({ error: "Stop not found" }, { status: 404 });
    }

    // Parse request body
    const body = await request.json();
    const updateData: Record<string, unknown> = {};

    // Only include fields that are provided
    if (body.order !== undefined) updateData.order = Number(body.order);
    if (body.latitude !== undefined) updateData.latitude = Number(body.latitude);
    if (body.longitude !== undefined) updateData.longitude = Number(body.longitude);
    if (body.title !== undefined) updateData.title = body.title;
    if (body.description !== undefined) updateData.description = body.description || null;
    if (body.audioUrl !== undefined) updateData.audioUrl = body.audioUrl || null;
    if (body.audioDuration !== undefined) updateData.audioDuration = body.audioDuration ? Number(body.audioDuration) : null;
    if (body.photos !== undefined) updateData.photos = body.photos || [];
    if (body.videoUrl !== undefined) updateData.videoUrl = body.videoUrl || null;
    if (body.tips !== undefined) updateData.tips = body.tips || null;
    if (body.estimatedMinutes !== undefined) updateData.estimatedMinutes = body.estimatedMinutes ? Number(body.estimatedMinutes) : null;
    if (body.triggerRadiusM !== undefined) updateData.triggerRadiusM = body.triggerRadiusM ? Number(body.triggerRadiusM) : 30;

    // Update stop
    await updateTourStop(tourId, stopId, updateData);

    // Get updated stop
    const updatedStop = await getStopById(tourId, stopId);

    return NextResponse.json({
      success: true,
      stop: updatedStop,
      message: "Stop updated successfully",
    });
  } catch (error) {
    console.error("Error updating stop:", error);
    return NextResponse.json(
      { error: "Failed to update stop" },
      { status: 500 }
    );
  }
}

// DELETE /api/agent/tours/[id]/stops/[stopId] - Delete a stop
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; stopId: string }> }
) {
  try {
    const { id: tourId, stopId } = await params;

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

    // Verify stop exists
    const existingStop = await getStopById(tourId, stopId);
    if (!existingStop) {
      return NextResponse.json({ error: "Stop not found" }, { status: 404 });
    }

    // Delete stop
    await deleteTourStop(tourId, stopId);

    return NextResponse.json({
      success: true,
      message: "Stop deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting stop:", error);
    return NextResponse.json(
      { error: "Failed to delete stop" },
      { status: 500 }
    );
  }
}
