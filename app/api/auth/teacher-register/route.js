import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, publicUser } from "@/lib/session";

const personalDomains = new Set(["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com"]);

function validSchoolEmail(email) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
  const domain = email.split("@")[1]?.toLowerCase();
  return Boolean(domain) && !personalDomains.has(domain);
}

export async function POST(request) {
  let input;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const fullName = String(input.fullName || "").trim();
  const email = String(input.email || "").trim().toLowerCase();
  const employeeId = String(input.employeeId || "").trim();
  const department = String(input.department || "").trim();
  const password = String(input.password || "");
  const confirmPassword = String(input.confirmPassword || "");

  if (!fullName || !email || !employeeId || !department || !password || !confirmPassword) {
    return Response.json({ error: "Complete every required field." }, { status: 400 });
  }
  if (!validSchoolEmail(email)) {
    return Response.json({ error: "Enter a valid school email address." }, { status: 400 });
  }
  if (password.length < 8) {
    return Response.json({ error: "Password must contain at least 8 characters." }, { status: 400 });
  }
  if (password !== confirmPassword) {
    return Response.json({ error: "Passwords do not match." }, { status: 400 });
  }
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: "teacher",
        approvalStatus: "approved",
        employeeId,
        department,
        fullName,
      },
    });
    await createSession(user.id);
    return Response.json({
      message: "Teacher account created successfully.",
      user: publicUser(user),
    }, { status: 201 });
  } catch (error) {
    if (error.code === "P2002") {
      return Response.json({ error: "That school email or employee ID is already registered." }, { status: 409 });
    }
    console.error("Teacher registration failed:", error);
    return Response.json({ error: "Could not submit the teacher registration." }, { status: 500 });
  }
}
