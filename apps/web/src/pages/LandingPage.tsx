import { motion } from "framer-motion";
import { Link } from "react-router-dom";

import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/GlassCard";

const floatingCards = [
  { repo: "octocat/Hello-World", event: "Pull request merged", tone: "gradient-purple-pink" },
  { repo: "vercel/next.js", event: "Issue opened", tone: "gradient-pink-blue" },
  { repo: "nestjs/nest", event: "Release published", tone: "gradient-blue-purple" },
];

const features = [
  "Repository tracking",
  "GitHub validation",
  "Event filters",
  "Instant alerts",
  "Daily digests",
  "Timeline history",
];

export function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[rgba(7,11,20,0.75)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <p className="font-semibold">GH-Timeline</p>
          <div className="flex gap-3">
            <Link to="/sign-in">
              <Button variant="secondary">Sign in</Button>
            </Link>
            <Link to="/sign-up">
              <Button>Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-violet-300">GitHub activity, delivered</p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight md:text-6xl">
            Stay ahead of every repository that matters.
          </h1>
          <p className="mt-5 max-w-xl text-[var(--color-text-muted)]">
            GH-Timeline watches your public repositories, validates activity through GitHub,
            and sends instant or digest emails when commits, pull requests, issues, and releases land.
          </p>
          <motion.div className="mt-8 flex flex-wrap gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Link to="/sign-up">
              <Button>Start free</Button>
            </Link>
            <a href="#workflow">
              <Button variant="secondary">See workflow</Button>
            </a>
          </motion.div>
        </div>

        <div className="relative min-h-[360px]">
          {floatingCards.map((card, index) => (
            <motion.div
              key={card.repo}
              className={`absolute glass-surface rounded-2xl p-4 shadow-2xl ${index === 0 ? "left-0 top-8" : index === 1 ? "right-2 top-24" : "bottom-0 left-16"}`}
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 6 + index, repeat: Infinity, ease: "easeInOut" }}
            >
              <p className={`inline-block rounded-full px-2 py-1 text-xs text-white ${card.tone}`}>
                Live
              </p>
              <p className="mt-3 text-sm font-semibold">{card.repo}</p>
              <p className="text-xs text-[var(--color-text-muted)]">{card.event}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="border-y border-white/10 py-8">
        <p className="text-center text-sm uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
          Trusted by developers shipping on GitHub every day
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-3xl font-bold">Everything you need to monitor repos</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <GlassCard key={feature}>
              <h3 className="font-semibold">{feature}</h3>
              <p className="mt-2 text-sm text-[var(--color-text-muted)]">
                Built for fast setup, reliable scheduling, and duplicate-safe notifications.
              </p>
            </GlassCard>
          ))}
        </div>
      </section>

      <section id="workflow" className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-3xl font-bold">How GH-Timeline works</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-5">
          {[
            "Repository added",
            "GitHub API check",
            "Validation",
            "Scheduler",
            "Email notification",
          ].map((step, index) => (
            <GlassCard key={step} className="text-center">
              <p className="text-xs text-violet-300">Step {index + 1}</p>
              <p className="mt-2 text-sm font-semibold">{step}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <GlassCard>
          <h2 className="text-2xl font-bold">Dashboard preview</h2>
          <p className="mt-2 text-sm text-[var(--color-text-muted)]">
            Track repositories, tune event filters, inspect notification logs, and review email history
            from one premium dark workspace.
          </p>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            <motion.div className="rounded-xl bg-white/5 p-4">Tracked repos</motion.div>
            <motion.div className="rounded-xl bg-white/5 p-4">Instant alerts</motion.div>
            <motion.div className="rounded-xl bg-white/5 p-4">Daily digests</motion.div>
          </div>
        </GlassCard>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h2 className="text-4xl font-bold">Turn GitHub noise into a clean timeline.</h2>
        <p className="mt-4 text-[var(--color-text-muted)]">
          Add your first repository in minutes and let GH-Timeline handle the rest.
        </p>
        <div className="mt-8">
          <Link to="/sign-up">
            <Button>Create your account</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
