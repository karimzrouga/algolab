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

/** jeton symbolique (nom, signature…) sans valeur numérique */
const sym = (text: string, state?: ExprToken["state"]): ExprToken => ({
  text,
  role: "operand",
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

/* ------------------------------------------------------------------ */
/* 17. Définir une procédure                                           */
/* ------------------------------------------------------------------ */

interface DefinitionProcInput {
  n: number;
}

export const definitionProcedure: Scenario<DefinitionProcInput> = {
  id: "definition-procedure",
  lesson: 17,
  title: "Définir une procédure",
  category: "procedures",
  objective:
    "Une procédure est un bloc d'instructions nommé qu'on déclare une fois et qu'on réutilise par la suite. Elle effectue une action — ici afficher le double de n — mais ne renvoie aucune valeur.",
  fields: [
    fieldN("Entier à doubler (n)", "5", "Le corps de la procédure affiche 2 × n."),
  ],
  defaults: { n: "5" },
  validate(raw) {
    return parseN(raw, { min: 1, max: 99, label: "la valeur de n" });
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { n } = input;
    const double = 2 * n;

    r.push(
      "start",
      `Objectif : définir la procédure afficherDouble(n) qui affiche le double de n, puis l'appeler une fois avec n = ${n}.`,
      { vars: [card("n", null)], change: null, expr: null },
    );

    r.push(
      "declare",
      "Déclaration : procedure afficherDouble(n) — un nom, des parenthèses et un corps. Rien ne s'exécute encore.",
      {
        vars: [card("n", null)],
        change: null,
        expr: {
          tokens: [sym("afficherDouble"), opTok("("), sym("n"), opTok(")")],
          sub: "procedure afficherDouble(n)",
          note: "Signature de la procédure.",
        },
      },
    );

    r.push(
      "param",
      "Paramètre : n est la variable locale qui recevra la valeur fournie à chaque appel.",
      {
        vars: [card("n", null)],
        change: null,
        expr: {
          tokens: [sym("n")],
          sub: "paramètre : n",
          note: "Valeur fournie par l'appel.",
        },
      },
    );

    r.push(
      "body",
      "Corps : l'instruction ecrire(2 × n) est l'action réalisée par la procédure.",
      {
        vars: [card("n", null)],
        change: null,
        expr: {
          tokens: [sym("2"), opTok("×"), sym("n")],
          sub: "ecrire(2 × n)",
          note: "Effet de bord : un affichage, pas un retour.",
        },
      },
    );

    r.push(
      "call",
      `Appel : afficherDouble(n) avec n ← ${n}. On entre dans la procédure.`,
      {
        vars: [card("n", n)],
        change: { name: "n", from: "∅", to: fmt(n) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "exec",
      `Exécution du corps : on affiche 2 × ${n} = ${double}.`,
      {
        vars: [card("n", n)],
        change: null,
        expr: {
          tokens: [val("2", 2, "done"), opTok("×"), val("n", n, "done")],
          sub: `2 × ${n} = ${double}`,
          note: "Affichage produit par la procédure.",
        },
      },
    );
    r.print(String(double));
    r.bump("reads");

    r.push(
      "end",
      "Fin : la procédure s'est exécutée une fois et n'a rien renvoyé — une procédure agit, elle ne retourne pas de valeur.",
      { vars: [card("n", n)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { n } = input;
    const double = 2 * n;
    return {
      Pseudocode: [
        L("Début", "start"),
        L("procédure afficherDouble(n)      # déclaration", "declare", "param"),
        L("  ecrire(2 × n)                # corps", "body", "exec"),
        L("fin procédure", "end"),
        L(`afficherDouble(${n})             # appel → ${double}`, "call", "exec"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("void afficherDouble(int n) {     // déclaration", "declare", "param"),
        L(`    printf("%d\\n", 2 * n);        // corps → ${double}`, "body", "exec"),
        L("}"),
        L("int main(void) {"),
        L(`    afficherDouble(${n});         // appel`, "call", "exec"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L("def afficherDouble(n):           # déclaration", "declare", "param"),
        L(`    print(2 * n)                 # corps → ${double}`, "body", "exec"),
        L(`afficherDouble(${n})             # appel`, "call", "exec"),
      ],
      Java: [
        L("public class Main {"),
        L("    static void afficherDouble(int n) {   // déclaration", "declare", "param"),
        L(`        System.out.println(2 * n);        // corps → ${double}`, "body", "exec"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        afficherDouble(${n});             // appel`, "call", "exec"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("function afficherDouble(n: number): void {   // déclaration", "declare", "param"),
        L(`  console.log(2 * n);                       // corps → ${double}`, "body", "exec"),
        L("}"),
        L(`afficherDouble(${n});                       // appel`, "call", "exec"),
      ],
      JavaScript: [
        L("function afficherDouble(n) {               // déclaration", "declare", "param"),
        L(`  console.log(2 * n);                       // corps → ${double}`, "body", "exec"),
        L("}"),
        L(`afficherDouble(${n});                       // appel`, "call", "exec"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "la valeur de n",
};

/* ------------------------------------------------------------------ */
/* 18. Paramétrer une procédure                                        */
/* ------------------------------------------------------------------ */

interface ParametresInput {
  a: number;
  b: number;
}

export const procedureParametres: Scenario<ParametresInput> = {
  id: "procedure-parametres",
  lesson: 18,
  title: "Paramétrer une procédure",
  category: "procedures",
  objective:
    "Les paramètres généralisent une procédure : afficherSomme(a, b) reçoit deux valeurs à chaque appel, les utilise dans son corps, puis les oublie — elles sont locales à l'exécution.",
  fields: [
    { key: "a", label: "Premier paramètre (a)", kind: "text", placeholder: "7" },
    { key: "b", label: "Second paramètre (b)", kind: "text", placeholder: "3" },
  ],
  defaults: { a: "7", b: "3" },
  validate(raw) {
    const a = parseNumber(raw.a ?? "", {
      label: "la valeur de a",
      integers: true,
      min: -99,
      max: 99,
    });
    if (!a.ok) return a;
    const b = parseNumber(raw.b ?? "", {
      label: "la valeur de b",
      integers: true,
      min: -99,
      max: 99,
    });
    if (!b.ok) return b;
    return { ok: true, value: { a: a.value, b: b.value } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { a, b } = input;
    const somme = a + b;

    r.push(
      "start",
      `Objectif : transmettre a et b à la procédure afficherSomme(a, b) pour afficher leur somme (${a} + ${b} = ${somme}).`,
      { vars: [card("a", null), card("b", null)], change: null, expr: null },
    );

    r.push(
      "declare",
      "Déclaration : procedure afficherSomme(a, b) — la liste entre parenthèses est la liste des paramètres.",
      {
        vars: [card("a", null), card("b", null)],
        change: null,
        expr: {
          tokens: [
            sym("afficherSomme"),
            opTok("("),
            sym("a"),
            opTok(","),
            sym("b"),
            opTok(")"),
          ],
          sub: "procedure afficherSomme(a, b)",
          note: "Deux paramètres.",
        },
      },
    );

    r.push(
      "params",
      "Paramètres : a et b sont des variables locales — créées à l'appel, détruites au retour. Elles n'existent qu'à l'intérieur de la procédure.",
      {
        vars: [card("a", null), card("b", null)],
        change: null,
        expr: {
          tokens: [sym("a"), opTok(","), sym("b")],
          sub: "paramètres locaux : a, b",
          note: "Valeurs fournies par l'appel.",
        },
      },
    );

    r.push(
      "bind-a",
      `Premier paramètre : la valeur a ← ${a} est transmise par l'appel.`,
      {
        vars: [card("a", a), card("b", null)],
        change: { name: "a", from: "∅", to: fmt(a) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "bind-b",
      `Second paramètre : la valeur b ← ${b} est transmise par le même appel.`,
      {
        vars: [card("a", a), card("b", b)],
        change: { name: "b", from: "∅", to: fmt(b) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "body",
      `Corps : ecrire(a + b) → ${a} + ${b} = ${somme}.`,
      {
        vars: [card("a", a), card("b", b)],
        change: null,
        expr: {
          tokens: [val("a", a, "done"), opTok("+"), val("b", b, "done")],
          sub: `${a} + ${b} = ${somme}`,
          note: "Les paramètres sont utilisés dans le corps.",
        },
      },
    );
    r.print(String(somme));
    r.bump("reads");

    r.push(
      "end",
      `Fin : les paramètres locaux sont oubliés et rien n'est renvoyé — l'appelant n'a reçu que l'affichage ${somme}.`,
      { vars: [card("a", a), card("b", b)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { a, b } = input;
    const somme = a + b;
    return {
      Pseudocode: [
        L("Début", "start"),
        L("procédure afficherSomme(a, b)   # déclaration", "declare", "params"),
        L("  ecrire(a + b)               # corps", "body"),
        L("fin procédure", "end"),
        L(`afficherSomme(${a}, ${b})        # appel → ${somme}`, "bind-a", "bind-b", "body"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("void afficherSomme(int a, int b) {   // déclaration", "declare", "params"),
        L(`    printf("%d\\n", a + b);            // corps → ${somme}`, "body"),
        L("}"),
        L("int main(void) {"),
        L(`    int a = ${a};                     // transmission`, "bind-a"),
        L(`    int b = ${b};`, "bind-b"),
        L("    afficherSomme(a, b);             // appel", "bind-a", "bind-b", "body"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L("def afficherSomme(a, b):         # déclaration", "declare", "params"),
        L(`    print(a + b)                 # corps → ${somme}`, "body"),
        L(`a = ${a}                         # transmission`, "bind-a"),
        L(`b = ${b}`, "bind-b"),
        L("afficherSomme(a, b)             # appel", "bind-a", "bind-b", "body"),
      ],
      Java: [
        L("public class Main {"),
        L("    static void afficherSomme(int a, int b) {   // déclaration", "declare", "params"),
        L(`        System.out.println(a + b);              // corps → ${somme}`, "body"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        int a = ${a};                           // transmission`, "bind-a"),
        L(`        int b = ${b};`, "bind-b"),
        L("        afficherSomme(a, b);                   // appel", "bind-a", "bind-b", "body"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("function afficherSomme(a: number, b: number): void {   // déclaration", "declare", "params"),
        L(`  console.log(a + b);                               // corps → ${somme}`, "body"),
        L("}"),
        L(`const a: number = ${a};                             // transmission`, "bind-a"),
        L(`const b: number = ${b};`, "bind-b"),
        L("afficherSomme(a, b);                               // appel", "bind-a", "bind-b", "body"),
      ],
      JavaScript: [
        L("function afficherSomme(a, b) {                   // déclaration", "declare", "params"),
        L(`  console.log(a + b);                               // corps → ${somme}`, "body"),
        L("}"),
        L(`const a = ${a};                                     // transmission`, "bind-a"),
        L(`const b = ${b};`, "bind-b"),
        L("afficherSomme(a, b);                               // appel", "bind-a", "bind-b", "body"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "les valeurs de a et b",
};

/* ------------------------------------------------------------------ */
/* 19. Appeler une procédure plusieurs fois                            */
/* ------------------------------------------------------------------ */

interface AppelProcInput {
  n: number;
}

export const appelProcedure: Scenario<AppelProcInput> = {
  id: "appel-procedure",
  lesson: 19,
  title: "Appeler une procédure plusieurs fois",
  category: "procedures",
  objective:
    "Une procédure déclarée une fois s'appelle autant de fois que nécessaire : chaque appel réutilise le même corps avec de nouvelles valeurs, puis le programme reprend à l'endroit de l'appel.",
  fields: [
    fieldN("Entier de départ (n)", "4", "Premier appel avec n, second avec n + 1."),
  ],
  defaults: { n: "4" },
  validate(raw) {
    return parseN(raw, { min: 1, max: 98, label: "la valeur de n" });
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { n } = input;
    const n2 = n + 1;

    r.push(
      "start",
      `Objectif : appeler deux fois afficherDouble(n) — d'abord avec n = ${n}, puis avec n + 1 = ${n2} — pour observer la réutilisabilité.`,
      { vars: [card("n", null)], change: null, expr: null },
    );

    r.push(
      "declare",
      "Rappel de la définition : la procédure est écrite une seule fois, son corps sera rejoué à chaque appel.",
      {
        vars: [card("n", null)],
        change: null,
        expr: {
          tokens: [sym("afficherDouble"), opTok("("), sym("n"), opTok(")")],
          sub: "procedure afficherDouble(n)",
          note: "Déclarée une fois, appelée deux fois.",
        },
      },
    );

    r.push(
      "call1",
      `Premier appel : afficherDouble(${n}) → on transmet n ← ${n} et on entre dans le corps.`,
      {
        vars: [card("n", n)],
        change: { name: "n", from: "∅", to: fmt(n) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "exec1",
      `Corps exécuté (1er appel) : on affiche 2 × ${n} = ${2 * n}.`,
      {
        vars: [card("n", n)],
        change: null,
        expr: {
          tokens: [val("2", 2, "done"), opTok("×"), val("n", n, "done")],
          sub: `2 × ${n} = ${2 * n}`,
          note: "Retour au programme après l'affichage.",
        },
      },
    );
    r.print(String(2 * n));
    r.bump("reads");

    r.push(
      "call2",
      `Second appel : afficherDouble(${n2}) → n ← ${n2}. Même corps, nouvelle valeur.`,
      {
        vars: [card("n", n2)],
        change: { name: "n", from: fmt(n), to: fmt(n2) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "exec2",
      `Corps exécuté (2e appel) : on affiche 2 × ${n2} = ${2 * n2}.`,
      {
        vars: [card("n", n2)],
        change: null,
        expr: {
          tokens: [val("2", 2, "done"), opTok("×"), val("n", n2, "done")],
          sub: `2 × ${n2} = ${2 * n2}`,
          note: "Retour au programme après l'affichage.",
        },
      },
    );
    r.print(String(2 * n2));
    r.bump("reads");

    r.push(
      "end",
      `Fin : deux appels, deux affichages (${2 * n} puis ${2 * n2}), aucune valeur renvoyée — la procédure produit des effets, pas des résultats.`,
      { vars: [card("n", n2)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { n } = input;
    const n2 = n + 1;
    return {
      Pseudocode: [
        L("Début", "start"),
        L("procédure afficherDouble(n)      # déclaration", "declare"),
        L("  ecrire(2 × n)                # corps", "exec1", "exec2"),
        L("fin procédure", "end"),
        L(`afficherDouble(${n})             # 1er appel → ${2 * n}`, "call1", "exec1"),
        L(`afficherDouble(${n2})            # 2e appel → ${2 * n2}`, "call2", "exec2"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("void afficherDouble(int n) {     // déclaration", "declare"),
        L(`    printf("%d\\n", 2 * n);        // corps → ${2 * n} ou ${2 * n2}`, "exec1", "exec2"),
        L("}"),
        L("int main(void) {"),
        L(`    afficherDouble(${n});         // 1er appel`, "call1", "exec1"),
        L(`    afficherDouble(${n2});        // 2e appel`, "call2", "exec2"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L("def afficherDouble(n):           # déclaration", "declare"),
        L(`    print(2 * n)                 # corps → ${2 * n} ou ${2 * n2}`, "exec1", "exec2"),
        L(`afficherDouble(${n})             # 1er appel`, "call1", "exec1"),
        L(`afficherDouble(${n2})            # 2e appel`, "call2", "exec2"),
      ],
      Java: [
        L("public class Main {"),
        L("    static void afficherDouble(int n) {   // déclaration", "declare"),
        L(`        System.out.println(2 * n);        // corps → ${2 * n} ou ${2 * n2}`, "exec1", "exec2"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        afficherDouble(${n});             // 1er appel`, "call1", "exec1"),
        L(`        afficherDouble(${n2});            // 2e appel`, "call2", "exec2"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("function afficherDouble(n: number): void {   // déclaration", "declare"),
        L(`  console.log(2 * n);                       // corps → ${2 * n} ou ${2 * n2}`, "exec1", "exec2"),
        L("}"),
        L(`afficherDouble(${n});                       // 1er appel`, "call1", "exec1"),
        L(`afficherDouble(${n2});                      // 2e appel`, "call2", "exec2"),
      ],
      JavaScript: [
        L("function afficherDouble(n) {               // déclaration", "declare"),
        L(`  console.log(2 * n);                       // corps → ${2 * n} ou ${2 * n2}`, "exec1", "exec2"),
        L("}"),
        L(`afficherDouble(${n});                       // 1er appel`, "call1", "exec1"),
        L(`afficherDouble(${n2});                      // 2e appel`, "call2", "exec2"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "la valeur de n",
};
