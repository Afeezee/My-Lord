import HeroCarousel from "@/components/HeroCarousel";
import Reveal from "@/components/Reveal";
import {
  MessageSquareText,
  BookOpenCheck,
  Users,
  Home,
  KeyRound,
  HeartHandshake,
  Gavel,
  Briefcase,
  Building2,
  ShoppingCart,
  ShieldAlert,
} from "lucide-react";

const STEPS = [
  {
    icon: MessageSquareText,
    title: "Describe Your Situation",
    body: "Tell My Lord what happened in plain language — no legal jargon required.",
  },
  {
    icon: BookOpenCheck,
    title: "Receive Grounded Legal Information",
    body: "Get clear information drawn directly from relevant Nigerian legal documents, with sources.",
  },
  {
    icon: Users,
    title: "Connect With a Verified Lawyer",
    body: "See matched lawyers by practice area and state, ready to help with your specific case.",
  },
];

const AREAS = [
  { icon: Home, label: "Property Law" },
  { icon: KeyRound, label: "Tenancy" },
  { icon: HeartHandshake, label: "Family Law" },
  { icon: Gavel, label: "Criminal Law" },
  { icon: Briefcase, label: "Employment" },
  { icon: Building2, label: "Corporate" },
  { icon: ShoppingCart, label: "Consumer Rights" },
  { icon: ShieldAlert, label: "Cybercrime" },
];

export default function LandingPage() {
  return (
    <div>
      {/* Hero carousel */}
      <HeroCarousel />

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Reveal>
          <h2 className="text-center font-serif text-3xl font-semibold text-navy mb-10">
            How It Works
          </h2>
        </Reveal>
        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 120}>
              <div className="card-hover h-full rounded border border-navy/15 bg-white p-6 shadow-sm">
                <div className="flex h-12 w-12 items-center justify-center rounded bg-navy/5 text-navy">
                  <s.icon className="h-6 w-6" />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-gold">
                  Step {i + 1}
                </p>
                <h3 className="mt-1 font-serif text-lg font-semibold text-navy">
                  {s.title}
                </h3>
                <p className="mt-2 text-sm text-muted">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Practice areas */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Reveal>
          <h2 className="text-center font-serif text-3xl font-semibold text-navy mb-10">
            Practice Areas
          </h2>
        </Reveal>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {AREAS.map((a, i) => (
            <Reveal key={a.label} delay={i * 80}>
              <div className="card-hover group flex h-full flex-col items-center gap-3 rounded border border-navy/15 bg-white p-6 text-center shadow-sm">
                <a.icon className="h-8 w-8 text-gold transition-transform duration-300 group-hover:scale-110" />
                <span className="text-sm font-medium text-navy">{a.label}</span>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Disclaimer banner */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <Reveal>
          <div className="rounded border-l-4 border-gold bg-gold/10 p-5 text-sm text-ink">
            <strong className="text-gold-dark">⚠️ Important:</strong> My Lord provides
            legal <em>information</em>, not legal <em>advice</em>. Always consult a
            qualified Nigerian lawyer for your specific situation.
          </div>
        </Reveal>
      </section>
    </div>
  );
}
