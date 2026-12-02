"use client";

import { useState } from "react";
import { useSettings } from "@/lib/settings";
import {
  getProgress,
  resetProgress,
  useProgress,
} from "@/lib/simulation/progress";
import { SPEED_DELAY, type Speed } from "@/lib/simulation/types";
import { IconAlert, IconCheck } from "@/components/layout/icons";

const SPEEDS: { value: Speed; label: string }[] = [
  { value: "lente", label: "Lente" },
  { value: "normale", label: "Normale" },
  { value: "rapide", label: "Rapide" },
];

export function SettingsPanel() {
  const { speed, animations, update } = useSettings();
  const progress = useProgress();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const completedCount = Object.values(progress.completed).filter(
    (p) => p >= 100,
  ).length;

  const doReset = () => {
    resetProgress();
    setConfirmReset(false);
    setResetDone(true);
    window.setTimeout(() => setResetDone(false), 3000);
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="card p-5" aria-labelledby="vitesse">
        <h2 id="vitesse" className="font-title text-lg font-bold">
          Vitesse de lecture
        </h2>
        <p className="mt-1 text-sm text-muted">
          Durée entre deux étapes de la simulation.
        </p>
        <div role="group" aria-label="Vitesse de lecture" className="mt-3 flex flex-wrap gap-2">
          {SPEEDS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => update({ speed: s.value })}
              aria-pressed={speed === s.value}
              className={[
                "rounded-xl border-2 px-4 py-2 text-sm font-bold transition-colors",
                speed === s.value
                  ? "border-accent-ink bg-accent-ink text-white"
                  : "border-line-strong bg-paper text-navy-soft hover:bg-accent-soft",
              ].join(" ")}
            >
              {s.label}
              <span className="ml-2 text-[11px] font-semibold opacity-80">
                {SPEED_DELAY[s.value]} ms
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="card p-5" aria-labelledby="animations">
        <h2 id="animations" className="font-title text-lg font-bold">
          Animations
        </h2>
        <p className="mt-1 text-sm text-muted">
          Activez ou désactivez les animations pédagogiques. Le système
          respecte aussi votre réglage « animations réduites ».
        </p>
        <label className="mt-3 flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={animations}
            onChange={(e) => update({ animations: e.target.checked })}
            className="h-5 w-5 accent-accent-ink"
          />
          <span className="text-sm font-semibold text-navy">
            Animer les transitions de la simulation
          </span>
        </label>
      </section>

      <section className="card p-5" aria-labelledby="progression">
        <h2 id="progression" className="font-title text-lg font-bold">
          Ma progression
        </h2>
        <p className="mt-1 text-sm text-muted">
          Progression enregistrée uniquement dans ce navigateur (localStorage).
        </p>
        <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-ivory/70 p-3">
            <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
              Leçons terminées
            </dt>
            <dd className="font-title text-2xl font-bold text-navy">
              {completedCount}
            </dd>
          </div>
          <div className="rounded-xl border border-line bg-ivory/70 p-3">
            <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
              Leçons commencées
            </dt>
            <dd className="font-title text-2xl font-bold text-navy">
              {Object.keys(progress.completed).length}
            </dd>
          </div>
          <div className="rounded-xl border border-line bg-ivory/70 p-3">
            <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
              Dernière leçon
            </dt>
            <dd className="mt-1 text-sm font-semibold text-navy">
              {progress.lastLesson ?? "—"}
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {confirmReset ? (
            <>
              <span className="text-sm font-semibold text-danger-ink">
                Effacer toute la progression ?
              </span>
              <button type="button" className="btn btn-danger" onClick={doReset}>
                Oui, tout effacer
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirmReset(false)}
              >
                Annuler
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setConfirmReset(true)}
            >
              Réinitialiser ma progression
            </button>
          )}
          {resetDone && (
            <span className="flex items-center gap-1.5 text-sm font-semibold text-ok-ink">
              <IconCheck width={15} height={15} /> Progression effacée.
            </span>
          )}
        </div>
      </section>

      <section className="card flex items-start gap-3 p-5" aria-labelledby="raccourcis">
        <IconAlert width={18} height={18} className="mt-0.5 shrink-0 text-accent-ink" />
        <div>
          <h2 id="raccourcis" className="font-title text-lg font-bold">
            Raccourcis clavier (simulation)
          </h2>
          <ul className="mt-2 grid gap-1.5 text-sm text-muted sm:grid-cols-2">
            <li>
              <kbd className="kbd">Espace</kbd> — lecture / pause
            </li>
            <li>
              <kbd className="kbd">→</kbd> — étape suivante
            </li>
            <li>
              <kbd className="kbd">←</kbd> — étape précédente
            </li>
            <li>
              <kbd className="kbd">R</kbd> — réinitialiser
            </li>
          </ul>
          <p className="mt-2 text-[11px] text-muted">
            Vérifiez l&apos;état courant :{" "}
            {getProgress().lastLesson ?? "aucune leçon encore"}
          </p>
        </div>
      </section>
    </div>
  );
}
