import React from "react";
import { motion } from "framer-motion";
import {
  Database,
  Layers,
  LineChart,
  Wand2,
  Rocket,
  CheckCircle2,
  ShieldCheck,
  Server,
} from "lucide-react";

const phases = [
  {
    id: "phase0",
    icon: <Layers className="h-7 w-7" />,
    title: "Phase 0 — Prep & Initial Setup",
    timing: "Completed",
    cost: "$250 (completed)",
    color: "from-indigo-500 to-violet-500",
    bullets: [
      "Project structure & stack finalized",
      "Backend API + basic Excel parsing",
      "Normalization cache scaffolding",
      "Docker Compose baseline",
    ],
  },
  {
    id: "phase1",
    icon: <Database className="h-7 w-7" />,
    title: "Phase 1 — POS Integration & Data Foundation",
    timing: "~3 weeks (part‑time)",
    cost: "50 hrs × $50 = $2,500 (+ DO droplet)",
    color: "from-cyan-500 to-blue-600",
    bullets: [
      "PostgreSQL schema + pgvector",
      "Toast API integration (auth, pulls)",
      "Square/Fintech connectors",
      "Universal POS data mapper & scheduler",
    ],
  },
  {
    id: "phase2",
    icon: <Wand2 className="h-7 w-7" />,
    title: "Phase 2 — LLM‑Driven Normalization",
    timing: "~2 weeks (part‑time)",
    cost: "40 hrs × $50 = $2,000 (+ ~$100–200/mo LLM)",
    color: "from-emerald-500 to-teal-600",
    bullets: [
      "Normalization microservice (DeepSeek/OpenAI‑compatible)",
      "Confidence scoring & advanced caching",
      "Human‑in‑the‑loop review UI",
    ],
  },
  {
    id: "phase3",
    icon: <LineChart className="h-7 w-7" />,
    title: "Phase 3 — Frontend & Client Management",
    timing: "~2 weeks (part‑time)",
    cost: "40 hrs × $50 = $1,500",
    color: "from-amber-500 to-orange-600",
    bullets: [
      "POS connection management UI",
      "Client onboarding workflow",
      "Dashboards: data quality, sync health, KPIs",
      "Responsive UI (mobile-friendly)",
    ],
  },
  {
    id: "phase4",
    icon: <Rocket className="h-7 w-7" />,
    title: "Phase 4 — Graph & Advanced Analytics",
    timing: "Future expansion",
    cost: "TBD (as needed)",
    color: "from-fuchsia-500 to-pink-600",
    bullets: [
      "Apache AGE property graph (inside Postgres)",
      "Cross‑POS analytics, predictive insights",
      "Anomaly detection & alerts",
    ],
  },
];

const kpis = [
  { label: "MVP Timeline", value: "6–8 weeks" },
  { label: "Monthly Infra", value: "~$24–$36" },
  { label: "Normalization Accuracy", value: "> 85%" },
  { label: "Manual Cleaning", value: "↓ 80%" },
];

const badges = [
  { icon: <ShieldCheck className="h-4 w-4" />, text: "Backups from Day 1" },
  { icon: <Server className="h-4 w-4" />, text: "Postgres + pgvector + AGE" },
  { icon: <CheckCircle2 className="h-4 w-4" />, text: "Human‑in‑the‑loop" },
];

export default function C2LRoadmapPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <div className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-50/50 via-white to-slate-50/50" />
        <header className="relative mx-auto max-w-6xl px-6 py-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center gap-8 text-center"
          >
            <div>
              <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
                C2L Consult — One‑Page Roadmap
              </h1>
              <p className="mt-3 max-w-2xl text-lg text-slate-600">
                Transform Excel‑based analytics into a scalable, low‑cost platform: Postgres
                foundation today, AI‑assisted normalization tomorrow, graph insights next.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {badges.map((b, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200/80"
                  >
                    {b.icon}
                    {b.text}
                  </span>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {kpis.map((k, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-slate-200/80 bg-white/80 px-5 py-4 text-center shadow-sm"
                >
                  <div className="text-sm uppercase tracking-wide text-slate-500">
                    {k.label}
                  </div>
                  <div className="mt-1 text-2xl font-semibold">{k.value}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </header>
      </div>

      {/* Timeline */}
      <main className="mx-auto max-w-6xl px-6 py-16">
        <section>
          <motion.ol
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.1 } },
            }}
            className="relative ml-4 border-l-2 border-slate-200 pl-8"
          >
            {phases.map((p) => (
              <motion.li
                key={p.id}
                variants={{ hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0 } }}
                className="group relative mb-12"
              >
                {/* Dot */}
                <span className="absolute -left-[41px] mt-2 h-4 w-4 rounded-full bg-white ring-4 ring-slate-300" />

                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-shadow duration-300 group-hover:shadow-md">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start">
                    <div
                      className={`flex h-14 w-14 flex-none items-center justify-center rounded-xl bg-gradient-to-br ${p.color} text-white shadow-md`}
                      aria-hidden
                    >
                      {p.icon}
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-xl font-semibold">{p.title}</h3>
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                          <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700 ring-1 ring-slate-200/80">
                            {p.timing}
                          </span>
                          <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700 ring-1 ring-slate-200/80">
                            {p.cost}
                          </span>
                        </div>
                      </div>
                      <ul className="mt-4 grid gap-3 text-base text-slate-700 md:grid-cols-2">
                        {p.bullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-3">
                            <CheckCircle2 className="mt-1 h-5 w-5 flex-none text-emerald-600" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </motion.li>
            ))}
          </motion.ol>
        </section>
      </main>

      {/* Footer */}
      <footer className="mx-auto max-w-6xl px-6 py-10 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} EmellemE · Built with Postgres, pgvector, and Apache AGE
      </footer>
    </div>
  );
}
