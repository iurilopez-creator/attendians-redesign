require("@next/env").loadEnvConfig(process.cwd());

const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const email = process.env.TEACHER_EMAIL?.trim().toLowerCase();
  const password = process.env.TEACHER_PASSWORD;
  const fullName = process.env.TEACHER_NAME?.trim();
  const classes = JSON.parse(process.env.TEACHER_CLASSES || "[]");

  if (!email || !password || !fullName || password.length < 8 || !classes.length) {
    throw new Error("Set TEACHER_EMAIL, TEACHER_PASSWORD (8+ chars), TEACHER_NAME, and TEACHER_CLASSES before running this command.");
  }
  if (classes.some((item) => !item.subject || !item.program || !item.section)) {
    throw new Error("Each class must include subject, program, and section.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      passwordHash,
      fullName,
      role: "teacher",
      teacherClasses: { create: classes },
    },
    update: {
      passwordHash,
      fullName,
      role: "teacher",
      studentNumber: null,
      program: null,
      section: null,
      teacherClasses: { deleteMany: {}, create: classes },
    },
  });
  console.log(`Teacher account provisioned for ${email}.`);
}

main()
  .catch((error) => {
    console.error(error.message || "Could not provision teacher account.");
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());