import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getClassRoster } from "@/lib/class-roster";

async function authorizedClass(classId) {
  const user = await getCurrentUser();
  if (!user) return { response: Response.json({ error: "Sign in required." }, { status: 401 }) };
  if (user.role !== "teacher" || (user.approvalStatus && user.approvalStatus !== "approved")) {
    return { response: Response.json({ error: "Approved teacher access required." }, { status: 403 }) };
  }
  const item = await prisma.teacherClass.findFirst({ where: { id: classId, teacherId: user.id, archived: false } });
  if (!item) return { response: Response.json({ error: "Class not found or not assigned to you." }, { status: 404 }) };
  return { user, item };
}

export async function GET(request, { params }) {
  const { id } = await params;
  const access = await authorizedClass(id);
  if (access.response) return access.response;
  return Response.json({ students: await getClassRoster(access.item) });
}

export async function PUT(request, { params }) {
  const { id } = await params;
  const access = await authorizedClass(id);
  if (access.response) return access.response;
  let input;
  try { input = await request.json(); } catch { return Response.json({ error: "Invalid request body." }, { status: 400 }); }
  const studentIds = Array.isArray(input.studentIds) ? [...new Set(input.studentIds.map(String).filter(Boolean))] : [];
  const students = await prisma.user.findMany({ where: { id: { in: studentIds }, role: "student", archived: false }, select: { id: true } });
  if (students.length !== studentIds.length) return Response.json({ error: "One or more selected students are invalid." }, { status: 400 });
  await prisma.$transaction([
    prisma.classEnrollment.deleteMany({ where: { classId: id } }),
    ...studentIds.map((studentId) => prisma.classEnrollment.create({ data: { classId: id, studentId } })),
    prisma.teacherClass.update({ where: { id }, data: { rosterInitialized: true } }),
  ]);
  return Response.json({ enrolled: studentIds.length });
}
