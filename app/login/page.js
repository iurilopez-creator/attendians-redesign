"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export default function LoginPage() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Sign-in failed. Check your email and password.");
        return;
      }
      const role = result.user.role;
      if (role === "teacher") {
        refreshSession();
        router.replace("/teacher");
      } else if (role === "student") {
        refreshSession();
        router.replace("/student");
      }
      else setMessage("This account has no authorized Attendians role. Contact your school administrator.");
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
          <p className="eyebrow hero-eyebrow"><span /> Your classroom, connected</p>
          <h1>Every day<br />starts <em>present.</em></h1>
          <p>A simpler view of the school day, for the people who make it matter.</p>
        </div>
        <span className="auth-side-caption">Smart Attendance. A Better Learning Experience.</span>
      </aside>
      <section className="auth-main">
        <div className="auth-form-wrap">
          <Link className="back-link" href="/">← <span>Back to home</span></Link>
          <p className="eyebrow"><span /> Welcome back</p>
          <h2>Sign in to Attendians</h2>
          <p className="auth-description">Use your school account to continue.</p>
          <form onSubmit={handleSubmit} className="auth-form">
            <label htmlFor="email">School email</label>
            <input id="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@school.edu" />
            <div className="password-label"><label htmlFor="password">Password</label><span>Contact your administrator if you need help.</span></div>
            <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" />
            {message && <p className="form-message" role="alert">{message}</p>}
            <button className="button auth-submit" type="submit" disabled={busy}>{busy ? "Signing in..." : "Sign in"}<ArrowUpRight size={15} aria-hidden="true" /></button>
          </form>
          <p className="auth-note">Students new to Attendians? <Link href="/register">Create a student account</Link>. Teacher? <Link href="/teacher-register">Register for teacher access</Link>.</p>
        </div>
      </section>
    </main>
  );
}