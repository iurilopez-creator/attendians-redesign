import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getClassRoster } from "@/lib/class-roster";

async function teacherUser() {
  const user = await getCurrentUser();
  if (!user) return { response: Response.json({ error: "Sign in required." }, { status: 401 }) };
  if (user.role !== "teacher") return { response: Response.json({ error: "Teacher access required." }, { status: 403 }) };
  if (user.approvalStatus && user.approvalStatus !== "approved") return { response: Response.json({ error: "Your teacher account is pending approval." }, { status: 403 }) };
  return { user };
}

export async function GET(request) {
  const access = await teacherUser();
  if (access.response) return access.response;
  const search = new URL(request.url).searchParams.get("search")?.trim() || "";
  const students = await prisma.user.findMany({
    where: {
      role: "student",
      archived: false,
      ...(search ? { OR: [
        { fullName: { contains: search } },
        { studentNumber: { contains: search } },
        { email: { contains: search } },
        { program: { contains: search } },
        { section: { contains: search } },
      ] } : {}),
    },
    orderBy: { fullName: "asc" },
  });
  return Response.json({ students: students.map(({ passwordHash, ...student }) => student) });
}

export async function POST(request) {
  const access = await teacherUser();
  if (access.response) return access.response;
  let input;
  try { input = await request.json(); } catch { return Response.json({ error: "Invalid request body." }, { status: 400 }); }
  const fullName = String(input.fullName || "").trim();
  const studentNumber = String(input.studentNumber || "").trim();
  const email = String(input.email || "").trim().toLowerCase();
  const course = String(input.course || input.program || "").trim();
  const yearLevel = String(input.yearLevel || "").trim();
  const section = String(input.section || "").trim();
  const password = String(input.password || "");
  const classId = String(input.classId || "").trim();
  if (!fullName || !studentNumber || !email || !course || !yearLevel || !section) {
    return Response.json({ error: "Complete all required student fields." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Enter a valid school email address." }, { status: 400 });
  }
  if (password.length < 8) {
    return Response.json({ error: "Password must contain at least 8 characters." }, { status: 400 });
  }
  try {
    const assignedClass = classId ? await prisma.teacherClass.findFirst({
      where: { id: classId, teacherId: access.user.id, archived: false },
      select: { id: true, program: true, section: true, rosterInitialized: true },
    }) : null;
    if (classId && !assignedClass) {
      return Response.json({ error: "Class not found or not assigned to your account." }, { status: 403 });
    }
    if (assignedClass) await getClassRoster(assignedClass);
    const passwordHash = await bcrypt.hash(password, 12);
    const student = await prisma.$transaction(async (transaction) => {
      const createdStudent = await transaction.user.create({
        data: { fullName, studentNumber, email, course, program: course, yearLevel, section, passwordHash, role: "student" },
      });
      if (assignedClass) {
        await transaction.classEnrollment.create({
          data: { classId: assignedClass.id, studentId: createdStudent.id },
        });
      }
      return createdStudent;
    });
    const { passwordHash: _passwordHash, ...safeStudent } = student;
    return Response.json({ student: safeStudent }, { status: 201 });
  } catch (error) {
    if (error.code === "P2002") {
      return Response.json({ error: "That email or student ID is already registered." }, { status: 409 });
    }
    console.error("Student creation failed:", error);
    return Response.json({ error: "Could not create the student." }, { status: 500 });
  }
}
