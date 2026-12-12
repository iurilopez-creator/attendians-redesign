import { prisma } from "@/lib/prisma";

export async function getClassRoster(classItem) {
  if (!classItem?.id || !classItem.program || !classItem.section) {
    throw new Error("Class roster requires a class ID, program, and section.");
  }
  if (!classItem.rosterInitialized) {
    const enrollmentCount = await prisma.classEnrollment.count({ where: { classId: classItem.id } });
    if (!enrollmentCount) {
      const legacyStudents = await prisma.user.findMany({
        where: {
          role: "student",
          archived: false,
          program: classItem.program,
          section: classItem.section,
        },
        select: { id: true },
      });
      if (legacyStudents.length) {
        await prisma.$transaction(legacyStudents.map((student) => prisma.classEnrollment.upsert({
          where: {
            classId_studentId: {
              classId: classItem.id,
              studentId: student.id,
            },
          },
          create: { classId: classItem.id, studentId: student.id },
          update: {},
        })));
      }
    }
    await prisma.teacherClass.update({ where: { id: classItem.id }, data: { rosterInitialized: true } });
  }

  const enrollments = await prisma.classEnrollment.findMany({
    where: { classId: classItem.id, student: { archived: false } },
    include: {
      student: {
        select: { id: true, fullName: true, studentNumber: true, email: true, program: true, section: true, yearLevel: true },
      },
    },
    orderBy: { student: { studentNumber: "asc" } },
  });
  return enrollments.map((enrollment) => enrollment.student);
}
