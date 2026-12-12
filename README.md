# Attendians

Attendians is a full-stack Next.js website. App Router pages provide the frontend, route handlers provide the backend, and Prisma with SQLite stores accounts, teacher assignments, and attendance. No Firebase or hosted auth SDK is used.

## Run locally

1. Install packages with `npm install`.
2. Set `DATABASE_URL` and `SESSION_SECRET` in `.env`. `.env.example` has local defaults; change the session secret before deployment.
3. Run `npm run dev`. The command synchronizes the SQLite schema and starts Next.js at `http://localhost:3000`.

The local database is `dev.db` in the project root and is git-ignored. Use `npm run db:studio` to inspect it. `npm run build` generates Prisma Client before building the site.

## Accounts

Students register at `/register` with a name, student number, program, section, email, and password. Registration always assigns the `student` role. Sign in at `/login`.

Teachers can register at `/teacher-register` with a school email, employee ID, department, and password. Teacher accounts are created as approved accounts and can sign in immediately.

A trusted administrator can also provision a teacher from PowerShell by setting `TEACHER_EMAIL`, `TEACHER_PASSWORD`, `TEACHER_NAME`, and `TEACHER_CLASSES`, then running:

```powershell
npm run admin:create-teacher
```

`TEACHER_CLASSES` must be a JSON array, for example:

```json
[{"subject":"Biology","program":"BS Biology","section":"2A"}]
```

The script hashes the password and creates or updates the teacher and assigned classes. Do not expose this command through a public route.

For local evaluation, run `npm run db:seed:demo` to create one demo teacher and three demo students assigned to Mathematics / Demo Program / A. Demo teacher sign-in: `teacher.demo@attendians.local` with password `TeacherDemo!2026`. Demo student accounts use `student.demo1@attendians.local`, `student.demo2@attendians.local`, or `student.demo3@attendians.local`, with password `StudentDemo!2026`. These fixed credentials are for local development only and the seed command refuses to run in production.

## Backend

- `POST /api/auth/register` creates student accounts only.
- `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me` manage the signed, HTTP-only session.
- `/api/teacher/classes` manages a teacher's assigned classes and enrolled student rosters.
- `GET /api/teacher/attendance` reads an assigned class and its history; `POST` creates or updates attendance; `DELETE` removes a selected class sheet.
- `/api/teacher/attendance/records` lists, filters, edits, and deletes records belonging to the signed-in teacher.
- `GET /api/student/attendance` returns only the signed-in student's records.

Every protected endpoint checks the session and role on the server. Teacher operations verify class ownership; attendance rows are constrained to enrolled students. Legacy class rosters are safely enrolled from the matching active program/section cohort once, preserving existing attendance records. Attendance is upserted by teacher, student, class details, and date. Passwords are bcrypt-hashed. Production deployments must set a strong `SESSION_SECRET` and use persistent storage. SQLite is intended for local development and single-instance hosting; use a persistent production database before deploying to serverless or multiple instances.
