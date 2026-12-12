import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (user.role !== "student") return Response.json({ error: "Student access required." }, { status: 403 });

  const records = await prisma.attendance.findMany({
    where: { studentId: user.id },
    orderBy: { date: "desc" },
  });
  return Response.json({ records });
}