import { NextRequest, NextResponse } from "next/server";
import { verifyIdToken } from "@/lib/firebase-admin";
import { getUserById, updateUser, createAgent, getAgentByUserId } from "@/lib/firestore-admin";
import { UserRole } from "@/lib/firestore/types";

export async function POST(request: NextRequest) {
  try {
    // Get the authorization header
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
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 401 }
      );
    }

    // Get the request body
    const body = await request.json();
    const { bio, website, instagram, youtube } = body;

    // Check if user exists
    const existingUser = await getUserById(uid);
    if (!existingUser) {
      return NextResponse.json(
        { error: "User not found. Please sign up first." },
        { status: 404 }
      );
    }

    // Check if already an agent
    const existingAgent = await getAgentByUserId(uid);
    if (existingAgent) {
      return NextResponse.json(
        { error: "User is already registered as an agent" },
        { status: 400 }
      );
    }

    // Update user role to AGENT
    await updateUser(uid, { role: UserRole.AGENT });

    // Create agent profile
    const agent = await createAgent({
      userId: uid,
      bio: bio || null,
      website: website || null,
      instagram: instagram || null,
      youtube: youtube || null,
      verified: false,
      stripeAccountId: null,
    });

    return NextResponse.json({
      success: true,
      data: {
        agent,
        message: "Agent profile created successfully",
      },
    });
  } catch (error) {
    console.error("Error creating agent:", error);
    return NextResponse.json(
      { error: "Failed to create agent profile" },
      { status: 500 }
    );
  }
}
