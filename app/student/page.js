"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export default function StudentPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [records, setRecords] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!loading && (!user || profile?.role !== "student")) router.replace("/login");
  }, [loading, user, profile, router]);

  useEffect(() => {
    let active = true;
    async function loadRecords() {
      if (!user || profile?.role !== "student") return;
      try {
        const response = await fetch("/api/student/attendance", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load attendance records.");
        if (active) {
          setRecords(result.records || []);
          setNotice("");
        }
      } catch (error) {
        if (active) setNotice(`Attendance records could not be loaded: ${error.message || "Check your connection or contact your administrator."}`);
      }
    }
    loadRecords();
    const interval = window.setInterval(loadRecords, 30000);
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") loadRecords();
    };
    window.addEventListener("focus", loadRecords);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", loadRecords);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [user, profile]);

  const subjects = [...new Set(records.map((record) => record.subject).filter(Boolean))];
  const filteredRecords = useMemo(() => records.filter((record) =>
    (subjectFilter === "all" || record.subject === subjectFilter)
    && (statusFilter === "all" || record.status === statusFilter)
    && (!dateFilter || record.date === dateFilter)), [records, subjectFilter, statusFilter, dateFilter]);
  const presentCount = records.filter((record) => record.status === "Present").length;
  const absentCount = records.filter((record) => record.status === "Absent").length;
  const lateCount = records.filter((record) => record.status === "Late").length;
  const attendanceRate = records.length ? Math.round(((presentCount + lateCount) / records.length) * 100) : 0;

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  if (loading || !user || profile?.role !== "student") return <main className="loading-screen">Opening your workspace...</main>;

  return (
    <main className="workspace-page student-workspace">
      <header className="workspace-header">
        <Link className="brand" href="/"><span className="brand-mark">a<span>.</span></span><span>attendians</span></Link>
        <div className="workspace-user"><span className="user-avatar student-avatar">{(profile.fullName || user.email || "S").slice(0, 1).toUpperCase()}</span><span>{profile.fullName || user.email}</span><button onClick={handleSignOut}><LogOut size={14} aria-hidden="true" /> Sign out</button></div>
      </header>
      <div className="workspace-shell student-shell">
        <div className="workspace-title-row">
          <div><p className="eyebrow"><span /> Student overview</p><h1>Your attendance</h1><p className="workspace-subtitle">A personal view of your class attendance and recent records.</p></div>
          <div className="student-class-tag"><span>{profile.program || "Student"}</span><strong>{profile.section || "My classes"}</strong></div>
        </div>

        {notice && <div className="notice" role="status">{notice}</div>}

        <section className="stat-grid student-stat-grid" aria-label="Attendance summary">
          <article className="stat-panel"><span className="stat-label">Attendance rate</span><strong>{attendanceRate}<small>%</small></strong><span className="stat-foot">Across saved class records</span></article>
          <article className="stat-panel stat-present"><span className="stat-label">Present</span><strong>{presentCount.toString().padStart(2, "0")}</strong><span className="stat-foot">Classes attended</span></article>
          <article className="stat-panel stat-absent"><span className="stat-label">Absent</span><strong>{absentCount.toString().padStart(2, "0")}</strong><span className="stat-foot">Classes missed</span></article>
          <article className="stat-panel stat-late"><span className="stat-label">Late</span><strong>{lateCount.toString().padStart(2, "0")}</strong><span className="stat-foot">Late arrivals</span></article>
          <article className="stat-panel stat-total"><span className="stat-label">Total records</span><strong>{records.length.toString().padStart(2, "0")}</strong><span className="stat-foot">Saved attendance entries</span></article>
        </section>

        <section className="student-records-panel">
          <div className="records-heading"><div><p className="eyebrow"><span /> Your history</p><h2>Attendance records</h2></div><div className="record-filters">
            <label>Subject<select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}><option value="all">All subjects</option>{subjects.map((subject) => <option key={subject}>{subject}</option>)}</select></label>
            <label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option>Present</option><option>Absent</option><option>Late</option></select></label>
            <label>Date<input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} /></label>
          </div></div>
          <div className="table-scroll">
            <table className="attendance-table student-table">
              <thead><tr><th>Date</th><th>Class subject</th><th>Program</th><th>Section</th><th>Time in</th><th>Time out</th><th>Status</th></tr></thead>
              <tbody>
                {filteredRecords.map((record) => <tr key={record.id}><td className="student-number">{record.date ? new Date(`${record.date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—"}</td><td className="student-name">{record.subject || "—"}</td><td>{record.program || "—"}</td><td>{record.section || "—"}</td><td>{record.timeIn || "—"}</td><td>{record.timeOut || "—"}</td><td><span className={`attendance-badge ${record.status === "Present" ? "badge-present" : record.status === "Late" ? "badge-late" : "badge-absent"}`}>{record.status || "Unmarked"}</span></td></tr>)}
                {!filteredRecords.length && <tr><td className="empty-row" colSpan="7">{records.length ? "No records match these filters." : "Your attendance records will appear here when your teacher saves them."}</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <p className="privacy-note">This view only shows attendance records associated with your school account.</p>
      </div>
    </main>
  );
}