import { NextRequest, NextResponse } from "next/server";
import { verifyIdToken } from "@/lib/firebase-admin";
import {
  getUserById,
  getUserByEmail,
  createUser,
  updateUser,
  getAgentByUserId,
} from "@/lib/firestore-admin";

// POST /api/auth/firebase-sync - Sync Firebase user with Firestore
export async function POST(request: NextRequest) {
  try {
    // Get the authorization header
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { success: false, error: "Missing authorization header" },
        { status: 401 }
      );
    }

    const token = authHeader.split("Bearer ")[1];
    const { uid, email, error } = await verifyIdToken(token);

    if (error || !uid) {
      return NextResponse.json(
        { success: false, error: "Invalid token" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, image } = body;

    // Try to find user by Firebase UID (which is the doc ID) or by email
    let user = await getUserById(uid);

    if (!user && email) {
      user = await getUserByEmail(email);
    }

    if (!user) {
      // Create new user with Firebase UID as document ID
      user = await createUser(uid, {
        email: email || `${uid}@firebase.local`,
        name: name || "User",
        image: image || null,
        role: "USER",
      });
    } else if (user.id !== uid) {
      // User exists with different ID (found by email), update their info
      await updateUser(user.id, {
        image: image || user.image,
        name: name || user.name,
      });
    }

    // Get agent profile if exists
    const agent = await getAgentByUserId(user.id);

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
        role: user.role,
        agentId: agent?.id || null,
      },
    });
  } catch (error) {
    console.error("Firebase sync error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to sync user" },
      { status: 500 }
    );
  }
}
