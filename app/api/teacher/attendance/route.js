import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { getClassRoster } from "@/lib/class-roster";

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validTime(value) {
  return value === "" || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

async function getAssignedTeacher(request) {
  const user = await getCurrentUser();
  if (!user) return { response: Response.json({ error: "Sign in required." }, { status: 401 }) };
  if (user.role !== "teacher") return { response: Response.json({ error: "Teacher access required." }, { status: 403 }) };
  if (user.approvalStatus && user.approvalStatus !== "approved") return { response: Response.json({ error: "Your teacher account is pending approval." }, { status: 403 }) };

  const params = new URL(request.url).searchParams;
  const subject = params.get("subject") || "";
  const program = params.get("program") || "";
  const section = params.get("section") || "";
  if (!subject || !program || !section) {
    return { response: Response.json({ error: "Subject, program, and section are required." }, { status: 400 }) };
  }
  const assignedClass = await prisma.teacherClass.findFirst({
    where: { teacherId: user.id, subject, program, section, archived: false },
  });
  if (!assignedClass) return { response: Response.json({ error: "This class is not assigned to your account." }, { status: 403 }) };
  return { user, subject, program, section, params, assignedClass };
}

export async function GET(request) {
  const access = await getAssignedTeacher(request);
  if (access.response) return access.response;
  const { user, subject, program, section, params, assignedClass } = access;
  const date = params.get("date") || "";
  if (!validDate(date)) return Response.json({ error: "A valid attendance date is required." }, { status: 400 });

  const roster = await getClassRoster(assignedClass);
  const enrollmentIds = roster.map((student) => student.id);
  const [students, records, history] = await prisma.$transaction([
    prisma.user.findMany({
      where: { id: { in: enrollmentIds }, role: "student", archived: false },
      select: { id: true, fullName: true, studentNumber: true, program: true, section: true },
      orderBy: { studentNumber: "asc" },
    }),
    prisma.attendance.findMany({ where: { teacherId: user.id, subject, program, section, date } }),
    prisma.attendance.findMany({ where: { teacherId: user.id }, orderBy: { date: "desc" } }),
  ]);
  return Response.json({ students, records, history });
}

export async function POST(request) {
  let input;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  const access = await getAssignedTeacher(new Request(request.url, { method: "GET" }));
  if (access.response) return access.response;
  const { user, subject, program, section, assignedClass } = access;
  const date = String(input.date || "");
  const rows = Array.isArray(input.records) ? input.records : [];
  if (!validDate(date) || !rows.length) {
    return Response.json({ error: "Choose a valid date and mark at least one student." }, { status: 400 });
  }
  if (rows.some((row) => !row || typeof row.studentId !== "string" || !row.studentId
    || !["Present", "Absent", "Late"].includes(row.status)
    || !validTime(String(row.timeIn || "")) || !validTime(String(row.timeOut || "")))) {
    return Response.json({ error: "Every attendance row needs a student and a valid status." }, { status: 400 });
  }

  const studentIds = [...new Set(rows.map((row) => row.studentId))];
  const roster = await getClassRoster(assignedClass);
  const enrollmentIds = roster.map((student) => student.id);
  const students = await prisma.user.findMany({
    where: {
      id: { in: studentIds },
      role: "student",
      archived: false,
      AND: { id: { in: studentIds.filter((id) => enrollmentIds.includes(id)) } },
    },
    select: { id: true },
  });
  if (students.length !== studentIds.length || studentIds.length !== rows.length) {
    return Response.json({ error: "The list contains an unassigned or duplicate student." }, { status: 403 });
  }

  const attendance = await prisma.$transaction(rows.map((row) => prisma.attendance.upsert({
    where: {
      teacherId_studentId_subject_program_section_date: {
        teacherId: user.id, studentId: row.studentId, subject, program, section, date,
      },
    },
    create: {
      teacherId: user.id, studentId: row.studentId, subject, program, section, date,
      classId: assignedClass.id,
      status: row.status,
      timeIn: row.status === "Absent" ? null : row.timeIn || null,
      timeOut: row.status === "Absent" ? null : row.timeOut || null,
    },
    update: {
      classId: assignedClass.id,
      status: row.status,
      timeIn: row.status === "Absent" ? null : row.timeIn || null,
      timeOut: row.status === "Absent" ? null : row.timeOut || null,
    },
  })));
  return Response.json({ records: attendance });
}

export async function DELETE(request) {
  const access = await getAssignedTeacher(request);
  if (access.response) return access.response;
  const { user, subject, program, section, params } = access;
  const date = params.get("date") || "";
  if (!validDate(date)) return Response.json({ error: "A valid attendance date is required." }, { status: 400 });
  const result = await prisma.attendance.deleteMany({ where: { teacherId: user.id, subject, program, section, date } });
  return Response.json({ deleted: result.count });
}