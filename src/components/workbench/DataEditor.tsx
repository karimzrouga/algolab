"use client";

import type { AnyScenario } from "@/lib/scenarios";
import { IconAlert, IconCheck } from "@/components/layout/icons";

export function DataEditor({
  scenario,
  draft,
  errors,
  dirty,
  pending = false,
  onChange,
  onApply,
  onExample,
  className = "",
}: {
  scenario: AnyScenario;
  draft: Record<string, string>;
  errors: string[];
  dirty: boolean;
  /** La simulation n'est pas encore chargée : la validation est indisponible. */
  pending?: boolean;
  onChange: (key: string, value: string) => void;
  onApply: () => void;
  onExample: () => void;
  className?: string;
}) {
  return (
    <section
      aria-label="Données de la simulation"
      className={["card p-4 md:p-5", className].join(" ")}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-title text-base font-bold md:text-lg">
          Données de la simulation
        </h2>
        {scenario.inputHint && (
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            {scenario.inputHint}
          </span>
        )}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {scenario.fields.map((field) => {
          const id = `field-${field.key}`;
          const helpId = `${id}-help`;
          const errId = `${id}-err`;
          const hasError = errors.length > 0;
          return (
            <div key={field.key} className={field.kind === "select" ? "" : "sm:col-span-1"}>
              <label className="field-label" htmlFor={id}>
                {field.label}
              </label>
              {field.kind === "select" ? (
                <select
                  id={id}
                  className="field-input"
                  value={draft[field.key] ?? ""}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  aria-describedby={field.help ? helpId : undefined}
                >
                  {(field.options ?? []).map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={id}
                  type="text"
                  className="field-input"
                  value={draft[field.key] ?? ""}
                  placeholder={field.placeholder}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  aria-describedby={[
                    field.help ? helpId : null,
                    hasError ? errId : null,
                  ]
                    .filter(Boolean)
                    .join(" ") || undefined}
                  aria-invalid={hasError || undefined}
                />
              )}
              {field.help && (
                <p id={helpId} className="mt-1 text-[11px] leading-snug text-muted">
                  {field.help}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {errors.length > 0 && (
        <ul
          id="field-errors"
          role="alert"
          className="mt-3 space-y-1 rounded-xl border border-[#f3c9c9] bg-danger-soft p-3 text-sm text-danger-ink"
        >
          {errors.map((e) => (
            <li key={e} className="flex items-start gap-2">
              <IconAlert
                width={15}
                height={15}
                className="mt-0.5 shrink-0"
              />
              <span>{e}</span>
            </li>
          ))}
        </ul>
      )}

      {pending && (
        <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-muted">
          Chargement de la simulation…
        </p>
      )}

      {!pending && errors.length === 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-ok-ink">
          <IconCheck width={14} height={14} /> Données valides — la simulation
          utilisera ces valeurs au prochain démarrage.
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onApply}
          disabled={pending || errors.length > 0}
        >
          Appliquer les valeurs
        </button>
        <button
          type="button"
          className="btn btn-outline"
          onClick={onExample}
          disabled={pending}
        >
          Exemple
        </button>
        {dirty && !pending && errors.length === 0 && (
          <span className="chip chip-accent">Modifications non appliquées</span>
        )}
      </div>
    </section>
  );
}
