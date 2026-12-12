"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export default function TeacherRegisterPage() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    employeeId: "",
    department: "",
    password: "",
    confirmPassword: "",
  });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/teacher-register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not submit registration.");
      refreshSession();
      router.replace("/teacher");
    } catch (error) {
      setMessage(error.message || "Could not submit registration.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <aside className="auth-side">
        <Link className="brand auth-brand" href="/"><span className="brand-mark">a<span>.</span></span><span>attendians</span></Link>
        <div className="auth-side-copy">
          <p className="eyebrow hero-eyebrow"><span /> Teacher access</p>
          <h1>Guide the class,<br /><em>record the moment.</em></h1>
          <p>Create a teacher account and start managing your classes.</p>
        </div>
        <span className="auth-side-caption">Smart Attendance. A Better Learning Experience.</span>
      </aside>
      <section className="auth-main">
        <div className="auth-form-wrap register-form-wrap">
          <Link className="back-link" href="/login">← <span>Back to sign in</span></Link>
          <p className="eyebrow"><span /> Teacher registration</p>
          <h2>Create teacher account</h2>
          <p className="auth-description">Register your teacher account to continue.</p>
          <form onSubmit={handleSubmit} className="auth-form register-form">
            <label htmlFor="fullName">Full name</label>
            <input id="fullName" name="fullName" autoComplete="name" required value={form.fullName} onChange={updateField} />
            <label htmlFor="email">School email</label>
            <input id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={updateField} placeholder="you@school.edu" />
            <div className="register-two-fields">
              <div><label htmlFor="employeeId">Employee ID</label><input id="employeeId" name="employeeId" required value={form.employeeId} onChange={updateField} /></div>
              <div><label htmlFor="department">Department</label><input id="department" name="department" required value={form.department} onChange={updateField} /></div>
            </div>
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required value={form.password} onChange={updateField} />
            <label htmlFor="confirmPassword">Confirm password</label>
            <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required value={form.confirmPassword} onChange={updateField} />
            {message && <p className="form-message" role="alert">{message}</p>}
            <button className="button auth-submit" type="submit" disabled={busy}>{busy ? "Submitting..." : "Submit registration"}<ArrowUpRight size={15} aria-hidden="true" /></button>
          </form>
        </div>
      </section>
    </main>
  );
}
