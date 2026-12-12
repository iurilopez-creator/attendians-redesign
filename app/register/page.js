"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const [form, setForm] = useState({ fullName: "", studentNumber: "", program: "", section: "", email: "", password: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Could not create the account.");
        return;
      }
      refreshSession();
      router.replace("/student");
    } catch (error) {
      setMessage(error.message || "Could not reach the Attendians server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <aside className="auth-side">
        <Link className="brand auth-brand" href="/"><span className="brand-mark">a<span>.</span></span><span>attendians</span></Link>
        <div className="auth-side-copy">
          <p className="eyebrow hero-eyebrow"><span /> A better view of your school day</p>
          <h1>Your learning,<br /><em>in attendance.</em></h1>
          <p>Create a student account to see your attendance history in one place.</p>
        </div>
        <span className="auth-side-caption">Smart Attendance. A Better Learning Experience.</span>
      </aside>
      <section className="auth-main">
        <div className="auth-form-wrap register-form-wrap">
          <Link className="back-link" href="/login">← <span>Back to sign in</span></Link>
          <p className="eyebrow"><span /> Student registration</p>
          <h2>Create your account</h2>
          <p className="auth-description">Register with your school details.</p>
          <form onSubmit={handleSubmit} className="auth-form register-form">
            <label htmlFor="fullName">Full name</label>
            <input id="fullName" name="fullName" autoComplete="name" required value={form.fullName} onChange={updateField} />
            <label htmlFor="studentNumber">Student number</label>
            <input id="studentNumber" name="studentNumber" required value={form.studentNumber} onChange={updateField} />
            <div className="register-two-fields">
              <div><label htmlFor="program">Program</label><input id="program" name="program" required value={form.program} onChange={updateField} /></div>
              <div><label htmlFor="section">Section</label><input id="section" name="section" required value={form.section} onChange={updateField} /></div>
            </div>
            <label htmlFor="email">School email</label>
            <input id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={updateField} placeholder="you@school.edu" />
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required value={form.password} onChange={updateField} placeholder="At least 8 characters" />
            {message && <p className="form-message" role="status">{message}</p>}
            <button className="button auth-submit" type="submit" disabled={busy}>{busy ? "Creating account..." : "Create student account"}<ArrowUpRight size={15} aria-hidden="true" /></button>
          </form>
          <p className="auth-note">Teacher accounts are created by a trusted administrator and cannot be registered here.</p>
        </div>
      </section>
    </main>
  );
}