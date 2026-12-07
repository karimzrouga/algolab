"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  CODE_LANGS,
  type CodeLang,
  type CodeLine,
} from "@/lib/scenarios/types";
import type { AnyScenario } from "@/lib/scenarios";
import type { Frame } from "@/lib/simulation/types";
import { COUNTER_LABELS, varValueText } from "@/lib/simulation/types";
import { IconBook } from "@/components/layout/icons";

type TabId = "explication" | "pseudocode" | "code" | "resultat";

const TABS: { id: TabId; label: string }[] = [
  { id: "explication", label: "Explication" },
  { id: "pseudocode", label: "Pseudocode" },
  { id: "code", label: "Code" },
  { id: "resultat", label: "Résultat" },
];

function activeLineIndex(lines: CodeLine[], anchor: string | undefined) {
  if (!anchor) return -1;
  return lines.findIndex((l) => l.keys?.includes(anchor));
}

function LineText({ text }: { text: string }) {
  const match = text.match(/(#|\/\/)/);
  if (!match || match.index === undefined) {
    return <>{text || " "}</>;
  }
  return (
    <>
      {text.slice(0, match.index)}
      <span className="text-ok-ink/80 italic">
        {text.slice(match.index)}
      </span>
    </>
  );
}

function CodeList({
  lines,
  anchor,
  numbered = true,
}: {
  lines: CodeLine[];
  anchor: string | undefined;
  numbered?: boolean;
}) {
  const active = activeLineIndex(lines, anchor);
  if (active === -1 && lines.length === 0) {
    return <p className="text-sm text-muted">Code indisponible.</p>;
  }
  return (
    <ol className="scroll-area overflow-auto rounded-lg border border-line bg-white/70 py-1 font-mono text-[12.5px] leading-relaxed lg:max-h-[46vh]">
      {lines.map((line, i) => (
        <li
          key={i}
          className={[
            "flex gap-2 px-2 py-0.5",
            i === active
              ? "border-l-4 border-accent bg-accent-soft font-semibold text-navy"
              : "border-l-4 border-transparent text-navy-soft",
          ].join(" ")}
          aria-current={i === active ? "true" : undefined}
        >
          <span
            aria-hidden
            className="w-6 shrink-0 select-none text-right text-muted/70"
          >
            {numbered ? i + 1 : ""}
          </span>
          <span className="whitespace-pre-wrap break-all">
            <LineText text={line.text} />
          </span>
        </li>
      ))}
    </ol>
  );
}

export function InfoPanel({
  scenario,
  frame,
  code,
  index,
  total,
  lastFrame,
  className = "",
}: {
  scenario: AnyScenario;
  frame: Frame | null;
  code: Record<CodeLang, CodeLine[]> | null;
  index: number;
  total: number;
  lastFrame: Frame | null;
  className?: string;
}) {
  const [tab, setTab] = useState<TabId>("explication");
  const [lang, setLang] = useState<CodeLang>("Pseudocode");
  const tablistRef = useRef<HTMLDivElement>(null);

  // Sur mobile, la barre d'onglets peut défiler : on garde l'onglet actif visible.
  useEffect(() => {
    const bar = tablistRef.current;
    if (!bar) return;
    const el = bar.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!el) return;
    if (el.offsetLeft < bar.scrollLeft) {
      bar.scrollTo({ left: Math.max(0, el.offsetLeft - 8), behavior: "auto" });
    } else if (el.offsetLeft + el.offsetWidth > bar.scrollLeft + bar.clientWidth) {
      bar.scrollTo({
        left: el.offsetLeft + el.offsetWidth - bar.clientWidth + 8,
        behavior: "auto",
      });
    }
  }, [tab]);

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = TABS.findIndex((t) => t.id === tab);
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setTab(TABS[(idx + 1) % TABS.length].id);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setTab(TABS[(idx - 1 + TABS.length) % TABS.length].id);
    }
  };

  const pseudocode = code?.Pseudocode ?? [];
  const activeCodeLines = code ? code[lang] : [];

  return (
    <section
      aria-label="Panneau de cours"
      className={[
        "card flex min-h-0 flex-col overflow-hidden lg:sticky lg:top-20 lg:max-h-[calc(100dvh-9rem)]",
        className,
      ].join(" ")}
    >
      <div
        ref={tablistRef}
        role="tablist"
        aria-label="Sections du cours"
        onKeyDown={onTabKey}
        className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-2 pt-2"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={[
              "shrink-0 whitespace-nowrap rounded-t-lg px-2.5 py-2 text-xs font-bold transition-colors sm:text-sm",
              tab === t.id
                ? "bg-accent-soft text-accent-ink"
                : "text-muted hover:bg-accent-soft/50 hover:text-accent-ink",
            ].join(" ")}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        tabIndex={0}
        className="scroll-area min-h-0 flex-1 overflow-y-auto p-4"
      >
        {tab === "explication" && (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-line bg-ivory/70 p-3">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
                <IconBook width={14} height={14} /> Objectif
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-navy-soft">
                {scenario.objective}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-muted">
                Étape {total > 0 ? index + 1 : 0} sur {total}
              </h3>
              <p className="mt-2 rounded-xl border-2 border-accent bg-accent-soft p-3 text-sm font-semibold leading-relaxed text-navy">
                {frame ? frame.explain : "Aucune étape en cours."}
              </p>
            </div>

            {frame && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-muted">
                  Instruction en cours
                </h3>
                {(() => {
                  const i = activeLineIndex(pseudocode, frame.anchor);
                  const line = i >= 0 ? pseudocode[i] : null;
                  return line ? (
                    <p className="mt-2 rounded-lg border border-line bg-white p-2.5 font-mono text-[12.5px] text-navy">
                      <span className="mr-2 text-muted">{i + 1}.</span>
                      {line.text}
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-muted">
                      L&apos;instruction correspondante n&apos;est pas
                      disponible pour cette étape.
                    </p>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {tab === "pseudocode" && (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-muted">
              Pseudocode de l&apos;algorithme — la ligne de l&apos;étape
              active est surlignée en orange.
            </p>
            <CodeList lines={pseudocode} anchor={frame?.anchor} />
          </div>
        )}

        {tab === "code" && (
          <div className="flex flex-col gap-3">
            <div
              role="group"
              aria-label="Choisir le langage"
              className="flex flex-wrap gap-1.5"
            >
              {CODE_LANGS.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  aria-pressed={lang === l}
                  className={[
                    "rounded-full border px-3 py-1.5 text-xs font-bold transition-colors",
                    lang === l
                      ? "border-accent-ink bg-accent-ink text-white"
                      : "border-line-strong bg-paper text-navy-soft hover:bg-accent-soft",
                  ].join(" ")}
                >
                  {l}
                </button>
              ))}
            </div>
            {code ? (
              <CodeList
                lines={activeCodeLines}
                anchor={frame?.anchor}
                numbered={lang === "Pseudocode"}
              />
            ) : (
              <p className="text-sm text-muted">
                Corrigez les données pour afficher le code.
              </p>
            )}
            <p className="text-[11px] text-muted">
              Exemple commenté, cohérent avec les valeurs de la simulation.
            </p>
          </div>
        )}

        {tab === "resultat" && (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-muted">
                Valeurs finales
              </h3>
              <div className="mt-2 rounded-lg border border-line bg-white p-3 font-mono text-sm text-navy">
                {lastFrame ? (
                  <FinalValues frame={lastFrame} />
                ) : (
                  <span className="font-sans text-muted">
                    Lancez la simulation pour obtenir un résultat.
                  </span>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-muted">
                Sorties ({frame ? frame.output.length : 0})
              </h3>
              <ul className="mt-2 space-y-1">
                {frame && frame.output.length > 0 ? (
                  frame.output.map((line, i) => (
                    <li
                      key={i}
                      className="rounded border border-line bg-ivory/70 px-2 py-1 font-mono text-[12.5px]"
                    >
                      {line}
                    </li>
                  ))
                ) : (
                  <li className="text-sm text-muted">
                    Aucune sortie pour l&apos;instant.
                  </li>
                )}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-muted">
                Compteurs
              </h3>
              <dl className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-line bg-white p-2">
                  <dt className="text-[11px] font-bold uppercase text-muted">
                    Étapes
                  </dt>
                  <dd className="font-title text-xl font-bold text-navy">
                    {total}
                  </dd>
                </div>
                {scenario.counters.map((key) => (
                  <div key={key} className="rounded-lg border border-line bg-white p-2">
                    <dt className="text-[11px] font-bold uppercase text-muted">
                      {COUNTER_LABELS[key]}
                    </dt>
                    <dd className="font-title text-xl font-bold text-accent-ink">
                      {lastFrame ? lastFrame.counters[key] : 0}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {lastFrame && (
              <p className="rounded-lg border border-line bg-ivory/70 p-2.5 text-xs leading-relaxed text-muted">
                <strong className="text-navy">Résumé :</strong>{" "}
                {lastFrame.explain}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

const distText = (d: number | null): string => (d === null ? "∞" : String(d));

function FinalValues({ frame }: { frame: Frame }) {
  if (frame.kind === "variables") {
    return (
      <ul className="space-y-1">
        {frame.vars.map((v) => (
          <li key={v.name}>
            {v.name} ={" "}
            <strong>
              {v.initialized ? varValueText(v) : "∅ (non initialisée)"}
            </strong>
          </li>
        ))}
      </ul>
    );
  }
  if (frame.kind === "cells") {
    return (
      <div className="space-y-1.5">
        <p>
          T = <strong>[{frame.values.join(", ")}]</strong>
        </p>
        {frame.status === "found" && frame.found !== null && (
          <p className="font-sans font-semibold text-ok-ink">
            ✓ Indice trouvé : {frame.found}
          </p>
        )}
        {frame.status === "notfound" && (
          <p className="font-sans font-semibold text-danger-ink">
            ✕ Introuvable (retour : -1)
          </p>
        )}
        {frame.status === "done" && (
          <p className="font-sans font-semibold text-ok-ink">
            ✓ Tri{" "}
            {frame.ascending === false ? "décroissant" : "croissant"} terminé
          </p>
        )}
      </div>
    );
  }
  if (frame.kind === "matrix") {
    return (
      <div className="space-y-1">
        <p>
          M = {frame.rows} × {frame.cols}
        </p>
        <ul className="space-y-0.5">
          {frame.values.map((row, i) => (
            <li key={i}>
              ligne {i} : [{row.join(", ")}]
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (frame.kind === "record") {
    return (
      <div className="space-y-1.5">
        {frame.instances.map((inst) => (
          <div key={inst.name}>
            <p className="font-mono font-semibold">
              {frame.typeName} {inst.name}
            </p>
            <ul className="ml-3 space-y-0.5">
              {inst.fields.map((f) => (
                <li key={f.name}>
                  {f.name} ={" "}
                  <strong>
                    {f.initialized
                      ? typeof f.value === "string"
                        ? `« ${f.value} »`
                        : f.value
                      : "∅"}
                  </strong>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {frame.aux.map((a) => (
          <p key={a.name}>
            {a.name} = <strong>{a.value}</strong>
          </p>
        ))}
      </div>
    );
  }
  if (frame.kind === "linked") {
    const chain: number[] = [];
    let cur: number | null = frame.head;
    let guard = 0;
    while (cur !== null && guard <= frame.nodes.length) {
      chain.push(cur);
      cur = frame.nodes[cur]?.next ?? null;
      guard++;
    }
    const chainText =
      chain
        .map((i) => frame.nodes[i].value)
        .join(" → ") + (chain.length > 0 ? " → ∅" : "∅");
    return (
      <div className="space-y-1.5">
        <p className="font-mono">
          liste = <strong>{chainText}</strong>
        </p>
        <p className="text-sm text-muted">
          {frame.doubly
            ? "Liste doublement chaînée : chaque nœud pointe vers son suivant et son précédent."
            : "Liste chaînée : chaque nœud pointe uniquement vers son suivant."}
        </p>
        {frame.status === "found" && (
          <p className="font-sans font-semibold text-ok-ink">
            ✓ Valeur trouvée dans la liste
          </p>
        )}
        {frame.status === "notfound" && (
          <p className="font-sans font-semibold text-danger-ink">
            ✕ Fin de liste (∅) : la valeur est absente
          </p>
        )}
        {frame.status === "done" && (
          <p className="font-sans font-semibold text-ok-ink">
            ✓ Opération terminée
          </p>
        )}
        {frame.aux.map((a) => (
          <p key={a.name}>
            {a.name} = <strong>{a.value}</strong>
          </p>
        ))}
      </div>
    );
  }
  if (frame.kind === "stack") {
    const content = frame.cells.slice(0, frame.top + 1);
    return (
      <div className="space-y-1.5">
        <p className="font-mono">
          pile = <strong>[{content.join(", ")}]</strong>
        </p>
        <p className="text-sm text-muted">
          Pile (LIFO) : sommet en {frame.top}, taille {frame.top + 1}.
        </p>
        {frame.status === "done" && (
          <p className="font-sans font-semibold text-ok-ink">
            ✓ Opération terminée
          </p>
        )}
        {frame.aux.map((a) => (
          <p key={a.name}>
            {a.name} = <strong>{a.value}</strong>
          </p>
        ))}
      </div>
    );
  }
  if (frame.kind === "queue") {
    const content = frame.cells.slice(frame.head, frame.tail + 1);
    return (
      <div className="space-y-1.5">
        <p className="font-mono">
          file = <strong>[{content.join(", ")}]</strong>
        </p>
        <p className="text-sm text-muted">
          File (FIFO) : tête {frame.head}, queue {frame.tail}, taille{" "}
          {Math.max(0, frame.tail - frame.head + 1)}.
        </p>
        {frame.status === "done" && (
          <p className="font-sans font-semibold text-ok-ink">
            ✓ Opération terminée
          </p>
        )}
        {frame.aux.map((a) => (
          <p key={a.name}>
            {a.name} = <strong>{a.value}</strong>
          </p>
        ))}
      </div>
    );
  }
  if (frame.kind === "tree") {
    return (
      <div className="space-y-1.5">
        <p className="font-mono">
          arbre = <strong>{frame.nodes.length} nœud(s)</strong>, racine ={" "}
          <strong>
            {frame.root === null ? "∅" : `#${frame.root} (valeur ${frame.nodes[frame.root].value})`}
          </strong>
        </p>
        <p className="text-sm text-muted">
          Arbre binaire de recherche : gauche &lt; nœud &lt; droite.
        </p>
        {frame.status === "found" && (
          <p className="font-sans font-semibold text-ok-ink">
            ✓ Valeur trouvée dans l&apos;arbre
          </p>
        )}
        {frame.status === "notfound" && (
          <p className="font-sans font-semibold text-danger-ink">
            ✕ Fin de branche (∅) : la valeur est absente
          </p>
        )}
        {frame.status === "done" && (
          <p className="font-sans font-semibold text-ok-ink">
            ✓ Opération terminée
          </p>
        )}
        {frame.aux.map((a) => (
          <p key={a.name}>
            {a.name} = <strong>{a.value}</strong>
          </p>
        ))}
      </div>
    );
  }
  if (frame.kind === "graph") {
    return (
      <div className="space-y-1.5">
        <p className="font-mono">
          graphe = <strong>{frame.n} nœuds</strong>,{" "}
          <strong>
            {frame.edges.length} arête(s)
          </strong>
        </p>
        <p className="text-sm text-muted">
          Graphe non orienté : les arêtes se lisent dans les deux sens.
        </p>
        {frame.dist !== null && (
          <p className="font-mono">
            dist ={" "}
            <strong>[{frame.dist.map((d) => distText(d)).join(", ")}]</strong>
          </p>
        )}
        {frame.path && frame.path.length > 1 && (
          <p className="font-mono">
            chemin = <strong>{frame.path.join(" → ")}</strong>
          </p>
        )}
        {frame.status === "done" && (
          <p className="font-sans font-semibold text-ok-ink">
            ✓ Parcours terminé
          </p>
        )}
        {frame.aux.map((a) => (
          <p key={a.name}>
            {a.name} = <strong>{a.value}</strong>
          </p>
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-1.5">
      <p>
        chaine = <strong>« {frame.chars.join("")} »</strong>
      </p>
      {frame.aux.map((a) => (
        <p key={a.name}>
          {a.name} = <strong>{a.value}</strong>
        </p>
      ))}
      {frame.results.map((r) => (
        <p key={r.label} className="text-ok-ink">
          {r.label} = « {r.value} »
        </p>
      )      )}
    </div>
  );
}

