import { parseNumber } from "@/lib/simulation/inputs";
import { recorder } from "@/lib/simulation/record";
import type {
  ExprToken,
  VarCard,
  VariablesFrame,
} from "@/lib/simulation/types";
import { L, type Scenario } from "./types";

const fmt = (n: number): string => String(n);

const card = (name: string, value: number | null): VarCard => ({
  name,
  type: "entier",
  value,
  initialized: value !== null,
});

const opTok = (text: string): ExprToken => ({ text, role: "operator" });

const val = (text: string, value: number, state?: ExprToken["state"]): ExprToken => ({
  text,
  role: "operand",
  value: fmt(value),
  state,
});

const parseN = (
  raw: Record<string, string>,
  opts: { min: number; max: number; label: string },
) => {
  const n = parseNumber(raw.n ?? "", {
    label: opts.label,
    integers: true,
    min: opts.min,
    max: opts.max,
  });
  if (!n.ok) return n;
  return { ok: true as const, value: { n: n.value } };
};

const fieldN = (label: string, placeholder: string, help: string) => ({
  key: "n",
  label,
  kind: "text" as const,
  placeholder,
  help,
});

/** factoriel de k (1 pour k <= 1) */
const factoriel = (k: number): number => {
  let v = 1;
  for (let i = 2; i <= k; i++) v *= i;
  return v;
};

/* ------------------------------------------------------------------ */
/* 23. Comprendre l'appel récursif                                      */
/* ------------------------------------------------------------------ */

interface FactorielInput {
  n: number;
}

export const appelRecursif: Scenario<FactorielInput> = {
  id: "appel-recursif",
  lesson: 23,
  title: "Comprendre l'appel récursif",
  category: "recursivite",
  objective:
    "Une fonction récursive s'appelle elle-même : factoriel(n) calcule n × factoriel(n - 1) en attendant son résultat, jusqu'au cas de base factoriel(1) = 1, puis les multiplications remontent une par une.",
  fields: [
    fieldN("Entier n (factorielle)", "5", "De 1 à 12 — factoriel(12) tient dans un entier."),
  ],
  defaults: { n: "5" },
  validate(raw) {
    return parseN(raw, { min: 1, max: 12, label: "la valeur de n" });
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { n } = input;
    const objectif = factoriel(n);

    r.push(
      "start",
      `Objectif : calculer factoriel(${n}) = ${objectif} en faisant appel à la fonction elle-même, jusqu'au cas de base n <= 1.`,
      { vars: [card("n", null), card("resultat", null)], change: null, expr: null },
    );

    // Descente : n, n-1, ..., 2 (chaque appel attend le suivant)
    for (let k = n; k >= 2; k--) {
      r.push(
        "call",
        `Appel factoriel(${k}) : cas de base ${k} <= 1 → faux. On attend le résultat de factoriel(${k - 1}).`,
        {
          vars: [card("n", k), card("resultat", null)],
          change:
            k === n
              ? { name: "n", from: "∅", to: fmt(k) }
              : { name: "n", from: fmt(k + 1), to: fmt(k) },
          expr: {
            tokens: [val("n", k, "done"), opTok("<="), val("1", 1, "done")],
            sub: `${k} <= 1 = faux`,
            note: `Empilement : factoriel(${k}) en attente.`,
          },
        },
      );
      r.bump("comparisons");
    }

    // Cas de base
    r.push(
      "base",
      `Cas de base : 1 <= 1 → vrai. factoriel(1) retourne 1 immédiatement — la récursion s'arrête.`,
      {
        vars: [card("n", 1), card("resultat", 1)],
        change: { name: "resultat", from: "∅", to: "1" },
        expr: {
          tokens: [val("n", 1, "done"), opTok("<="), val("1", 1, "done")],
          sub: `1 <= 1 = vrai`,
          note: "Retour immédiat, aucun nouvel appel.",
        },
      },
    );
    r.bump("comparisons");
    r.bump("assignments");
    r.bump("reads");

    // Remontée : 2 × 1, 3 × 2, ..., n × …
    let total = 1;
    for (let k = 2; k <= n; k++) {
      const prev = total;
      total *= k;
      r.push(
        "mul",
        `Retour de factoriel(${k - 1}) = ${prev} : on calcule ${k} × ${prev} = ${total}.`,
        {
          vars: [card("n", k), card("resultat", total)],
          change: { name: "resultat", from: fmt(prev), to: fmt(total) },
          expr: {
            tokens: [val("n", k, "done"), opTok("×"), val("résultat", prev, "done")],
            sub: `${k} × ${prev} = ${total}`,
            note: `Dépilement : factoriel(${k}) se termine.`,
          },
        },
      );
      r.bump("assignments");
      r.bump("reads");
    }

    r.print(`factoriel(${n}) = ${total}`);
    r.bump("reads");

    r.push(
      "end",
      `Fin : factoriel(${n}) = ${total}. Toutes les multiplications ont été dépliées et la pile d'appels est vide.`,
      { vars: [card("n", n), card("resultat", total)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { n } = input;
    const f = factoriel(n);
    return {
      Pseudocode: [
        L("Début", "start"),
        L("fonction factoriel(n) : entier", "start"),
        L("  si n <= 1 alors             # cas de base", "base"),
        L("    retourner 1", "base"),
        L("  sinon", "base"),
        L("    retourner n × factoriel(n - 1)   # appel récursif", "call", "mul"),
        L("  fin si", "call", "mul"),
        L("fin fonction", "call", "mul"),
        L(`résultat ← factoriel(${n})     # → ${f}`, "start"),
        L(`afficher(résultat)            # = ${f}`, "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int factoriel(int n) {", "start"),
        L("    if (n <= 1) return 1;              // cas de base", "base"),
        L("    return n * factoriel(n - 1);       // appel récursif", "call", "mul"),
        L("}"),
        L("int main(void) {"),
        L(`    int resultat = factoriel(${n});     // → ${f}`, "start"),
        L(`    printf("%d\\n", resultat);           // = ${f}`, "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("def factoriel(n):", "start"),
        L("    if n <= 1:                     # cas de base", "base"),
        L("        return 1", "base"),
        L("    return n * factoriel(n - 1)    # appel récursif", "call", "mul"),
        L(`resultat = factoriel(${n})        # → ${f}`, "start"),
        L(`print(resultat)                   # = ${f}`, "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static int factoriel(int n) {", "start"),
        L("        if (n <= 1) return 1;              // cas de base", "base"),
        L("        return n * factoriel(n - 1);       // appel récursif", "call", "mul"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        int resultat = factoriel(${n});     // → ${f}`, "start"),
        L(`        System.out.println(resultat);       // = ${f}`, "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("function factoriel(n: number): number {", "start"),
        L("  if (n <= 1) return 1;                  // cas de base", "base"),
        L("  return n * factoriel(n - 1);           // appel récursif", "call", "mul"),
        L("}"),
        L(`const resultat: number = factoriel(${n}); // → ${f}`, "start"),
        L(`console.log(resultat);                   // = ${f}`, "end"),
      ],
      JavaScript: [
        L("function factoriel(n) {", "start"),
        L("  if (n <= 1) return 1;                  // cas de base", "base"),
        L("  return n * factoriel(n - 1);           // appel récursif", "call", "mul"),
        L("}"),
        L(`const resultat = factoriel(${n});         // → ${f}`, "start"),
        L(`console.log(resultat);                   // = ${f}`, "end"),
      ],
    };
  },
  counters: ["comparisons", "assignments", "reads"],
  inputHint: "la valeur de n",
};

/* ------------------------------------------------------------------ */
/* 24. Dérouler la pile d'appels                                       */
/* ------------------------------------------------------------------ */

interface SommeInput {
  n: number;
}

export const pileAppels: Scenario<SommeInput> = {
  id: "pile-appels",
  lesson: 24,
  title: "Dérouler la pile d'appels",
  category: "recursivite",
  objective:
    "Chaque appel récursif s'empile en attendant le suivant : somme(n) attend somme(n - 1) jusqu'au cas de base. Les résultats se déplient ensuite un par un pour construire le total.",
  fields: [
    fieldN("Dernier entier à additionner (n)", "4", "Calcule 1 + 2 + ... + n, de 1 à 12."),
  ],
  defaults: { n: "4" },
  validate(raw) {
    return parseN(raw, { min: 1, max: 12, label: "la valeur de n" });
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { n } = input;
    const objectif = (n * (n + 1)) / 2;

    r.push(
      "start",
      `Objectif : calculer 1 + 2 + ... + ${n} = ${objectif} avec somme(n) récursive, en observant la pile d'appels.`,
      { vars: [card("n", null), card("total", null)], change: null, expr: null },
    );

    // Empilement : n, n-1, ..., 2
    for (let k = n; k >= 2; k--) {
      r.push(
        "pile",
        `Empilement : somme(${k}) appelle somme(${k - 1}) — la pile compte ${n - k + 1} appel(s) en attente.`,
        {
          vars: [card("n", k), card("total", null)],
          change:
            k === n
              ? { name: "n", from: "∅", to: fmt(k) }
              : { name: "n", from: fmt(k + 1), to: fmt(k) },
          expr: {
            tokens: [val("n", k, "done"), opTok("<="), val("1", 1, "done")],
            sub: `${k} <= 1 = faux`,
            note: `somme(${k}) attend somme(${k - 1}).`,
          },
        },
      );
      r.bump("comparisons");
    }

    // Sommet de la pile : cas de base
    r.push(
      "base",
      "Sommet : cas de base somme(1) = 1. L'appel du haut se termine et la pile commence à se dépiler.",
      {
        vars: [card("n", 1), card("total", 1)],
        change: { name: "total", from: "∅", to: "1" },
        expr: {
          tokens: [val("n", 1, "done"), opTok("<="), val("1", 1, "done")],
          sub: `1 <= 1 = vrai`,
          note: "Retour immédiat : la pile se dépile.",
        },
      },
    );
    r.bump("comparisons");
    r.bump("assignments");
    r.bump("reads");

    // Dépilement : 1+2, ... jusqu'à n
    let total = 1;
    for (let k = 2; k <= n; k++) {
      const prev = total;
      total += k;
      r.push(
        "depile",
        `Dépilement : somme(${k}) reçoit ${prev}, calcule ${k} + ${prev} = ${total} et se termine.`,
        {
          vars: [card("n", k), card("total", total)],
          change: { name: "total", from: fmt(prev), to: fmt(total) },
          expr: {
            tokens: [val("n", k, "done"), opTok("+"), val("total", prev, "done")],
            sub: `${k} + ${prev} = ${total}`,
            note: `Sommet restant : somme(${k}).`,
          },
        },
      );
      r.bump("assignments");
      r.bump("reads");
    }

    r.print(`total = ${total}`);
    r.bump("reads");

    r.push(
      "end",
      `Fin : la pile est vide, total = ${objectif}. Les ${n > 1 ? n - 1 : 0} appel(s) se sont dépliés dans l'inverse de leur ordre d'empilement.`,
      { vars: [card("n", n), card("total", total)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { n } = input;
    const total = (n * (n + 1)) / 2;
    return {
      Pseudocode: [
        L("Début", "start"),
        L("fonction somme(n) : entier", "start"),
        L("  si n <= 1 alors             # sommet de la pile", "base"),
        L("    retourner n", "base"),
        L("  sinon", "base"),
        L("    retourner n + somme(n - 1)        # empilement", "pile"),
        L("  fin si", "pile", "depile"),
        L("fin fonction", "pile", "depile"),
        L(`total ← somme(${n})          # → ${total}`, "start"),
        L(`afficher(total)              # = ${total}`, "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int somme(int n) {", "start"),
        L("    if (n <= 1) return n;              // sommet de la pile", "base"),
        L("    return n + somme(n - 1);           // empilement", "pile"),
        L("}"),
        L("int main(void) {"),
        L(`    int total = somme(${n});            // → ${total}`, "start"),
        L(`    printf("%d\\n", total);              // = ${total}`, "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("def somme(n):", "start"),
        L("    if n <= 1:                     # sommet de la pile", "base"),
        L("        return n", "base"),
        L("    return n + somme(n - 1)        # empilement", "pile"),
        L(`total = somme(${n})              # → ${total}`, "start"),
        L(`print(total)                     # = ${total}`, "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static int somme(int n) {", "start"),
        L("        if (n <= 1) return n;              // sommet de la pile", "base"),
        L("        return n + somme(n - 1);           // empilement", "pile"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        int total = somme(${n});            // → ${total}`, "start"),
        L(`        System.out.println(total);          // = ${total}`, "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("function somme(n: number): number {", "start"),
        L("  if (n <= 1) return n;                  // sommet de la pile", "base"),
        L("  return n + somme(n - 1);               // empilement", "pile"),
        L("}"),
        L(`const total: number = somme(${n});       // → ${total}`, "start"),
        L(`console.log(total);                      // = ${total}`, "end"),
      ],
      JavaScript: [
        L("function somme(n) {", "start"),
        L("  if (n <= 1) return n;                  // sommet de la pile", "base"),
        L("  return n + somme(n - 1);               // empilement", "pile"),
        L("}"),
        L(`const total = somme(${n});               // → ${total}`, "start"),
        L(`console.log(total);                      // = ${total}`, "end"),
      ],
    };
  },
  counters: ["comparisons", "assignments", "reads"],
  inputHint: "la valeur de n",
};

/* ------------------------------------------------------------------ */
/* 25. Poser un cas de base                                            */
/* ------------------------------------------------------------------ */

interface CasBaseInput {
  n: number;
}

export const casDeBase: Scenario<CasBaseInput> = {
  id: "cas-de-base",
  lesson: 25,
  title: "Poser un cas de base",
  category: "recursivite",
  objective:
    "Le cas de base arrête la récursion : si n <= 1, factoriel retourne 1 sans aucun nouvel appel. Sans lui, factoriel(n - 1) s'appellerait sans fin et la pile déborderait.",
  fields: [
    fieldN("Entier n (factorielle)", "1", "0 ou 1 = arrêt immédiat ; 2 à 12 = descente puis arrêt."),
  ],
  defaults: { n: "1" },
  validate(raw) {
    return parseN(raw, { min: 0, max: 12, label: "la valeur de n" });
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { n } = input;
    const base = n <= 1 ? n : 1;

    r.push(
      "start",
      `Objectif : vérifier que le cas de base n <= 1 arrête la récursion de factoriel(${n}).`,
      { vars: [card("n", null), card("resultat", null)], change: null, expr: null },
    );

    // Descente (uniquement si n >= 2)
    for (let k = n; k >= 2; k--) {
      r.push(
        "test",
        `Test du cas de base : ${k} <= 1 → faux. La récursion continue par factoriel(${k - 1}).`,
        {
          vars: [card("n", k), card("resultat", null)],
          change:
            k === n
              ? { name: "n", from: "∅", to: fmt(k) }
              : { name: "n", from: fmt(k + 1), to: fmt(k) },
          expr: {
            tokens: [val("n", k, "done"), opTok("<="), val("1", 1, "done")],
            sub: `${k} <= 1 = faux`,
            note: "Sans cas de base ici, l'appel ne s'arrêterait jamais.",
          },
        },
      );
      r.bump("comparisons");
    }

    // Cas de base : l'arrêt
    r.push(
      "base",
      n <= 1
        ? `Cas de base : ${base} <= 1 → vrai dès le premier appel — la récursion s'arrête immédiatement, aucun empilement.`
        : `Cas de base : ${base} <= 1 → vrai. La récursion S'ARRÊTE ici — sans cet arrêt, factoriel(0) s'appellerait encore et sans fin.`,
      {
        vars: [card("n", base), card("resultat", 1)],
        change: { name: "resultat", from: "∅", to: "1" },
        expr: {
          tokens: [val("n", base, "done"), opTok("<="), val("1", 1, "done")],
          sub: `${base} <= 1 = vrai`,
          note: "Le point d'arrêt de la récursion.",
        },
      },
    );
    r.bump("comparisons");
    r.bump("assignments");
    r.bump("reads");

    // Remontée
    let total = 1;
    for (let k = 2; k <= n; k++) {
      const prev = total;
      total *= k;
      r.push(
        "mul",
        `Retour de factoriel(${k - 1}) = ${prev} : ${k} × ${prev} = ${total}.`,
        {
          vars: [card("n", k), card("resultat", total)],
          change: { name: "resultat", from: fmt(prev), to: fmt(total) },
          expr: {
            tokens: [val("n", k, "done"), opTok("×"), val("résultat", prev, "done")],
            sub: `${k} × ${prev} = ${total}`,
            note: "Dépilement vers le programme appelant.",
          },
        },
      );
      r.bump("assignments");
      r.bump("reads");
    }

    r.print(`factoriel(${n}) = ${total}`);
    r.bump("reads");

    r.push(
      "end",
      `Fin : factoriel(${n}) = ${total}. Grâce au cas de base, la pile est revenue à zéro — sans lui, plus jamais de retour (débordement de pile).`,
      { vars: [card("n", n), card("resultat", total)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { n } = input;
    const f = factoriel(n);
    return {
      Pseudocode: [
        L("Début", "start"),
        L("fonction factoriel(n) : entier", "start"),
        L("  si n <= 1 alors             # cas de base = arrêt", "test", "base"),
        L("    retourner 1               # sans lui : récursion infinie", "base"),
        L("  sinon", "test"),
        L("    retourner n × factoriel(n - 1)", "test", "mul"),
        L("  fin si", "mul"),
        L("fin fonction", "mul"),
        L(`résultat ← factoriel(${n})     # → ${f}`, "start"),
        L(`afficher(résultat)            # = ${f}`, "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int factoriel(int n) {", "start"),
        L("    if (n <= 1) return 1;              // cas de base = arrêt", "test", "base"),
        L("    return n * factoriel(n - 1);       // sans lui : infini", "test", "mul"),
        L("}"),
        L("int main(void) {"),
        L(`    int resultat = factoriel(${n});     // → ${f}`, "start"),
        L(`    printf("%d\\n", resultat);           // = ${f}`, "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("def factoriel(n):", "start"),
        L("    if n <= 1:                     # cas de base = arrêt", "test", "base"),
        L("        return 1                   # sans lui : récursion infinie", "base"),
        L("    return n * factoriel(n - 1)", "test", "mul"),
        L(`resultat = factoriel(${n})        # → ${f}`, "start"),
        L(`print(resultat)                   # = ${f}`, "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static int factoriel(int n) {", "start"),
        L("        if (n <= 1) return 1;              // cas de base = arrêt", "test", "base"),
        L("        return n * factoriel(n - 1);       // sans lui : infini", "test", "mul"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        int resultat = factoriel(${n});     // → ${f}`, "start"),
        L(`        System.out.println(resultat);       // = ${f}`, "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("function factoriel(n: number): number {", "start"),
        L("  if (n <= 1) return 1;                  // cas de base = arrêt", "test", "base"),
        L("  return n * factoriel(n - 1);           // sans lui : infini", "test", "mul"),
        L("}"),
        L(`const resultat: number = factoriel(${n}); // → ${f}`, "start"),
        L(`console.log(resultat);                   // = ${f}`, "end"),
      ],
      JavaScript: [
        L("function factoriel(n) {", "start"),
        L("  if (n <= 1) return 1;                  // cas de base = arrêt", "test", "base"),
        L("  return n * factoriel(n - 1);           // sans lui : infini", "test", "mul"),
        L("}"),
        L(`const resultat = factoriel(${n});         // → ${f}`, "start"),
        L(`console.log(resultat);                   // = ${f}`, "end"),
      ],
    };
  },
  counters: ["comparisons", "assignments", "reads"],
  inputHint: "la valeur de n",
};
