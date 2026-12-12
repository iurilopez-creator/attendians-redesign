import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const cookieName = "attendians_session";
const developmentSecret = "attendians-local-development-secret-change-before-deploy";

function getSigningKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === "production") return null;
  return new TextEncoder().encode(secret || developmentSecret);
}

export async function createSession(userId) {
  const signingKey = getSigningKey();
  if (!signingKey) throw new Error("SESSION_SECRET must be configured in production.");
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(signingKey);
  const cookieStore = await cookies();
  cookieStore.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(cookieName);
}

export async function getCurrentUser() {
  const signingKey = getSigningKey();
  if (!signingKey) return null;
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, signingKey);
    if (typeof payload.sub !== "string") return null;
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        approvalStatus: true,
        employeeId: true,
        department: true,
        archived: true,
        fullName: true,
        studentNumber: true,
        program: true,
        section: true,
      },
    });
    return user?.archived ? null : user;
  } catch {
    return null;
  }
}

export function publicUser(user) {
  if (!user) return null;
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}