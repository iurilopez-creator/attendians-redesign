require("@next/env").loadEnvConfig(process.cwd());

const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const teacherEmail = "teacher.demo@attendians.local";
const teacherPassword = "TeacherDemo!2026";
const studentPassword = "StudentDemo!2026";
const demoClass = { subject: "Mathematics", program: "Demo Program", section: "A" };
const demoStudents = [
  { email: "student.demo1@attendians.local", fullName: "Amara Reyes", studentNumber: "DEMO-0001" },
  { email: "student.demo2@attendians.local", fullName: "Noah Cruz", studentNumber: "DEMO-0002" },
  { email: "student.demo3@attendians.local", fullName: "Mika Santos", studentNumber: "DEMO-0003" },
];

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo accounts may only be seeded outside production.");
  }

  const [teacherHash, studentHash] = await Promise.all([
    bcrypt.hash(teacherPassword, 12),
    bcrypt.hash(studentPassword, 12),
  ]);
  await prisma.user.upsert({
    where: { email: teacherEmail },
    create: {
      email: teacherEmail,
      passwordHash: teacherHash,
      role: "teacher",
      fullName: "Attendians Demo Teacher",
      teacherClasses: { create: [demoClass] },
    },
    update: {
      passwordHash: teacherHash,
      role: "teacher",
      fullName: "Attendians Demo Teacher",
      studentNumber: null,
      program: null,
      section: null,
      teacherClasses: { deleteMany: {}, create: [demoClass] },
    },
  });

  for (const student of demoStudents) {
    await prisma.user.upsert({
      where: { email: student.email },
      create: {
        ...student,
        passwordHash: studentHash,
        role: "student",
        program: demoClass.program,
        section: demoClass.section,
      },
      update: {
        ...student,
        passwordHash: studentHash,
        role: "student",
        program: demoClass.program,
        section: demoClass.section,
      },
    });
  }

  console.log(`Demo teacher ready: ${teacherEmail}`);
  console.log(`Assigned class ready: ${demoClass.subject} · ${demoClass.program} · ${demoClass.section}`);
  console.log(`Demo students ready: ${demoStudents.length}`);
}

main()
  .catch((error) => {
    console.error(error.message || "Could not seed demo accounts.");
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());