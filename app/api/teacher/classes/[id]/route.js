import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

async function authorized() {
  const user = await getCurrentUser();
  if (!user) return { response: Response.json({ error: "Sign in required." }, { status: 401 }) };
  if (user.role !== "teacher" || (user.approvalStatus && user.approvalStatus !== "approved")) {
    return { response: Response.json({ error: "Approved teacher access required." }, { status: 403 }) };
  }
  return { user };
}

export async function PATCH(request, { params }) {
  const access = await authorized();
  if (access.response) return access.response;
  const { id } = await params;
  let input;
  try { input = await request.json(); } catch { return Response.json({ error: "Invalid request body." }, { status: 400 }); }
  const existing = await prisma.teacherClass.findFirst({ where: { id, teacherId: access.user.id } });
  if (!existing) return Response.json({ error: "Class not found or not assigned to you." }, { status: 404 });
  const subjectCode = String(input.subjectCode || existing.subjectCode || "").trim();
  const subjectName = String(input.subjectName || existing.subjectName || "").trim();
  const subject = subjectName || subjectCode;
  const program = String(input.program || existing.program || "").trim();
  const section = String(input.section || existing.section || "").trim();
  const academicYear = String(input.academicYear || existing.academicYear || "").trim();
  const semester = String(input.semester || existing.semester || "").trim();
  try {
    const item = await prisma.teacherClass.update({ where: { id }, data: { subjectCode, subjectName, subject, program, section, academicYear, semester } });
    return Response.json({ class: item });
  } catch (error) {
    if (error.code === "P2002") return Response.json({ error: "Another class already uses these details." }, { status: 409 });
    return Response.json({ error: "Could not update the class." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const access = await authorized();
  if (access.response) return access.response;
  const { id } = await params;
  const existing = await prisma.teacherClass.findFirst({ where: { id, teacherId: access.user.id } });
  if (!existing) return Response.json({ error: "Class not found or not assigned to you." }, { status: 404 });
  await prisma.teacherClass.update({ where: { id }, data: { archived: true } });
  return Response.json({ archived: true });
}
