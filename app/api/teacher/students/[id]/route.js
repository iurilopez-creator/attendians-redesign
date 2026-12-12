import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

async function authorized() {
  const user = await getCurrentUser();
  if (!user) return { response: Response.json({ error: "Sign in required." }, { status: 401 }) };
  if (user.role !== "teacher" || (user.approvalStatus && user.approvalStatus !== "approved")) {
    return { response: Response.json({ error: "Approved teacher access required." }, { status: 403 }) };
  }
  return {};
}

export async function PATCH(request, { params }) {
  const access = await authorized();
  if (access.response) return access.response;
  const { id } = await params;
  const existing = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!existing || existing.role !== "student") return Response.json({ error: "Student not found." }, { status: 404 });
  let input;
  try { input = await request.json(); } catch { return Response.json({ error: "Invalid request body." }, { status: 400 }); }
  const data = {};
  for (const [key, value] of Object.entries({
    fullName: String(input.fullName || "").trim(),
    studentNumber: String(input.studentNumber || "").trim(),
    email: String(input.email || "").trim().toLowerCase(),
    course: String(input.course || input.program || "").trim(),
    yearLevel: String(input.yearLevel || "").trim(),
    section: String(input.section || "").trim(),
  })) {
    if (value) data[key] = value;
  }
  if (data.course) data.program = data.course;
  if (String(input.password || "").trim()) {
    if (String(input.password).length < 8) return Response.json({ error: "Password must contain at least 8 characters." }, { status: 400 });
    data.passwordHash = await bcrypt.hash(String(input.password), 12);
  }
  try {
    const student = await prisma.user.update({ where: { id }, data });
    if (student.role !== "student") return Response.json({ error: "The selected account is not a student." }, { status: 404 });
    const { passwordHash, ...safeStudent } = student;
    return Response.json({ student: safeStudent });
  } catch (error) {
    if (error.code === "P2002") return Response.json({ error: "That email or student ID is already in use." }, { status: 409 });
    if (error.code === "P2025") return Response.json({ error: "Student not found." }, { status: 404 });
    return Response.json({ error: "Could not update the student." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const access = await authorized();
  if (access.response) return access.response;
  const { id } = await params;
  const existing = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!existing || existing.role !== "student") return Response.json({ error: "Student not found." }, { status: 404 });
  try {
    const student = await prisma.user.update({
      where: { id },
      data: { archived: true },
    });
    if (student.role !== "student") return Response.json({ error: "The selected account is not a student." }, { status: 404 });
    return Response.json({ archived: true });
  } catch (error) {
    if (error.code === "P2025") return Response.json({ error: "Student not found." }, { status: 404 });
    return Response.json({ error: "Could not archive the student." }, { status: 500 });
  }
}
