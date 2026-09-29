"use client";

import { useActionState, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, Gift, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { subscribeNewsletterAction, type NewsletterState } from "@/modules/newsletter/actions";
import { NEWSLETTER_DISCOUNT_PERCENT } from "@/lib/constants";

const STORAGE_KEY = "nxt_newsletter_popup";
const SHOW_AFTER_MS = 5000;
const SNOOZE_DAYS = 21;

/** Pages où le popup ne doit jamais interrompre (paiement, aide, panier). */
const EXCLUDED_PREFIXES = ["/pages/", "/cart", "/checkout", "/account", "/login", "/register"];

type StoredState = { status: "subscribed" | "dismissed"; at: number };

function readStored(): StoredState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredState) : null;
  } catch {
    return null;
  }
}

function writeStored(state: StoredState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Navigation privée ou stockage bloqué : le popup réapparaîtra, tant pis.
  }
}

const initialState: NewsletterState = { error: null };

export function NewsletterPopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(subscribeNewsletterAction, initialState);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (EXCLUDED_PREFIXES.some((p) => pathname?.startsWith(p))) return;

    const stored = readStored();
    if (stored?.status === "subscribed") return;
    if (stored?.status === "dismissed" && Date.now() - stored.at < SNOOZE_DAYS * 24 * 60 * 60 * 1000) return;

    const timer = setTimeout(() => setOpen(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  function close() {
    setOpen(false);
    writeStored({ status: "dismissed", at: Date.now() });
  }

  async function copyCode() {
    if (!state.code) return;
    try {
      await navigator.clipboard.writeText(state.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Presse-papiers indisponible : le code reste affichable et copiable à la main.
    }
  }

  useEffect(() => {
    if (state.success) writeStored({ status: "subscribed", at: Date.now() });
  }, [state.success]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Inscription à la newsletter"
            className="relative w-full max-w-md overflow-hidden rounded-3xl bg-paper shadow-2xl"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={close}
              aria-label="Fermer"
              className="nxt-focus absolute right-4 top-4 z-10 flex size-8 items-center justify-center rounded-full bg-paper/90 text-ink shadow-sm transition-colors hover:bg-paper"
            >
              <X size={16} strokeWidth={2.25} />
            </button>

            {state.success ? (
              <div className="flex flex-col items-center px-8 pb-8 pt-12 text-center">
                <div className="flex size-14 items-center justify-center rounded-full bg-ink text-paper">
                  <Check size={26} strokeWidth={2.5} />
                </div>
                <p className="mt-5 text-xs font-semibold uppercase tracking-[0.25em] text-muted">Inscription confirmée</p>
                <h2 className="mt-1.5 nxt-display text-[26px] leading-tight">Voici votre code</h2>
                <p className="mt-2 text-sm text-muted">Il vient aussi d&apos;atterrir dans votre boîte mail.</p>

                <button
                  type="button"
                  onClick={copyCode}
                  className="nxt-focus mt-6 flex w-full items-center justify-between rounded-2xl border-2 border-dashed border-ink/70 px-5 py-4 transition-colors hover:border-ink"
                >
                  <span className="nxt-display text-xl tracking-[0.12em]">{state.code}</span>
                  <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                    {copied ? (
                      <>
                        Copié <Check size={15} />
                      </>
                    ) : (
                      <>
                        Copier <Copy size={15} />
                      </>
                    )}
                  </span>
                </button>

                <Button type="button" variant="primary" size="lg" className="mt-6 w-full" onClick={close}>
                  Continuer mes achats
                </Button>
              </div>
            ) : (
              <>
                <div
                  className="relative overflow-hidden bg-ink px-8 pb-8 pt-9 text-paper"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(135deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 13px)",
                  }}
                >
                  <div className="flex items-center gap-2 text-paper/70">
                    <Gift size={16} strokeWidth={2} />
                    <p className="text-xs font-semibold uppercase tracking-[0.25em]">Offre de bienvenue</p>
                  </div>
                  <p className="nxt-display mt-3 text-[64px] leading-[0.9] tracking-tight">-{NEWSLETTER_DISCOUNT_PERCENT}%</p>
                  <p className="mt-2 text-sm font-medium text-paper/80">sur votre première commande</p>
                </div>

                <div className="px-8 pb-8 pt-6">
                  <p className="text-sm text-muted">
                    Inscrivez-vous à la newsletter NXT : votre code de bienvenue, les nouveautés et les prochains drops en avant-première.
                  </p>
                  <form action={formAction} className="mt-5 flex flex-col gap-3">
                    <Input type="email" name="email" placeholder="Votre email" required autoFocus />
                    {state.error && <p className="text-xs text-danger">{state.error}</p>}
                    <Button type="submit" variant="primary" size="lg" disabled={pending} className="w-full">
                      {pending ? "…" : "Recevoir mon code"}
                    </Button>
                  </form>
                  <p className="mt-4 text-center text-[11px] leading-relaxed text-muted">
                    En vous inscrivant, vous acceptez de recevoir les emails NXT. Désinscription possible à tout moment. Voir la{" "}
                    <Link href="/pages/confidentialite" className="underline">
                      politique de confidentialité
                    </Link>
                    .
                  </p>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
