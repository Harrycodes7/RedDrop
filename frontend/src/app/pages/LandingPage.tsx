import { useNavigate } from 'react-router';
import { Activity, Bell, CheckCircle, Droplet, MapPin, Users } from 'lucide-react';

const trustStats = [
  { value: '28K+', label: 'Verified Donors' },
  { value: '940+', label: 'Partner Hospitals' },
  { value: '99.2%', label: 'Critical Match Success' },
  { value: '< 7 min', label: 'Average Alert Dispatch' },
];

const pillars = [
  {
    title: 'Instant Match Routing',
    description:
      'Urgent requests are matched to active donors and nearby hospitals in seconds, not hours.',
    Icon: Activity,
  },
  {
    title: 'Transparent Availability',
    description:
      'Live inventory snapshots help teams avoid blind calls and prioritize the right blood group quickly.',
    Icon: Bell,
  },
  {
    title: 'Verified Donation Trail',
    description:
      'Every handoff is tracked with clear status updates from request to successful transfusion.',
    Icon: CheckCircle,
  },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="app-shell overflow-x-hidden relative">
      <div className="absolute inset-0 app-grid-overlay opacity-30" />
      <div className="fixed inset-0 pointer-events-none opacity-70">
        <div className="absolute -top-44 -left-32 h-[30rem] w-[30rem] rounded-full bg-red-600/20 blur-3xl" />
        <div className="absolute top-1/3 -right-24 h-[24rem] w-[24rem] rounded-full bg-orange-500/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-[20rem] w-[20rem] rounded-full bg-rose-500/10 blur-3xl" />
      </div>

      <header className="relative z-10 border-b border-slate-200/80 backdrop-blur-xl bg-white/55 dark:border-white/10 dark:bg-black/20">
        <div className="mx-auto max-w-7xl px-6 py-4 lg:px-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-lg shadow-red-600/30">
              <Droplet className="h-6 w-6 fill-white" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-wide font-sans-ui text-slate-800 dark:text-white">
                RedDrop
              </p>
              <p className="text-xs text-slate-400 dark:text-white/60 tracking-[0.22em] uppercase">Lifeline Network</p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm text-slate-500 dark:text-white/80">
            <a href="#how" className="hover:text-slate-800 dark:hover:text-white transition-colors">How It Works</a>
            <a href="#impact" className="hover:text-slate-800 dark:hover:text-white transition-colors">Impact</a>
            <a href="#join" className="hover:text-slate-800 dark:hover:text-white transition-colors">Join Us</a>
          </div>

          <button
            onClick={() => navigate('/login')}
            className="rounded-full border border-[#CBD5F5] px-5 py-2.5 text-sm font-semibold text-[#334155] bg-white/70 hover:bg-white transition-all dark:border-white/20 dark:text-white dark:bg-black/35 dark:hover:bg-black/50"
          >
            Sign In
          </button>
        </div>
      </header>

      <main className="relative z-10">
        <section className="mx-auto max-w-7xl px-6 pt-14 pb-10 lg:px-10 lg:pt-20">
          <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-500/8 px-4 py-1.5 text-xs uppercase tracking-[0.18em] text-slate-400 font-sans-ui dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-200">
                <MapPin className="h-3.5 w-3.5" />
                Real-time emergency donation network
              </p>

              <h1 className="mt-6 text-5xl leading-[0.98] sm:text-6xl lg:text-7xl font-display tracking-wide bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent dark:from-white dark:to-slate-300">
                When Seconds Count,
                <span className="block bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent dark:from-red-300 dark:via-red-400 dark:to-orange-300">
                  Every Drop Finds Its Way.
                </span>
              </h1>

              <p className="mt-6 max-w-2xl text-base text-slate-500 sm:text-lg leading-relaxed dark:text-white/75">
                RedDrop connects donors, hospitals, and blood banks through a single urgent-response platform built for speed,
                trust, and visibility. Coordinate faster, reduce shortages, and save more lives.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row gap-4">
                <button
                  onClick={() => navigate('/signup')}
                  className="rounded-2xl bg-red-500 px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-red-500/25 hover:-translate-y-0.5 hover:bg-red-600 hover:shadow-red-500/35 transition-all"
                >
                  Join The Network
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="rounded-2xl border border-[#CBD5F5] bg-transparent px-7 py-3.5 text-sm font-semibold text-[#334155] hover:bg-slate-50 transition-all dark:border-white/20 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                >
                  Open Dashboard
                </button>
              </div>
            </div>

            <div className="relative">
              <div className="rounded-[2rem] border border-slate-200 bg-white/80 p-6 backdrop-blur-xl shadow-xl shadow-slate-900/8 dark:border-white/10 dark:bg-gradient-to-br dark:from-white/10 dark:to-white/5 dark:shadow-2xl dark:shadow-black/40">
                <div className="flex items-center justify-between mb-6">
                  <p className="text-sm uppercase tracking-[0.14em] text-slate-400 dark:text-white/70">Live Overview</p>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs text-emerald-700 dark:bg-green-500/20 dark:text-green-300">Online</span>
                </div>

                <div className="space-y-4">
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 dark:bg-black/35 dark:border-white/10">
                    <p className="text-xs text-slate-400 dark:text-white/60">Critical Request</p>
                    <p className="mt-1 text-lg font-semibold text-slate-800 dark:text-white">O- Blood Needed • ICU Ward</p>
                    <p className="mt-1 text-xs text-slate-400 dark:text-red-200">Matched with 4 nearby donors in 02:34</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 dark:bg-black/35 dark:border-white/10">
                      <Users className="h-5 w-5 text-red-400 dark:text-red-300" />
                      <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">124</p>
                      <p className="text-xs text-slate-500 dark:text-white/60">Active donors now</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 dark:bg-black/35 dark:border-white/10">
                      <Activity className="h-5 w-5 text-orange-500 dark:text-orange-300" />
                      <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">31</p>
                      <p className="text-xs text-slate-500 dark:text-white/60">Requests in progress</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="impact" className="mx-auto max-w-7xl px-6 py-8 lg:px-10">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {trustStats.map((item) => (
              <div key={item.label} className="rounded-2xl border border-slate-200 bg-white/80 p-5 backdrop-blur-sm shadow-sm dark:border-white/10 dark:bg-white/5">
                <p className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-red-200">{item.value}</p>
                <p className="mt-1 text-xs md:text-sm text-slate-500 dark:text-white/65">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
          <div className="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-white/80 p-6 shadow-xl shadow-slate-900/8 sm:p-8 lg:p-10 dark:border-white/10 dark:bg-gradient-to-br dark:from-[#120a10] dark:via-[#090d17] dark:to-[#1a0d08] dark:shadow-2xl dark:shadow-black/25">
            <div className="pointer-events-none absolute -left-8 top-0 h-48 w-48 rounded-full bg-red-600/15 blur-3xl dark:bg-red-600/20" />
            <div className="pointer-events-none absolute bottom-0 right-0 h-56 w-56 rounded-full bg-orange-500/15 blur-3xl dark:bg-orange-500/20" />

            <div className="relative mb-8 flex items-end justify-between gap-6 flex-wrap">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-slate-400 dark:text-red-200/80">How RedDrop Works</p>
                <h2 className="mt-3 text-4xl sm:text-5xl leading-[0.94] font-display tracking-wide bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent dark:from-white dark:to-slate-300">
                  Precision Coordination
                  <span className="block text-slate-500 dark:text-white/70">Built For Medical Urgency</span>
                </h2>
              </div>
              <p className="max-w-md text-sm sm:text-base text-slate-500 leading-relaxed dark:text-white/65">
                A three-stage emergency workflow designed for real response teams: detect, route, and verify every donation handoff.
              </p>
            </div>

            <div className="relative grid gap-5 md:grid-cols-3">
              {pillars.map(({ title, description, Icon }, index) => (
                <article
                  key={title}
                  style={{ animationDelay: `${index * 120}ms` }}
                  className="group animate-fade-up-soft rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-red-500/10 hover:border-red-300/55 dark:border-white/12 dark:bg-gradient-to-b dark:from-white/12 dark:to-white/[0.04] dark:shadow-xl dark:shadow-black/25"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-12 w-12 rounded-2xl bg-red-500/15 border border-red-300/25 flex items-center justify-center transition-colors group-hover:bg-red-500/20">
                      <Icon className="h-6 w-6 text-red-100" />
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-white/45">0{index + 1}</span>
                  </div>
                  <h3 className="mt-5 text-2xl leading-tight font-display text-slate-800 dark:text-white">{title}</h3>
                  <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-500 dark:text-white/72">{description}</p>
                  <div className="mt-6 h-px w-full bg-gradient-to-r from-red-300/35 via-orange-300/25 to-transparent" />
                </article>
              ))}
            </div>

            <div className="relative mt-7 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 dark:border-white/10 dark:bg-black/20">
                <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400 dark:text-white/50">Signal</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-white/80">Request enters triage with blood group + urgency score</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 dark:border-white/10 dark:bg-black/20">
                <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400 dark:text-white/50">Dispatch</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-white/80">Nearby eligible donors and hospitals are contacted instantly</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 dark:border-white/10 dark:bg-black/20">
                <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400 dark:text-white/50">Closure</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-white/80">Every handoff is timestamped for trust, audits, and follow-up</p>
              </div>
            </div>
          </div>
        </section>

        <section id="join" className="mx-auto max-w-7xl px-6 pb-20 lg:px-10">
          <div className="rounded-[2rem] border border-red-200 bg-gradient-to-r from-red-50 via-white to-orange-50 p-8 md:p-10 backdrop-blur-sm shadow-xl shadow-slate-900/8 dark:border-red-300/30 dark:from-red-700/35 dark:via-red-600/25 dark:to-orange-500/20 dark:shadow-none">
            <h3 className="text-4xl sm:text-5xl leading-none font-display text-slate-800 dark:text-white">
              Be The Reason Someone Gets Another Morning.
            </h3>
            <p className="mt-4 max-w-2xl text-slate-500 dark:text-white/80">
              Register as a donor, hospital, or receiver and become part of a coordinated blood support system that never sleeps.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => navigate('/signup')}
                className="rounded-2xl bg-red-500 px-6 py-3 text-sm font-bold text-white hover:bg-red-600 transition-colors"
              >
                Create Account
              </button>
              <button
                onClick={() => navigate('/login')}
                className="rounded-2xl border border-[#CBD5F5] px-6 py-3 text-sm font-semibold text-[#334155] hover:bg-slate-50 transition-colors dark:border-white/40 dark:text-white dark:hover:bg-white/10"
              >
                I Already Have Access
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}