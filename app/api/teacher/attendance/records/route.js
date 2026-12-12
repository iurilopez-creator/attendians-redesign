import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (user.role !== "teacher" || (user.approvalStatus && user.approvalStatus !== "approved")) {
    return Response.json({ error: "Approved teacher access required." }, { status: 403 });
  }

  const params = new URL(request.url).searchParams;
  const subject = params.get("subject") || "";
  const section = params.get("section") || "";
  const status = params.get("status") || "";
  const date = params.get("date") || "";
  const search = params.get("search")?.trim() || "";
  if (date && !isValidDate(date)) return Response.json({ error: "A valid date is required." }, { status: 400 });
  if (status && !["Present", "Absent", "Late"].includes(status)) {
    return Response.json({ error: "Invalid attendance status." }, { status: 400 });
  }

  const records = await prisma.attendance.findMany({
    where: {
      teacherId: user.id,
      ...(subject ? { subject } : {}),
      ...(section ? { section } : {}),
      ...(status ? { status } : {}),
      ...(date ? { date } : {}),
      ...(search ? {
        student: {
          is: {
            OR: [
              { fullName: { contains: search } },
              { studentNumber: { contains: search } },
            ],
          },
        },
      } : {}),
    },
    include: {
      student: { select: { id: true, fullName: true, studentNumber: true } },
    },
    orderBy: [{ date: "desc" }, { updatedAt: "desc" }],
  });
  return Response.json({ records });
}
