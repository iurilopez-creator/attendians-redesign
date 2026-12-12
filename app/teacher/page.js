"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3, BookOpen, ChevronRight, ClipboardCheck, LayoutDashboard,
  LogOut, Plus, Search, Trash2, UserCog, Users,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { localDateString } from "@/lib/attendance";

const tabs = [
  ["Dashboard", LayoutDashboard],
  ["My Classes", BookOpen],
  ["Student Management", Users],
  ["Attendance Management", ClipboardCheck],
  ["Attendance Records", BarChart3],
  ["Reports", BarChart3],
  ["My Profile", UserCog],
];

const emptyStudent = { fullName: "", studentNumber: "", email: "", course: "", yearLevel: "", section: "", password: "" };
const emptyClass = { subjectCode: "", subjectName: "", program: "", section: "", academicYear: "", semester: "" };

export default function TeacherDashboard() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [tab, setTab] = useState("Dashboard");
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [studentForm, setStudentForm] = useState(emptyStudent);
  const [classForm, setClassForm] = useState(emptyClass);
  const [editingStudent, setEditingStudent] = useState(null);
  const [editingClass, setEditingClass] = useState(null);
  const [managingClass, setManagingClass] = useState(null);
  const [enrolledStudentIds, setEnrolledStudentIds] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [date, setDate] = useState("");
  const [sheetStudents, setSheetStudents] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [times, setTimes] = useState({});
  const [search, setSearch] = useState("");
  const [recordSubject, setRecordSubject] = useState("all");
  const [recordSection, setRecordSection] = useState("all");
  const [recordStatus, setRecordStatus] = useState("all");
  const [recordDate, setRecordDate] = useState("");
  const [recordSearch, setRecordSearch] = useState("");
  const [editingRecordId, setEditingRecordId] = useState("");
  const [editingRecord, setEditingRecord] = useState({ status: "Present", timeIn: "", timeOut: "" });
  const [detailsRecordId, setDetailsRecordId] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [attendanceStudentForm, setAttendanceStudentForm] = useState({
    fullName: "", studentNumber: "", email: "", course: "", yearLevel: "", section: "", password: "",
  });

  useEffect(() => {
    if (!loading && (!user || profile?.role !== "teacher")) router.replace("/login");
  }, [loading, user, profile, router]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDate(localDateString()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function loadCore() {
    if (!user || profile?.role !== "teacher") return;
    const [studentResponse, classResponse] = await Promise.all([
      fetch("/api/teacher/students", { cache: "no-store" }),
      fetch("/api/teacher/classes", { cache: "no-store" }),
    ]);
    const studentResult = await studentResponse.json();
    const classResult = await classResponse.json();
    if (!studentResponse.ok) throw new Error(studentResult.error || "Could not load students.");
    if (!classResponse.ok) throw new Error(classResult.error || "Could not load classes.");
    setStudents(studentResult.students || []);
    const nextClasses = classResult.classes || [];
    setClasses(nextClasses);
    setSelectedClass((current) => nextClasses.some((item) => item.id === current) ? current : (nextClasses[0]?.id || ""));
  }

  useEffect(() => {
    if (!user || profile?.role !== "teacher") return;
    let active = true;
    void (async () => {
      try {
        const [studentResponse, classResponse] = await Promise.all([
          fetch("/api/teacher/students", { cache: "no-store" }),
          fetch("/api/teacher/classes", { cache: "no-store" }),
        ]);
        const studentResult = await studentResponse.json();
        const classResult = await classResponse.json();
        if (!studentResponse.ok) throw new Error(studentResult.error || "Could not load students.");
        if (!classResponse.ok) throw new Error(classResult.error || "Could not load classes.");
        if (!active) return;
        setStudents(studentResult.students || []);
        const nextClasses = classResult.classes || [];
        setClasses(nextClasses);
        setSelectedClass((current) => nextClasses.some((item) => item.id === current) ? current : (nextClasses[0]?.id || ""));
      } catch (error) {
        if (active) setMessage(error.message || "Could not load teacher data.");
      }
    })();
    return () => { active = false; };
  }, [user, profile]);

  useEffect(() => {
    if (!user || profile?.role !== "teacher" || (tab !== "Attendance Records" && tab !== "Reports")) return;
    let active = true;
    void (async () => {
      try {
        const params = new URLSearchParams();
        if (recordSubject !== "all") params.set("subject", recordSubject);
        if (recordSection !== "all") params.set("section", recordSection);
        if (recordStatus !== "all") params.set("status", recordStatus);
        if (recordDate) params.set("date", recordDate);
        if (recordSearch.trim()) params.set("search", recordSearch.trim());
        const response = await fetch(`/api/teacher/attendance/records?${params}`, { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load attendance records.");
        if (active) setAttendance(result.records || []);
      } catch (error) {
        if (active) setMessage(error.message);
      }
    })();
    return () => { active = false; };
  }, [user, profile, tab, recordSubject, recordSection, recordStatus, recordDate, recordSearch]);

  async function loadAttendanceSheet() {
    if (!selectedClass || !date) return;
    const item = classes.find((entry) => entry.id === selectedClass);
    if (!item) return;
    setBusy(true);
    setMessage("");
    try {
      const params = new URLSearchParams({ date, subject: item.subject, program: item.program, section: item.section });
      const response = await fetch(`/api/teacher/attendance?${params}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load attendance.");
      setSheetStudents(result.students || []);
      setStatuses(Object.fromEntries((result.records || []).map((record) => [record.studentId, record.status])));
      setTimes(Object.fromEntries((result.records || []).map((record) => [record.studentId, { timeIn: record.timeIn || "", timeOut: record.timeOut || "" }])));
      setAttendance(result.history || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!selectedClass || !date) return;
    const item = classes.find((entry) => entry.id === selectedClass);
    if (!item) return;
    let active = true;
    void (async () => {
      try {
        const params = new URLSearchParams({ date, subject: item.subject, program: item.program, section: item.section });
        const response = await fetch(`/api/teacher/attendance?${params}`, { cache: "no-store" });
        const result = await response.json();
        if (!active) return;
        if (!response.ok) throw new Error(result.error || "Could not load attendance.");
        setSheetStudents(result.students || []);
        setStatuses(Object.fromEntries((result.records || []).map((record) => [record.studentId, record.status])));
        setTimes(Object.fromEntries((result.records || []).map((record) => [record.studentId, { timeIn: record.timeIn || "", timeOut: record.timeOut || "" }])));
        setAttendance(result.history || []);
      } catch (error) {
        if (active) setMessage(error.message);
      } finally {
        if (active) setBusy(false);
      }
    })();
    return () => { active = false; };
  }, [selectedClass, date, classes, tab]);

  async function saveStudent(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const editing = Boolean(editingStudent);
      const response = await fetch(editing ? `/api/teacher/students/${editingStudent.id}` : "/api/teacher/students", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(studentForm),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save student.");
      setMessage(editing ? "Student updated successfully." : "Student created successfully.");
      setStudentForm(emptyStudent);
      setEditingStudent(null);
      await loadCore();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveAttendanceStudent(event) {
    event.preventDefault();
    const item = classes.find((entry) => entry.id === selectedClass);
    if (!item) {
      setMessage("Select a class before adding a student.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/teacher/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...attendanceStudentForm,
          course: attendanceStudentForm.course || item.program,
          section: attendanceStudentForm.section || item.section,
          classId: item.id,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not add student.");
      setMessage("Student added to this class. You can enter the next student below.");
      setAttendanceStudentForm({ fullName: "", studentNumber: "", email: "", course: "", yearLevel: "", section: "", password: "" });
      await Promise.all([loadCore(), loadAttendanceSheet()]);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function archiveStudent(student) {
    if (!window.confirm(`Archive ${student.fullName}? Attendance history will be preserved.`)) return;
    try {
      const response = await fetch(`/api/teacher/students/${student.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not archive student.");
      setMessage("Student archived successfully.");
      await loadCore();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function saveClass(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const editing = Boolean(editingClass);
      const response = await fetch(editing ? `/api/teacher/classes/${editingClass.id}` : "/api/teacher/classes", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(classForm),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save class.");
      setMessage(editing ? "Class updated successfully." : "Class created successfully.");
      setClassForm(emptyClass);
      setEditingClass(null);
      await loadCore();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function archiveClass(item) {
    if (!window.confirm(`Archive ${item.subjectName || item.subject}?`)) return;
    try {
      const response = await fetch(`/api/teacher/classes/${item.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not archive class.");
      setMessage("Class archived successfully.");
      if (managingClass?.id === item.id) setManagingClass(null);
      await loadCore();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function openClassRoster(item) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/teacher/classes/${item.id}/students`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load the class roster.");
      setManagingClass(item);
      setEnrolledStudentIds((result.students || []).map((student) => student.id));
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveClassRoster() {
    if (!managingClass) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/teacher/classes/${managingClass.id}/students`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentIds: enrolledStudentIds }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save class enrollment.");
      setMessage(`${result.enrolled} student(s) enrolled in ${managingClass.subjectName || managingClass.subject}.`);
      setManagingClass(null);
      if (selectedClass === managingClass.id) await loadAttendanceSheet();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveAttendance() {
    const item = classes.find((entry) => entry.id === selectedClass);
    if (!item || !sheetStudents.length || sheetStudents.some((student) => !statuses[student.id])) {
      setMessage("Select a class and mark every displayed student.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/teacher/attendance?date=${encodeURIComponent(date)}&subject=${encodeURIComponent(item.subject)}&program=${encodeURIComponent(item.program)}&section=${encodeURIComponent(item.section)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          records: sheetStudents.map((student) => ({
            studentId: student.id,
            status: statuses[student.id],
            timeIn: times[student.id]?.timeIn || "",
            timeOut: times[student.id]?.timeOut || "",
          })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save attendance.");
      setMessage("Attendance saved successfully.");
      await loadAttendanceSheet();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveRecordEdit(recordId) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/teacher/attendance/records/${recordId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingRecord),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update attendance record.");
      setAttendance((current) => current.map((record) => record.id === recordId ? result.record : record));
      setEditingRecordId("");
      setMessage("Attendance record updated.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteAttendanceRecord(record) {
    const name = record.student?.fullName || students.find((student) => student.id === record.studentId)?.fullName || "this student";
    if (!window.confirm(`Delete ${name}'s ${record.subject} attendance for ${record.date}?`)) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/teacher/attendance/records/${record.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete attendance record.");
      setAttendance((current) => current.filter((entry) => entry.id !== record.id));
      setMessage("Attendance record deleted.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  function setAttendanceStatus(studentId, status) {
    setStatuses((current) => ({ ...current, [studentId]: status }));
    setTimes((current) => {
      if (status === "Absent") {
        return { ...current, [studentId]: { timeIn: "", timeOut: "" } };
      }

      const currentTime = new Date();
      const timeIn = `${String(currentTime.getHours()).padStart(2, "0")}:${String(currentTime.getMinutes()).padStart(2, "0")}`;
      const existing = current[studentId] || { timeIn: "", timeOut: "" };
      return {
        ...current,
        [studentId]: { ...existing, timeIn: existing.timeIn || timeIn },
      };
    });
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  const filteredStudents = useMemo(() => students.filter((student) =>
    `${student.fullName} ${student.studentNumber} ${student.email} ${student.program || ""} ${student.section || ""}`.toLowerCase().includes(search.toLowerCase())
  ), [students, search]);

  const filteredAttendance = useMemo(() => attendance.filter((record) =>
    (recordSubject === "all" || record.subject === recordSubject)
    && (recordSection === "all" || record.section === recordSection)
    && (recordStatus === "all" || record.status === recordStatus)
    && (!recordDate || record.date === recordDate)
    && (!recordSearch.trim() || `${record.student?.fullName || ""} ${record.student?.studentNumber || ""} ${students.find((student) => student.id === record.studentId)?.fullName || ""} ${students.find((student) => student.id === record.studentId)?.studentNumber || ""}`.toLowerCase().includes(recordSearch.trim().toLowerCase()))
  ), [attendance, recordSubject, recordSection, recordStatus, recordDate, recordSearch, students]);

  const presentToday = attendance.filter((record) => record.date === date && record.status === "Present").length;
  const absentToday = attendance.filter((record) => record.date === date && record.status === "Absent").length;
  const lateToday = attendance.filter((record) => record.date === date && record.status === "Late").length;

  if (loading || !user || profile?.role !== "teacher") return <main className="loading-screen">Opening your workspace...</main>;

  return (
    <main className="admin-workspace">
      <aside className="admin-sidebar">
        <Link className="brand admin-brand" href="/"><span className="brand-mark">a<span>.</span></span><span>attendians</span></Link>
        <nav className="admin-nav" aria-label="Teacher navigation">
          {tabs.map(([label, Icon]) => (
            <button type="button" key={label} className={tab === label ? "active" : ""} onClick={() => { setTab(label); setMessage(""); }}>
              <Icon size={16} aria-hidden="true" /><span>{label}</span><ChevronRight className="nav-chevron" size={14} aria-hidden="true" />
            </button>
          ))}
        </nav>
        <button type="button" className="sidebar-signout" onClick={handleSignOut}><LogOut size={16} /> Logout</button>
      </aside>
      <section className="admin-content">
        <header className="admin-header">
          <div><p className="eyebrow"><span /> Teacher workspace</p><h1>{tab}</h1></div>
          <div className="workspace-user"><span className="user-avatar">{(profile.fullName || user.email || "T").slice(0, 1).toUpperCase()}</span><span>{profile.fullName || user.email}</span></div>
        </header>
        {message && <div className="notice admin-notice" role="status">{message}</div>}

        {tab === "Dashboard" && (
          <>
            <section className="stat-grid teacher-stats">
              <article className="stat-panel"><span className="stat-label">Total Students</span><strong>{students.length}</strong><span className="stat-foot">Active student accounts</span></article>
              <article className="stat-panel"><span className="stat-label">Total Classes</span><strong>{classes.length}</strong><span className="stat-foot">Assigned classes</span></article>
              <article className="stat-panel stat-present"><span className="stat-label">Present Today</span><strong>{presentToday}</strong><span className="stat-foot">{date}</span></article>
              <article className="stat-panel stat-absent"><span className="stat-label">Absent Today</span><strong>{absentToday}</strong><span className="stat-foot">{date}</span></article>
              <article className="stat-panel stat-late"><span className="stat-label">Late Today</span><strong>{lateToday}</strong><span className="stat-foot">{date}</span></article>
            </section>
            <section className="admin-panel"><div className="records-heading"><div><p className="eyebrow"><span /> Quick view</p><h2>My classes</h2></div></div><div className="class-card-grid">
              {classes.map((item) => <article className="class-card" key={item.id}><span>{item.subjectCode || "CLASS"}</span><h3>{item.subjectName || item.subject}</h3><p>{item.program} · {item.section}</p><button type="button" onClick={() => { setSelectedClass(item.id); setTab("Attendance Management"); }}>Open attendance <ChevronRight size={14} /></button></article>)}
              {!classes.length && <p className="history-empty">Create your first class to begin.</p>}
            </div></section>
          </>
        )}

        {tab === "My Classes" && (
          <section className="admin-grid">
            <form className="admin-panel admin-form" onSubmit={saveClass}>
              <h2>{editingClass ? "Edit class" : "Create class"}</h2>
              <label>Subject Code<input required value={classForm.subjectCode} onChange={(event) => setClassForm({ ...classForm, subjectCode: event.target.value })} /></label>
              <label>Subject Name<input required value={classForm.subjectName} onChange={(event) => setClassForm({ ...classForm, subjectName: event.target.value })} /></label>
              <div className="form-two"><label>Course / Program<input required value={classForm.program} onChange={(event) => setClassForm({ ...classForm, program: event.target.value })} /></label><label>Section<input required value={classForm.section} onChange={(event) => setClassForm({ ...classForm, section: event.target.value })} /></label></div>
              <div className="form-two"><label>Academic Year<input required placeholder="2025-2026" value={classForm.academicYear} onChange={(event) => setClassForm({ ...classForm, academicYear: event.target.value })} /></label><label>Semester<input required value={classForm.semester} onChange={(event) => setClassForm({ ...classForm, semester: event.target.value })} /></label></div>
              <button className="button save-button" disabled={busy}>{editingClass ? "Save changes" : "Create class"}<Plus size={14} /></button>
            </form>
            <div className="admin-panel table-panel">
              <div className="records-heading"><h2>Assigned classes</h2></div>
              <div className="table-scroll"><table className="attendance-table"><thead><tr><th>Code</th><th>Subject</th><th>Program</th><th>Section</th><th>Academic Year</th><th>Actions</th></tr></thead><tbody>
                {classes.map((item) => <tr key={item.id}><td>{item.subjectCode || "—"}</td><td className="student-name">{item.subjectName || item.subject}</td><td>{item.program}</td><td>{item.section}</td><td>{item.academicYear || "—"}</td><td><div className="row-actions"><button type="button" onClick={() => { setEditingClass(item); setClassForm({ subjectCode: item.subjectCode || "", subjectName: item.subjectName || item.subject, program: item.program, section: item.section, academicYear: item.academicYear || "", semester: item.semester || "" }); }}>Edit</button><button type="button" onClick={() => openClassRoster(item)}>Roster</button><button type="button" onClick={() => archiveClass(item)} aria-label={`Archive ${item.subjectName || item.subject}`}><Trash2 size={13} /></button></div></td></tr>)}
              </tbody></table></div>
              {managingClass && <div className="class-roster-manager">
                <div className="roster-manager-heading"><div><h3>Enrolled students</h3><p>{managingClass.subjectName || managingClass.subject} · {managingClass.section}</p></div><button type="button" onClick={() => setManagingClass(null)}>Close</button></div>
                <div className="roster-options">
                  {students.map((student) => <label className="roster-option" key={student.id}>
                    <input type="checkbox" checked={enrolledStudentIds.includes(student.id)} onChange={(event) => setEnrolledStudentIds((current) => event.target.checked ? [...current, student.id] : current.filter((id) => id !== student.id))} />
                    <span><strong>{student.fullName}</strong><small>{student.studentNumber} · {student.program || student.course || "No course"} · {student.section || "No section"}</small></span>
                  </label>)}
                  {!students.length && <p className="history-empty">Add students in Student Management first.</p>}
                </div>
                <div className="attendance-add-actions"><span>{enrolledStudentIds.length} selected</span><button type="button" className="button save-button" disabled={busy} onClick={saveClassRoster}>Save enrollment</button></div>
              </div>}
            </div>
          </section>
        )}

        {tab === "Student Management" && (
          <section className="admin-grid">
            <form className="admin-panel admin-form" onSubmit={saveStudent}>
              <h2>{editingStudent ? "Edit student" : "Add student"}</h2>
              <label>Full Name<input required value={studentForm.fullName} onChange={(event) => setStudentForm({ ...studentForm, fullName: event.target.value })} /></label>
              <label>Student ID<input required value={studentForm.studentNumber} onChange={(event) => setStudentForm({ ...studentForm, studentNumber: event.target.value })} /></label>
              <label>School Email<input required type="email" value={studentForm.email} onChange={(event) => setStudentForm({ ...studentForm, email: event.target.value })} /></label>
              <div className="form-two"><label>Course<input required value={studentForm.course} onChange={(event) => setStudentForm({ ...studentForm, course: event.target.value })} /></label><label>Year Level<input required value={studentForm.yearLevel} onChange={(event) => setStudentForm({ ...studentForm, yearLevel: event.target.value })} /></label></div>
              <label>Section<input required value={studentForm.section} onChange={(event) => setStudentForm({ ...studentForm, section: event.target.value })} /></label>
              {!editingStudent && <label>Password<input type="password" minLength={8} required value={studentForm.password} onChange={(event) => setStudentForm({ ...studentForm, password: event.target.value })} placeholder="At least 8 characters" /></label>}
              {editingStudent && <label>New Password (optional)<input type="password" minLength={8} value={studentForm.password} onChange={(event) => setStudentForm({ ...studentForm, password: event.target.value })} /></label>}
              <button className="button save-button" disabled={busy}>{editingStudent ? "Save changes" : "Add student"}<Plus size={14} /></button>
            </form>
            <div className="admin-panel table-panel">
              <div className="records-heading"><h2>Students</h2><label className="search-box"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search students" /></label></div>
              <div className="table-scroll"><table className="attendance-table"><thead><tr><th>Student ID</th><th>Name</th><th>Email</th><th>Course</th><th>Year</th><th>Section</th><th>Actions</th></tr></thead><tbody>
                {filteredStudents.map((student) => <tr key={student.id}><td>{student.studentNumber}</td><td className="student-name">{student.fullName}</td><td>{student.email}</td><td>{student.course || student.program}</td><td>{student.yearLevel || "—"}</td><td>{student.section}</td><td><div className="row-actions"><button onClick={() => { setEditingStudent(student); setStudentForm({ fullName: student.fullName, studentNumber: student.studentNumber || "", email: student.email, course: student.course || student.program || "", yearLevel: student.yearLevel || "", section: student.section || "", password: "" }); }}>Edit</button><button onClick={() => archiveStudent(student)}><Trash2 size={13} /></button></div></td></tr>)}
              </tbody></table></div>
            </div>
          </section>
        )}

        {tab === "Attendance Management" && (
          <section className="admin-panel">
            <div className="sheet-controls attendance-sheet-controls"><label>Class<select value={selectedClass} onChange={(event) => { setSelectedClass(event.target.value); setShowAddStudent(false); }}><option value="">Select class</option>{classes.map((item) => <option value={item.id} key={item.id}>{item.subjectCode} - {item.subjectName || item.subject} · {item.section}</option>)}</select></label><label>Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><button type="button" className="button attendance-add-button" disabled={!selectedClass} onClick={() => setShowAddStudent((current) => !current)}><Plus size={14} /> Add student</button></div>
            {showAddStudent && <form className="attendance-add-form" onSubmit={saveAttendanceStudent}>
              <h3>Add student to this class</h3>
              <div className="attendance-add-grid">
                <label>Full name<input required value={attendanceStudentForm.fullName} onChange={(event) => setAttendanceStudentForm((current) => ({ ...current, fullName: event.target.value }))} /></label>
                <label>Student ID<input required value={attendanceStudentForm.studentNumber} onChange={(event) => setAttendanceStudentForm((current) => ({ ...current, studentNumber: event.target.value }))} /></label>
                <label>School email<input required type="email" value={attendanceStudentForm.email} onChange={(event) => setAttendanceStudentForm((current) => ({ ...current, email: event.target.value }))} /></label>
                <label>Year level<input required value={attendanceStudentForm.yearLevel} onChange={(event) => setAttendanceStudentForm((current) => ({ ...current, yearLevel: event.target.value }))} /></label>
                <label>Initial password<input required type="password" minLength={8} value={attendanceStudentForm.password} onChange={(event) => setAttendanceStudentForm((current) => ({ ...current, password: event.target.value }))} /></label>
                <label>Course<input value={attendanceStudentForm.course} placeholder={classes.find((entry) => entry.id === selectedClass)?.program || "Course"} onChange={(event) => setAttendanceStudentForm((current) => ({ ...current, course: event.target.value }))} /></label>
                <label>Section<input value={attendanceStudentForm.section} placeholder={classes.find((entry) => entry.id === selectedClass)?.section || "Section"} onChange={(event) => setAttendanceStudentForm((current) => ({ ...current, section: event.target.value }))} /></label>
              </div>
              <div className="attendance-add-actions"><button type="button" className="button attendance-cancel-button" onClick={() => setShowAddStudent(false)}>Done</button><button className="button save-button" disabled={busy}>{busy ? "Adding..." : "Add student and continue"}</button></div>
            </form>}
            <div className="table-scroll"><table className="attendance-table"><thead><tr><th>Student ID</th><th>Name</th><th>Time In</th><th>Time Out</th><th>Status</th></tr></thead><tbody>
              {sheetStudents.map((student) => <tr key={student.id}><td>{student.studentNumber}</td><td className="student-name">{student.fullName}</td><td><input type="time" aria-label={`Time in for ${student.fullName}`} value={times[student.id]?.timeIn || ""} onChange={(event) => setTimes((current) => ({ ...current, [student.id]: { ...current[student.id], timeIn: event.target.value } }))} /></td><td><input type="time" aria-label={`Time out for ${student.fullName}`} value={times[student.id]?.timeOut || ""} onChange={(event) => setTimes((current) => ({ ...current, [student.id]: { ...current[student.id], timeOut: event.target.value } }))} /></td><td><div className="status-switch">{["Present", "Absent", "Late"].map((status) => <button type="button" key={status} className={statuses[student.id] === status ? `selected ${status.toLowerCase()}` : ""} onClick={() => setAttendanceStatus(student.id, status)}>{status}</button>)}</div></td></tr>)}
              {!sheetStudents.length && <tr><td className="empty-row" colSpan="5">{selectedClass ? "No students are assigned to this class yet. Use Add student to create and assign one." : "Select a class to view and mark students."}</td></tr>}
            </tbody></table></div>
            <div className="sheet-footer"><span>Duplicate records are updated for the same student, class, and date.</span><button className="button save-button" type="button" disabled={busy} onClick={saveAttendance}>Save attendance</button></div>
          </section>
        )}

        {(tab === "Attendance Records" || tab === "Reports") && (
          <section className="admin-panel table-panel">
            <div className="records-heading"><div><p className="eyebrow"><span /> Authorized records</p><h2>{tab}</h2></div></div>
            <div className="history-filter-row record-filter-grid">
              <label>Search student<input value={recordSearch} onChange={(event) => setRecordSearch(event.target.value)} placeholder="Name or student ID" /></label>
              <label>Subject<select value={recordSubject} onChange={(event) => setRecordSubject(event.target.value)}><option value="all">All subjects</option>{[...new Set(classes.map((item) => item.subject))].map((subject) => <option key={subject}>{subject}</option>)}</select></label>
              <label>Section<select value={recordSection} onChange={(event) => setRecordSection(event.target.value)}><option value="all">All sections</option>{[...new Set(classes.map((item) => item.section))].map((section) => <option key={section}>{section}</option>)}</select></label>
              <label>Status<select value={recordStatus} onChange={(event) => setRecordStatus(event.target.value)}><option value="all">All statuses</option><option>Present</option><option>Absent</option><option>Late</option></select></label>
              <label>Date<input type="date" value={recordDate} onChange={(event) => setRecordDate(event.target.value)} /></label>
            </div>
            <div className="table-scroll"><table className="attendance-table"><thead><tr><th>Student ID</th><th>Student Name</th><th>Subject</th><th>Section</th><th>Date</th><th>Time In</th><th>Time Out</th><th>Status</th><th>Actions</th></tr></thead><tbody>
              {filteredAttendance.map((record) => {
                const student = record.student || students.find((entry) => entry.id === record.studentId);
                const isEditing = editingRecordId === record.id;
                return (
                  <Fragment key={record.id}>
                    <tr>
                      <td>{student?.studentNumber || "—"}</td>
                      <td className="student-name">{student?.fullName || "Student"}</td>
                      <td>{record.subject}</td><td>{record.section}</td><td>{record.date}</td>
                      <td>{isEditing ? <input aria-label="Edit time in" type="time" value={editingRecord.timeIn} onChange={(event) => setEditingRecord((current) => ({ ...current, timeIn: event.target.value }))} /> : record.timeIn || "—"}</td>
                      <td>{isEditing ? <input aria-label="Edit time out" type="time" value={editingRecord.timeOut} onChange={(event) => setEditingRecord((current) => ({ ...current, timeOut: event.target.value }))} /> : record.timeOut || "—"}</td>
                      <td>{isEditing
                        ? <select aria-label="Edit status" value={editingRecord.status} onChange={(event) => setEditingRecord((current) => ({ ...current, status: event.target.value }))}><option>Present</option><option>Absent</option><option>Late</option></select>
                        : <span className={`attendance-badge ${record.status === "Present" ? "badge-present" : record.status === "Late" ? "badge-late" : "badge-absent"}`}>{record.status}</span>}</td>
                      <td><div className="row-actions">
                        {isEditing
                          ? <><button type="button" disabled={busy} onClick={() => saveRecordEdit(record.id)}>Save</button><button type="button" onClick={() => setEditingRecordId("")}>Cancel</button></>
                          : <><button type="button" onClick={() => setDetailsRecordId((current) => current === record.id ? "" : record.id)}>Details</button><button type="button" onClick={() => { setEditingRecordId(record.id); setEditingRecord({ status: record.status, timeIn: record.timeIn || "", timeOut: record.timeOut || "" }); }}>Edit</button><button type="button" disabled={busy} onClick={() => deleteAttendanceRecord(record)}><Trash2 size={13} /></button></>}
                      </div></td>
                    </tr>
                    {detailsRecordId === record.id && <tr><td className="record-details" colSpan="9"><strong>{student?.fullName || "Student"}</strong><span>Subject: {record.subject}</span><span>Program: {record.program}</span><span>Section: {record.section}</span><span>Date: {record.date}</span><span>Status: {record.status}</span><span>Time in: {record.timeIn || "Not recorded"}</span><span>Time out: {record.timeOut || "Not recorded"}</span></td></tr>}
                  </Fragment>
                );
              })}
              {!filteredAttendance.length && <tr><td className="empty-row" colSpan="9">No attendance records match these filters.</td></tr>}
            </tbody></table></div>
          </section>
        )}

        {tab === "My Profile" && (
          <section className="admin-panel profile-panel"><span className="profile-avatar">{(profile.fullName || "T").slice(0, 1).toUpperCase()}</span><h2>{profile.fullName}</h2><p>{profile.email}</p><dl><div><dt>Role</dt><dd>Teacher</dd></div><div><dt>Employee ID</dt><dd>{profile.employeeId || "Not assigned"}</dd></div><div><dt>Department</dt><dd>{profile.department || "Not assigned"}</dd></div><div><dt>Approval Status</dt><dd>{profile.approvalStatus || "approved"}</dd></div></dl></section>
        )}
      </section>
    </main>
  );
}
