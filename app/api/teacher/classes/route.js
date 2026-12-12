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

export async function GET() {
  const access = await authorized();
  if (access.response) return access.response;
  const classes = await prisma.teacherClass.findMany({
    where: { teacherId: access.user.id, archived: false },
    include: { _count: { select: { enrollments: true } } },
    orderBy: [{ subject: "asc" }, { section: "asc" }],
  });
  return Response.json({ classes });
}

export async function POST(request) {
  const access = await authorized();
  if (access.response) return access.response;
  let input;
  try { input = await request.json(); } catch { return Response.json({ error: "Invalid request body." }, { status: 400 }); }
  const subjectCode = String(input.subjectCode || "").trim();
  const subjectName = String(input.subjectName || "").trim();
  const section = String(input.section || "").trim();
  const academicYear = String(input.academicYear || "").trim();
  const semester = String(input.semester || "").trim();
  const subject = subjectName || subjectCode;
  const program = String(input.program || "").trim();
  if (!subjectCode || !subjectName || !section || !academicYear || !semester || !program) {
    return Response.json({ error: "Complete all class fields." }, { status: 400 });
  }
  try {
    const item = await prisma.teacherClass.create({
      data: { teacherId: access.user.id, subjectCode, subjectName, subject, program, section, academicYear, semester },
    });
    return Response.json({ class: item }, { status: 201 });
  } catch (error) {
    if (error.code === "P2002") return Response.json({ error: "A class with these details is already assigned to you." }, { status: 409 });
    return Response.json({ error: "Could not create the class." }, { status: 500 });
  }
}
