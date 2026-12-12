"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import {
  prelaunchSignupAction,
  prelaunchSurveyAction,
  type PrelaunchSignupState,
  type PrelaunchSurveyState,
} from "@/modules/prelaunch/actions";
import { PRELAUNCH_INTERESTS, PRELAUNCH_PRICES } from "@/lib/prelaunch";
import { NEWSLETTER_DISCOUNT_PERCENT, SOCIAL_LINKS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "nxt_prelaunch";

/**
 * Parcours en 3 temps, sans changer de page :
 * 1. email → 2. deux questions facultatives (ce qui t'intéresse, prix juste) → 3. merci + réseaux.
 * L'étape atteinte est gardée en localStorage pour ne pas reproposer le
 * formulaire à quelqu'un qui revient.
 */
export function PrelaunchSignup() {
  const [signup, signupAction, signupPending] = useActionState<PrelaunchSignupState, FormData>(prelaunchSignupAction, {
    error: null,
  });
  const [stored, setStored] = useState<{ email: string; step: "survey" | "done" } | null>(null);
  const [source, setSource] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // Lecture d'état navigateur au montage (localStorage / URL) : rien à rendre côté serveur.
    /* eslint-disable react-hooks/set-state-in-effect */
    setSource(params.get("utm_source") ?? params.get("ref") ?? "");
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setStored(JSON.parse(raw));
    } catch {
      // stockage indisponible : on repart du formulaire
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  function persist(next: { email: string; step: "survey" | "done" }) {
    setStored(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignoré
    }
  }

  // Inscription réussie à l'instant → étape sondage (dérivée, pas d'état en plus).
  const current = stored ?? (signup.email ? { email: signup.email, step: "survey" as const } : null);

  useEffect(() => {
    if (!signup.email) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ email: signup.email, step: "survey" }));
    } catch {
      // ignoré
    }
  }, [signup.email]);

  if (current?.step === "done") return <ThankYou />;
  if (current?.step === "survey") return <Survey email={current.email} onDone={() => persist({ email: current.email, step: "done" })} />;

  return (
    <div>
      <form action={signupAction} className="flex flex-col gap-2.5 sm:flex-row">
        <input type="hidden" name="source" value={source} />
        <input
          type="text"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="absolute -left-[9999px] h-px w-px opacity-0"
        />
        <label htmlFor="prelaunch-email" className="sr-only">
          Adresse email
        </label>
        <input
          id="prelaunch-email"
          type="email"
          name="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="ton@email.com"
          className="h-13 w-full min-w-0 rounded-full sm:flex-1 border border-paper/25! bg-paper/10 px-5 text-base text-paper backdrop-blur-md placeholder:text-paper/50 focus-visible:border-paper! focus-visible:outline-none"
        />
        <button
          type="submit"
          disabled={signupPending}
          className="nxt-focus inline-flex h-13 shrink-0 items-center justify-center gap-2 rounded-full bg-paper px-7 text-xs font-bold uppercase tracking-[0.12em] text-ink transition hover:bg-mist active:scale-[0.98] disabled:opacity-60"
        >
          {signupPending ? "Inscription…" : "Je veux un accès"}
          {!signupPending && <ArrowRight size={15} strokeWidth={2.4} />}
        </button>
      </form>

      {signup.error && (
        <p role="alert" className="mt-3 text-sm font-medium text-accent">
          {signup.error}
        </p>
      )}

      <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-paper/75">
        <li className="flex items-center gap-1.5">
          <Check size={13} strokeWidth={3} className="text-accent" /> Accès avant le public
        </li>
        <li className="flex items-center gap-1.5">
          <Check size={13} strokeWidth={3} className="text-accent" /> −{NEWSLETTER_DISCOUNT_PERCENT}&nbsp;% offert
        </li>
        <li className="flex items-center gap-1.5">
          <Check size={13} strokeWidth={3} className="text-accent" /> Sans engagement
        </li>
      </ul>

      <p className="mt-5 max-w-md text-[11px] leading-relaxed text-paper/50">
        En t&apos;inscrivant, tu acceptes de recevoir les emails NXT (ouverture, offres). Désinscription en un clic.{" "}
        <Link href="/pages/confidentialite" className="underline underline-offset-2 hover:text-paper">
          Confidentialité
        </Link>
      </p>
    </div>
  );
}

function Survey({ email, onDone }: { email: string; onDone: () => void }) {
  const [state, action, pending] = useActionState<PrelaunchSurveyState, FormData>(prelaunchSurveyAction, { error: null });

  useEffect(() => {
    if (state.done) onDone();
  }, [state.done, onDone]);

  return (
    <div className="animate-fade-up rounded-3xl border border-paper/15! bg-ink/55 p-5 backdrop-blur-xl sm:p-7">
      <p className="flex items-center gap-2 text-sm font-semibold text-paper">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-ink">
          <Check size={12} strokeWidth={3.5} />
        </span>
        C&apos;est noté. Ton code −{NEWSLETTER_DISCOUNT_PERCENT}&nbsp;% arrive par email.
      </p>
      <h2 className="mt-5 text-xl font-extrabold tracking-tight text-paper sm:text-2xl">Aide-nous à construire le drop.</h2>
      <p className="mt-1 text-sm text-paper/60">2 questions, 10 secondes. Facultatif.</p>

      <form action={action} className="mt-6 space-y-6">
        <input type="hidden" name="email" value={email} />

        <fieldset>
          <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-paper/60">
            Ce que tu veux voir <span className="normal-case tracking-normal">(plusieurs choix)</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {PRELAUNCH_INTERESTS.map((option) => (
              <Chip key={option.id} type="checkbox" name="interests" value={option.id} label={option.label} />
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-paper/60">
            Un prix juste pour un t-shirt premium
          </legend>
          <div className="flex flex-wrap gap-2">
            {PRELAUNCH_PRICES.map((option) => (
              <Chip key={option.id} type="radio" name="price" value={option.id} label={option.label} />
            ))}
          </div>
        </fieldset>

        {state.error && (
          <p role="alert" className="text-sm font-medium text-accent">
            {state.error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={pending}
            className="nxt-focus inline-flex h-12 items-center gap-2 rounded-full bg-paper px-6 text-xs font-bold uppercase tracking-[0.12em] text-ink transition hover:bg-mist disabled:opacity-60"
          >
            {pending ? "Envoi…" : "Envoyer"}
          </button>
          <button type="button" onClick={onDone} className="text-xs font-semibold text-paper/55 underline underline-offset-4 hover:text-paper">
            Passer
          </button>
        </div>
      </form>
    </div>
  );
}

function Chip({ type, name, value, label }: { type: "checkbox" | "radio"; name: string; value: string; label: string }) {
  return (
    <label className="cursor-pointer">
      <input type={type} name={name} value={value} className="peer sr-only" />
      <span
        className={cn(
          "inline-flex h-10 items-center rounded-full border border-paper/25! px-4 text-sm font-medium text-paper/85 transition",
          "hover:border-paper/60! peer-checked:border-paper! peer-checked:bg-paper peer-checked:text-ink",
          "peer-focus-visible:ring-2 peer-focus-visible:ring-accent"
        )}
      >
        {label}
      </span>
    </label>
  );
}

function ThankYou() {
  return (
    <div className="animate-fade-up">
      <p className="flex items-center gap-2 text-base font-semibold text-paper">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-ink">
          <Check size={14} strokeWidth={3.5} />
        </span>
        Tu es sur la liste. On te prévient en premier.
      </p>
      <p className="mt-3 max-w-md text-sm text-paper/65">
        En attendant, les coulisses du drop se passent sur nos réseaux.
      </p>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <a
          href={SOCIAL_LINKS.instagram}
          target="_blank"
          rel="noreferrer"
          className="nxt-focus inline-flex h-12 items-center rounded-full bg-paper px-6 text-xs font-bold uppercase tracking-[0.12em] text-ink transition hover:bg-mist"
        >
          Instagram
        </a>
        <a
          href={SOCIAL_LINKS.tiktok}
          target="_blank"
          rel="noreferrer"
          className="nxt-focus inline-flex h-12 items-center rounded-full border border-paper/50! px-6 text-xs font-bold uppercase tracking-[0.12em] text-paper transition hover:bg-paper hover:text-ink"
        >
          TikTok
        </a>
      </div>
    </div>
  );
}
