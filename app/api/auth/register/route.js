import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, publicUser } from "@/lib/session";

export async function POST(request) {
  let input;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const fullName = String(input.fullName || "").trim();
  const studentNumber = String(input.studentNumber || "").trim();
  const program = String(input.program || "").trim();
  const section = String(input.section || "").trim();
  const email = String(input.email || "").trim().toLowerCase();
  const password = String(input.password || "");
  if (!fullName || !studentNumber || !program || !section || !email || password.length < 8) {
    return Response.json({ error: "Complete every field and use a password with at least 8 characters." }, { status: 400 });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, passwordHash, role: "student", fullName, studentNumber, program, section },
    });
    await createSession(user.id);
    return Response.json({ user: publicUser(user) }, { status: 201 });
  } catch (error) {
    if (error.code === "P2002") {
      return Response.json({ error: "That email or student number is already registered." }, { status: 409 });
    }
    console.error("Student registration failed:", error);
    return Response.json({ error: "Could not create the account. Check that the local database is initialized." }, { status: 500 });
  }
}