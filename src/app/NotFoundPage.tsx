import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/Button";
import { CardFan } from "../components/CardFan";
import { Pill } from "../components/Pill";
import { SiteHeader } from "../components/SiteHeader";

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto flex max-w-xl flex-col items-center px-5 py-10 text-center sm:py-16">
        <CardFan cards={["4", "0", "?", "0", "4"]} hiddenIndex={2} />
        <Pill tone="accent" size="sm" className="mt-6 uppercase tracking-[0.18em]">
          404
        </Pill>
        <h1 className="mt-3 text-balance font-display text-4xl font-extrabold tracking-[-0.04em] text-ink">
          This card isn&apos;t in the deck.
        </h1>
        <p className="mt-3 text-pretty text-sm leading-6 text-ink-muted">
          That page does not exist. The table is back this way.
        </p>
        <Button size="lg" className="mt-6" onClick={() => navigate("/")}>
          <ArrowLeft className="size-4.5" />
          Back to the lobby
        </Button>
      </main>
    </div>
  );
}
