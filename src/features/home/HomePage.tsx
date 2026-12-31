import { EyeOff, Ghost, TimerReset } from "lucide-react";
import { CardFan } from "../../components/CardFan";
import { PigMark } from "../../components/Logo";
import { Pill } from "../../components/Pill";
import { SiteHeader } from "../../components/SiteHeader";
import { CreateRoomForm } from "./CreateRoomForm";

const houseRules = [
  {
    icon: EyeOff,
    title: "Face-down by default",
    body: "Votes stay secret until the table reveals them together. No accidental anchoring.",
  },
  {
    icon: Ghost,
    title: "No sign-up, no noise",
    body: "No accounts, emails, ads, or analytics. Open a link, pick a name, start pointing.",
  },
  {
    icon: TimerReset,
    title: "Rooms clean themselves up",
    body: "Every table disappears 24 hours after the last activity. Nothing lingers.",
  },
];

export function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <SiteHeader>
        <span className="hidden text-xs font-medium text-ink-muted sm:inline">
          No accounts. No ads. No nonsense.
        </span>
      </SiteHeader>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-6 sm:px-8 sm:pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:pb-24">
          <div className="flex flex-col items-start">
            <Pill tone="accent">
              <PigMark className="size-3.5" />
              Anonymous planning poker
            </Pill>

            <h1 className="mt-6 text-balance font-display text-[clamp(3rem,8vw,5.75rem)] font-extrabold leading-[0.9] tracking-[-0.05em] text-ink">
              Point stories,
              <br />
              <span className="text-accent">not fingers.</span>
            </h1>

            <p className="mt-6 max-w-md text-pretty text-lg leading-relaxed text-ink-muted">
              A calm, anonymous planning table for your team. Pick a card, reveal together, and get
              back to building.
            </p>

            <CardFan className="mt-12 hidden self-center sm:block lg:self-start lg:ml-10" />
          </div>

          <CreateRoomForm />
        </section>

        <section aria-labelledby="house-rules" className="px-3 pb-12 sm:px-8">
          <div className="lattice lattice-frame mx-auto max-w-6xl rounded-[2rem] px-6 py-10 text-on-table shadow-table sm:px-10 sm:py-14">
            <h2
              id="house-rules"
              className="font-display text-sm font-bold uppercase tracking-[0.2em] text-on-table/70"
            >
              House rules
            </h2>
            <div className="mt-8 grid gap-8 sm:grid-cols-3 sm:gap-6">
              {houseRules.map(({ icon: Icon, title, body }) => (
                <article key={title} className="flex flex-col gap-3">
                  <span className="grid size-11 place-items-center rounded-xl bg-card text-accent shadow-card">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="font-display text-xl font-bold tracking-[-0.02em]">{title}</h3>
                  <p className="text-sm leading-relaxed text-on-table/75">{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-8 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-2">
          <PigMark className="size-4 text-accent" />
          <span className="font-display font-bold text-ink">porker</span>
          <span>— planning poker without the noise.</span>
        </div>
        <span>Rooms expire 24 hours after the last activity. No tracking.</span>
      </footer>
    </div>
  );
}
