import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

function validTime(value) {
  return value === "" || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

async function getAuthorizedRecord(user, id) {
  return prisma.attendance.findFirst({
    where: { id, teacherId: user.id },
    select: { id: true, classId: true },
  });
}

export async function PATCH(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (user.role !== "teacher" || (user.approvalStatus && user.approvalStatus !== "approved")) {
    return Response.json({ error: "Approved teacher access required." }, { status: 403 });
  }
  const { id } = await params;
  const record = await getAuthorizedRecord(user, id);
  if (!record) return Response.json({ error: "Attendance record not found." }, { status: 404 });

  let input;
  try { input = await request.json(); } catch { return Response.json({ error: "Invalid request body." }, { status: 400 }); }
  const status = String(input.status || "");
  const timeIn = String(input.timeIn || "");
  const timeOut = String(input.timeOut || "");
  if (!["Present", "Absent", "Late"].includes(status) || !validTime(timeIn) || !validTime(timeOut)) {
    return Response.json({ error: "Provide a valid status and time values." }, { status: 400 });
  }
  const updated = await prisma.attendance.update({
    where: { id },
    data: {
      status,
      timeIn: status === "Absent" ? null : timeIn || null,
      timeOut: status === "Absent" ? null : timeOut || null,
    },
    include: { student: { select: { id: true, fullName: true, studentNumber: true } } },
  });
  return Response.json({ record: updated });
}

export async function DELETE(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (user.role !== "teacher" || (user.approvalStatus && user.approvalStatus !== "approved")) {
    return Response.json({ error: "Approved teacher access required." }, { status: 403 });
  }
  const { id } = await params;
  const record = await getAuthorizedRecord(user, id);
  if (!record) return Response.json({ error: "Attendance record not found." }, { status: 404 });
  await prisma.attendance.delete({ where: { id } });
  return Response.json({ deleted: true });
}
