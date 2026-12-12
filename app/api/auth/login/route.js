import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, publicUser } from "@/lib/session";

export async function POST(request) {
  let input;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email = String(input.email || "").trim().toLowerCase();
  const password = String(input.password || "");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return Response.json({ error: "Email or password is incorrect." }, { status: 401 });
  }
  if (user.archived) {
    return Response.json({ error: "This account is archived. Contact your administrator." }, { status: 403 });
  }
  if (user.role === "teacher" && user.approvalStatus !== "approved") {
    return Response.json({ error: "Your teacher account is pending approval. Contact an administrator." }, { status: 403 });
  }

  await createSession(user.id);
  return Response.json({ user: publicUser(user) });
}