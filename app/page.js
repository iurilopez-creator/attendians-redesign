import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";

const features = [
  {
    number: "01",
    title: "Easy attendance recording",
    description: "Take class attendance in a few clear, confident clicks.",
    icon: "✓",
  },
  {
    number: "02",
    title: "Real-time reports",
    description: "See attendance history as soon as it is saved.",
    icon: "↗",
  },
  {
    number: "03",
    title: "Made for your classroom",
    description: "A focused space for teachers and students alike.",
    icon: "◎",
  },
  {
    number: "04",
    title: "Secure and reliable",
    description: "Role-based access keeps every record in the right hands.",
    icon: "◇",
  },
];

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Attendians home">
          <span className="brand-mark">a<span>.</span></span>
          <span>attendians</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <a className="active" href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#contact">Contact</a>
        </nav>
        <Link className="nav-login" href="/login">Login <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </header>

      <section className="hero" id="home">
        <div className="hero-image" role="img" aria-label="Students arriving at a welcoming school campus" />
        <div className="hero-shade" />
        <div className="hero-content">
          <p className="eyebrow hero-eyebrow"><span /> A smarter school day starts here</p>
          <h1>ATTENDIANS</h1>
          <p className="hero-subtitle">Smart Attendance.<br />A Better Learning Experience.</p>
          <p className="hero-copy">Every class accounted for. Every learning moment made visible.</p>
          <div className="hero-actions">
            <Link className="button button-light" href="/login">Get started <ArrowUpRight size={15} aria-hidden="true" /></Link>
            <a className="button button-outline" href="#about">Learn more <ArrowDown size={15} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="hero-note"><span>01</span> A clearer view of every school day</div>
        <div className="hero-stamp"><span>Present</span><strong>for what matters</strong><i>✓</i></div>
      </section>

      <section className="features-section" id="features">
        <div className="section-heading">
          <div>
            <p className="eyebrow"><span /> Thoughtfully made for education</p>
            <h2>Make every class <em>count.</em></h2>
          </div>
          <p className="section-intro">A simple, dependable way to keep attendance in step with learning.</p>
        </div>
        <div className="feature-grid">
          {features.map((feature) => (
            <article className="feature-item" key={feature.number}>
              <div className="feature-top"><span>{feature.number}</span><span className="feature-icon">{feature.icon}</span></div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-section" id="about">
        <div className="about-photo" role="img" aria-label="A bright, active classroom" />
        <div className="about-copy">
          <p className="eyebrow"><span /> About Attendians</p>
          <h2>Less time on roll call.<br /><em>More time to learn.</em></h2>
          <p>Attendians brings class lists, daily attendance, and useful records into one calm, connected workspace. Teachers can focus on the room; students can keep track of their own attendance.</p>
          <a className="text-link" href="#how-it-works">See how it works <ArrowUpRight size={14} aria-hidden="true" /></a>
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <p className="eyebrow"><span /> A simple routine</p>
        <h2>From roll call to <em>ready.</em></h2>
        <div className="steps-row">
          <div><span>01</span><strong>Choose your class</strong><p>Open your assigned subject and section.</p></div>
          <div><span>02</span><strong>Take attendance</strong><p>Mark each student and add arrival times.</p></div>
          <div><span>03</span><strong>Keep a clear record</strong><p>Review saved sheets whenever you need them.</p></div>
        </div>
      </section>

      <footer className="site-footer" id="contact">
        <Link className="brand brand-footer" href="/">
          <span className="brand-mark">a<span>.</span></span><span>attendians</span>
        </Link>
        <p>Better attendance. Brighter school days.</p>
        <a href="mailto:hello@attendians.edu">Contact us <ArrowUpRight size={14} aria-hidden="true" /></a>
        <small>© Attendians</small>
      </footer>
    </main>
  );
}
