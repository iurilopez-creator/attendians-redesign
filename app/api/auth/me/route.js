import { prisma } from "@/lib/prisma";
import { getCurrentUser, publicUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ user: null, profile: null });

  const profile = user.role === "teacher"
    ? { ...user, classes: await prisma.teacherClass.findMany({
      where: { teacherId: user.id },
      select: { subject: true, program: true, section: true },
      orderBy: [{ subject: "asc" }, { program: "asc" }, { section: "asc" }],
    }) }
    : user;
  return Response.json({ user: publicUser(user), profile: publicUser(profile) });
}