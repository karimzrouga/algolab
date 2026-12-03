"use client";

import type { Dispatch } from "react";
import type { PlayerAction, PlayerState } from "@/lib/simulation/player";
import type { Speed } from "@/lib/simulation/types";
import {
  IconNext,
  IconPause,
  IconPlay,
  IconPrev,
  IconReset,
} from "@/components/layout/icons";

const SPEEDS: { value: Speed; label: string }[] = [
  { value: "lente", label: "Lente" },
  { value: "normale", label: "Normale" },
  { value: "rapide", label: "Rapide" },
];

export function Controls({
  state,
  dispatch,
  disabled,
  className = "",
}: {
  state: PlayerState;
  dispatch: Dispatch<PlayerAction>;
  disabled: boolean;
  className?: string;
}) {
  const total = state.total;
  const atStart = state.index <= 0;
  const atEnd = total === 0 || state.index >= total - 1;
  const playing = state.status === "playing";

  return (
    <section
      aria-label="Commandes de simulation"
      className={[
        "card sticky bottom-0 z-20 p-3 max-md:pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:p-4",
        className,
      ].join(" ")}
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => dispatch({ type: "reset" })}
          disabled={disabled || (atStart && !playing)}
          title="Revenir à la première étape (R)"
        >
          <IconReset width={16} height={16} />
          <span className="hidden sm:inline">Réinitialiser</span>
        </button>

        <button
          type="button"
          className="btn btn-outline"
          onClick={() => dispatch({ type: "prev" })}
          disabled={disabled || atStart}
          title="Étape précédente (←)"
        >
          <IconPrev width={16} height={16} />
          <span className="hidden sm:inline">Précédente</span>
        </button>

        <button
          type="button"
          className="btn btn-play min-w-32"
          onClick={() =>
            dispatch({ type: playing ? "pause" : "play" })
          }
          disabled={disabled || total === 0}
          title="Démarrer ou mettre en pause (Espace)"
        >
          {playing ? (
            <IconPause width={16} height={16} />
          ) : (
            <IconPlay width={16} height={16} />
          )}
          {playing
            ? "Pause"
            : state.index > 0
              ? "Reprendre"
              : "Démarrer"}
        </button>

        <button
          type="button"
          className="btn btn-outline"
          onClick={() => dispatch({ type: "next" })}
          disabled={disabled || atEnd}
          title="Étape suivante (→)"
        >
          <span className="hidden sm:inline">Suivante</span>
          <IconNext width={16} height={16} />
        </button>

        <label className="ml-auto flex items-center gap-2 text-xs font-bold text-muted">
          Vitesse
          <select
            className="field-input !w-auto !py-1.5 text-xs"
            value={state.speed}
            disabled={disabled}
            onChange={(e) =>
              dispatch({ type: "setSpeed", speed: e.target.value as Speed })
            }
          >
            {SPEEDS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <input
          type="range"
          className="step-range"
          min={0}
          max={Math.max(0, total - 1)}
          value={state.index}
          disabled={disabled || total === 0}
          onChange={(e) =>
            dispatch({ type: "goto", index: Number(e.target.value) })
          }
          aria-label="Position dans la simulation"
          aria-valuetext={`Étape ${state.index + 1} sur ${total}`}
        />
        <span className="chip shrink-0 tabular-nums">
          Étape <strong>{total > 0 ? state.index + 1 : 0}</strong>
          <span className="text-muted">/</span>
          {total}
        </span>
      </div>

      <p className="mt-2 hidden text-[11px] text-muted md:block">
        Raccourcis : Espace = lecture/pause · ← → = une étape · R = réinitialiser
      </p>
    </section>
  );
}
