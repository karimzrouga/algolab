import { parseNumber } from "@/lib/simulation/inputs";
import { recorder } from "@/lib/simulation/record";
import type {
  ExprToken,
  VarCard,
  VariablesFrame,
} from "@/lib/simulation/types";
import { L, type Scenario } from "./types";

/** adresses mémoire simulées (valeurs pédagogiques) */
const ADDR_X = 1000;
const ADDR_A = 1000;
const ADDR_B = 2000;

const fmt = (n: number): string => String(n);

const card = (name: string, value: number | null): VarCard => ({
  name,
  type: "entier",
  value,
  initialized: value !== null,
});

const cardP = (name: string, addr: number | null): VarCard => ({
  name,
  type: "pointeur",
  value: addr,
  initialized: addr !== null,
});

const opTok = (text: string): ExprToken => ({ text, role: "operator" });

const val = (text: string, value: number, state?: ExprToken["state"]): ExprToken => ({
  text,
  role: "operand",
  value: fmt(value),
  state,
});

/** jeton symbolique (nom, opérateur unaire…) sans valeur numérique */
const sym = (text: string, state?: ExprToken["state"]): ExprToken => ({
  text,
  role: "operand",
  state,
});

const parseField = (
  raw: Record<string, string>,
  key: string,
  label: string,
) => parseNumber(raw[key] ?? "", { label, integers: true, min: -99, max: 99 });

/* ------------------------------------------------------------------ */
/* 20. Comprendre un pointeur                                          */
/* ------------------------------------------------------------------ */

interface PointeurInput {
  x: number;
}

export const comprendreUnPointeur: Scenario<PointeurInput> = {
  id: "comprendre-un-pointeur",
  lesson: 20,
  title: "Comprendre un pointeur",
  category: "pointeurs",
  objective:
    "Un pointeur est une variable qui contient l'ADRESSE d'une autre variable. Ici p ← &x range l'adresse 1000 de x, et *p permet de lire la valeur stockée à cette adresse.",
  fields: [
    {
      key: "x",
      label: "Valeur de x",
      kind: "text",
      placeholder: "5",
      help: "Entier entre -99 et 99.",
    },
  ],
  defaults: { x: "5" },
  validate(raw) {
    const x = parseField(raw, "x", "la valeur de x");
    if (!x.ok) return x;
    return { ok: true, value: { x: x.value } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { x } = input;

    r.push(
      "start",
      `Objectif : montrer qu'un pointeur stocke une adresse — p pointera vers x (valeur ${x}, adresse ${ADDR_X}).`,
      { vars: [card("x", null), cardP("p", null)], change: null, expr: null },
    );

    r.push(
      "init-x",
      `Initialisation : x ← ${x}. La variable occupe l'adresse ${ADDR_X} en mémoire.`,
      {
        vars: [card("x", x), cardP("p", null)],
        change: { name: "x", from: "∅", to: fmt(x) },
        expr: {
          tokens: [sym("x"), opTok("="), val("valeur", x, "done")],
          sub: `x = ${x} à l'adresse ${ADDR_X}`,
          note: "Une variable = une adresse + une valeur.",
        },
      },
    );
    r.bump("assignments");

    r.push(
      "init-p",
      `Pointeur : p ← &x — p CONTIENT l'adresse ${ADDR_X} (pas la valeur ${x}).`,
      {
        vars: [card("x", x), cardP("p", ADDR_X)],
        change: { name: "p", from: "∅", to: fmt(ADDR_X) },
        expr: {
          tokens: [sym("p"), opTok("←"), opTok("&"), val("x", ADDR_X, "active")],
          sub: `p = ${ADDR_X} (adresse de x)`,
          note: "Un pointeur mémorise une adresse.",
        },
      },
    );
    r.bump("assignments");

    r.push(
      "deref",
      `Lecture déréférencée : *p suit l'adresse ${ADDR_X} et trouve la valeur ${x}.`,
      {
        vars: [card("x", x), cardP("p", ADDR_X)],
        change: null,
        expr: {
          tokens: [opTok("*"), sym("p"), opTok("="), val("x", x, "done")],
          sub: `*p = ${x}`,
          note: "Lecture à travers le pointeur.",
        },
      },
    );
    r.bump("reads");
    r.print(String(x));

    r.push(
      "end",
      `Fin : p contient ${ADDR_X}, *p vaut ${x} — le pointeur donne accès à x sans écrire son nom.`,
      { vars: [card("x", x), cardP("p", ADDR_X)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { x } = input;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`x ← ${x}`, "init-x"),
        L(`p ← adresse de x        # ${ADDR_X}`, "init-p"),
        L(`ecrire(*p)            # → ${x}`, "deref", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int x = ${x};`, "init-x"),
        L(`    int *p = &x;         // p = ${ADDR_X}`, "init-p"),
        L(`    printf("%d\\n", *p);  // → ${x}`, "deref", "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`x = [${x}]              # variable modifiable (case mémoire)`, "init-x"),
        L("p = x                  # p référence x — simulation du pointeur", "init-p"),
        L(`print(p[0])            # *p → ${x}`, "deref", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    public static void main(String[] args) {"),
        L(`        int[] x = {${x}};             // case mémoire`, "init-x"),
        L("        int[] p = x;                 // p référence x", "init-p"),
        L(`        System.out.println(p[0]);    // *p → ${x}`, "deref", "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L(`const x: number[] = [${x}];         // case mémoire`, "init-x"),
        L("const p: number[] = x;             // p référence x", "init-p"),
        L(`console.log(p[0]);                 // *p → ${x}`, "deref", "end"),
      ],
      JavaScript: [
        L(`const x = [${x}];                   // case mémoire`, "init-x"),
        L("const p = x;                       // p référence x", "init-p"),
        L(`console.log(p[0]);                 // *p → ${x}`, "deref", "end"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "la valeur de x",
};

/* ------------------------------------------------------------------ */
/* 21. Modifier une valeur via un pointeur                             */
/* ------------------------------------------------------------------ */

interface ModifierInput {
  x: number;
  v: number;
}

export const modifierViaPointeur: Scenario<ModifierInput> = {
  id: "modifier-via-un-pointeur",
  lesson: 21,
  title: "Modifier une valeur via un pointeur",
  category: "pointeurs",
  objective:
    "Écrire dans *p revient à écrire à l'adresse du pointeur : si p pointe vers x, l'affectation *p ← v modifie x sans jamais écrire son nom.",
  fields: [
    {
      key: "x",
      label: "Valeur initiale de x",
      kind: "text",
      placeholder: "5",
      help: "Entier entre -99 et 99.",
    },
    {
      key: "v",
      label: "Nouvelle valeur (*p ←)",
      kind: "text",
      placeholder: "9",
      help: "Entier entre -99 et 99.",
    },
  ],
  defaults: { x: "5", v: "9" },
  validate(raw) {
    const x = parseField(raw, "x", "la valeur initiale de x");
    if (!x.ok) return x;
    const v = parseField(raw, "v", "la nouvelle valeur");
    if (!v.ok) return v;
    return { ok: true, value: { x: x.value, v: v.value } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { x, v } = input;

    r.push(
      "start",
      `Objectif : modifier x (valeur ${x}) en écrivant à travers son pointeur, avec la nouvelle valeur ${v}.`,
      { vars: [card("x", null), cardP("p", null)], change: null, expr: null },
    );

    r.push(
      "init-x",
      `Initialisation : x ← ${x} (adresse ${ADDR_X}).`,
      {
        vars: [card("x", x), cardP("p", null)],
        change: { name: "x", from: "∅", to: fmt(x) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "init-p",
      `Pointeur : p ← &x — p contient l'adresse ${ADDR_X}.`,
      {
        vars: [card("x", x), cardP("p", ADDR_X)],
        change: { name: "p", from: "∅", to: fmt(ADDR_X) },
        expr: {
          tokens: [sym("p"), opTok("←"), opTok("&"), val("x", ADDR_X, "active")],
          sub: `p = ${ADDR_X} (adresse de x)`,
          note: "Le pointeur est prêt.",
        },
      },
    );
    r.bump("assignments");

    r.push(
      "deref",
      `Lecture avant écriture : *p vaut ${x} — c'est bien la valeur de x.`,
      {
        vars: [card("x", x), cardP("p", ADDR_X)],
        change: null,
        expr: {
          tokens: [opTok("*"), sym("p"), opTok("="), val("x", x, "done")],
          sub: `*p = ${x}`,
          note: "Avant modification.",
        },
      },
    );
    r.bump("reads");

    r.push(
      "write",
      `Écriture déréférencée : *p ← ${v} — on écrit à l'adresse ${ADDR_X}, sans mentionner x.`,
      {
        vars: [card("x", v), cardP("p", ADDR_X)],
        change: { name: "x", from: fmt(x), to: fmt(v) },
        expr: {
          tokens: [opTok("*"), sym("p"), opTok("←"), val("valeur", v, "active")],
          sub: `*p ← ${v}`,
          note: `Écriture à l'adresse ${ADDR_X}.`,
        },
      },
    );
    r.bump("assignments");

    r.push(
      "verify",
      `Vérification : x vaut maintenant ${v} — l'écriture via p a modifié x (même adresse ${ADDR_X}).`,
      {
        vars: [card("x", v), cardP("p", ADDR_X)],
        change: null,
        expr: {
          tokens: [opTok("*"), sym("p"), opTok("="), val("x", v, "done")],
          sub: `*p = ${v} = x`,
          note: "Le pointeur agit sur la variable d'origine.",
        },
      },
    );
    r.bump("reads");
    r.print(String(v));

    r.push(
      "end",
      `Fin : x est passé de ${x} à ${v} grâce à *p — écrire à l'adresse ${ADDR_X}, c'est écrire x.`,
      { vars: [card("x", v), cardP("p", ADDR_X)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { x, v } = input;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`x ← ${x}`, "init-x"),
        L(`p ← adresse de x        # ${ADDR_X}`, "init-p"),
        L(`ecrire(*p)            # lit ${x}`, "deref"),
        L(`*p ← ${v}               # modifie x`, "write"),
        L(`ecrire(x)             # → ${v}`, "verify", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int x = ${x};`, "init-x"),
        L(`    int *p = &x;         // p = ${ADDR_X}`, "init-p"),
        L(`    printf("%d\\n", *p);  // lit ${x}`, "deref"),
        L(`    *p = ${v};           // modifie x`, "write"),
        L(`    printf("%d\\n", x);   // → ${v}`, "verify", "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`x = [${x}]              # case mémoire`, "init-x"),
        L("p = x                  # p référence x", "init-p"),
        L("print(p[0])            # lit x", "deref"),
        L(`p[0] = ${v}            # *p ← ${v} → modifie x`, "write"),
        L(`print(x[0])            # → ${v}`, "verify", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    public static void main(String[] args) {"),
        L(`        int[] x = {${x}};             // case mémoire`, "init-x"),
        L("        int[] p = x;                 // p référence x", "init-p"),
        L("        System.out.println(p[0]);    // lit x", "deref"),
        L(`        p[0] = ${v};                 // *p ← ${v}`, "write"),
        L(`        System.out.println(x[0]);    // → ${v}`, "verify", "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L(`const x: number[] = [${x}];         // case mémoire`, "init-x"),
        L("const p: number[] = x;             // p référence x", "init-p"),
        L("console.log(p[0]);                 // lit x", "deref"),
        L(`p[0] = ${v};                       // *p ← ${v}`, "write"),
        L(`console.log(x[0]);                 // → ${v}`, "verify", "end"),
      ],
      JavaScript: [
        L(`const x = [${x}];                   // case mémoire`, "init-x"),
        L("const p = x;                       // p référence x", "init-p"),
        L("console.log(p[0]);                 // lit x", "deref"),
        L(`p[0] = ${v};                       // *p ← ${v}`, "write"),
        L(`console.log(x[0]);                 // → ${v}`, "verify", "end"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "les valeurs de x et v",
};

/* ------------------------------------------------------------------ */
/* 22. Échanger deux valeurs par pointeurs                             */
/* ------------------------------------------------------------------ */

interface EchangeInput {
  a: number;
  b: number;
}

export const echangeParPointeur: Scenario<EchangeInput> = {
  id: "echange-par-pointeur",
  lesson: 22,
  title: "Échanger deux valeurs par pointeurs",
  category: "pointeurs",
  objective:
    "Passage par référence : la procédure échanger(pa, pb) reçoit les ADRESSES de a et b, lit et écrit à travers ces pointeurs — les variables du programme appelant sont modifiées.",
  fields: [
    {
      key: "a",
      label: "Valeur de a",
      kind: "text",
      placeholder: "7",
      help: "Entier entre -99 et 99.",
    },
    {
      key: "b",
      label: "Valeur de b",
      kind: "text",
      placeholder: "3",
      help: "Entier entre -99 et 99.",
    },
  ],
  defaults: { a: "7", b: "3" },
  validate(raw) {
    const a = parseField(raw, "a", "la valeur de a");
    if (!a.ok) return a;
    const b = parseField(raw, "b", "la valeur de b");
    if (!b.ok) return b;
    return { ok: true, value: { a: a.value, b: b.value } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { a, b } = input;

    r.push(
      "start",
      `Objectif : échanger a = ${a} et b = ${b} via la procédure échanger(pa, pb) qui travaille sur les adresses.`,
      {
        vars: [
          card("a", null),
          card("b", null),
          cardP("pa", null),
          cardP("pb", null),
        ],
        change: null,
        expr: null,
      },
    );

    r.push(
      "init-a",
      `Initialisation : a ← ${a} (adresse ${ADDR_A}).`,
      {
        vars: [
          card("a", a),
          card("b", null),
          cardP("pa", null),
          cardP("pb", null),
        ],
        change: { name: "a", from: "∅", to: fmt(a) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "init-b",
      `Initialisation : b ← ${b} (adresse ${ADDR_B}).`,
      {
        vars: [
          card("a", a),
          card("b", b),
          cardP("pa", null),
          cardP("pb", null),
        ],
        change: { name: "b", from: "∅", to: fmt(b) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "init-pa",
      `Pointeur pa ← &a : pa contient l'adresse ${ADDR_A}.`,
      {
        vars: [
          card("a", a),
          card("b", b),
          cardP("pa", ADDR_A),
          cardP("pb", null),
        ],
        change: { name: "pa", from: "∅", to: fmt(ADDR_A) },
        expr: {
          tokens: [sym("pa"), opTok("←"), opTok("&"), val("a", ADDR_A, "active")],
          sub: `pa = ${ADDR_A}`,
          note: "Adresse de a transmise à la procédure.",
        },
      },
    );
    r.bump("assignments");

    r.push(
      "init-pb",
      `Pointeur pb ← &b : pb contient l'adresse ${ADDR_B}.`,
      {
        vars: [
          card("a", a),
          card("b", b),
          cardP("pa", ADDR_A),
          cardP("pb", ADDR_B),
        ],
        change: { name: "pb", from: "∅", to: fmt(ADDR_B) },
        expr: {
          tokens: [sym("pb"), opTok("←"), opTok("&"), val("b", ADDR_B, "active")],
          sub: `pb = ${ADDR_B}`,
          note: "Adresse de b transmise à la procédure.",
        },
      },
    );
    r.bump("assignments");

    r.push(
      "tmp",
      `Dans échanger : tmp ← *pa = ${a} (on mémorise la valeur de a).`,
      {
        vars: [
          card("a", a),
          card("b", b),
          cardP("pa", ADDR_A),
          cardP("pb", ADDR_B),
          card("tmp", a),
        ],
        change: { name: "tmp", from: "∅", to: fmt(a) },
        expr: {
          tokens: [sym("tmp"), opTok("←"), opTok("*"), sym("pa")],
          sub: `tmp = ${a}`,
          note: "Sauvegarde de *pa.",
        },
      },
    );
    r.bump("assignments");
    r.bump("reads");

    r.push(
      "write-a",
      `*pa ← *pb : la valeur ${b} de b est écrite dans a (adresse ${ADDR_A}).`,
      {
        vars: [
          card("a", b),
          card("b", b),
          cardP("pa", ADDR_A),
          cardP("pb", ADDR_B),
          card("tmp", a),
        ],
        change: { name: "a", from: fmt(a), to: fmt(b) },
        expr: {
          tokens: [opTok("*"), sym("pa"), opTok("←"), opTok("*"), sym("pb")],
          sub: `a ← ${b}`,
          note: "Écriture dans l'adresse de a.",
        },
      },
    );
    r.bump("assignments");
    r.bump("reads");

    r.push(
      "write-b",
      `*pb ← tmp : la valeur ${a} sauvegardée est écrite dans b (adresse ${ADDR_B}).`,
      {
        vars: [
          card("a", b),
          card("b", a),
          cardP("pa", ADDR_A),
          cardP("pb", ADDR_B),
          card("tmp", a),
        ],
        change: { name: "b", from: fmt(b), to: fmt(a) },
        expr: {
          tokens: [opTok("*"), sym("pb"), opTok("←"), sym("tmp")],
          sub: `b ← ${a}`,
          note: "Écriture dans l'adresse de b.",
        },
      },
    );
    r.bump("assignments");
    r.bump("reads");

    r.push(
      "end",
      `Fin : a et b ont échangé leurs valeurs (${b} et ${a}) — la procédure a agi sur les variables du programme appelant grâce aux adresses.`,
      {
        vars: [
          card("a", b),
          card("b", a),
          cardP("pa", ADDR_A),
          cardP("pb", ADDR_B),
          card("tmp", a),
        ],
        change: null,
        expr: null,
      },
    );
    r.print(`a = ${b}, b = ${a}`);

    return r.frames;
  },
  code(input) {
    const { a, b } = input;
    return {
      Pseudocode: [
        L("procédure échanger(pa, pb)     # reçoit des adresses", "start"),
        L("  tmp ← *pa                    # sauvegarde", "tmp"),
        L("  *pa ← *pb                    # a ← valeur de b", "write-a"),
        L("  *pb ← tmp                    # b ← valeur de a", "write-b"),
        L("fin procédure", "start"),
        L(`a ← ${a}`, "init-a"),
        L(`b ← ${b}`, "init-b"),
        L("échanger(adresse de a, adresse de b)", "init-pa", "init-pb"),
        L(`ecrire(a, b)                 # → ${b}, ${a}`, "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("void echanger(int *pa, int *pb) {   // reçoit des adresses", "start"),
        L("    int tmp = *pa;                   // sauvegarde", "tmp"),
        L("    *pa = *pb;                       // a ← valeur de b", "write-a"),
        L("    *pb = tmp;                       // b ← valeur de a", "write-b"),
        L("}"),
        L("int main(void) {"),
        L(`    int a = ${a};`, "init-a"),
        L(`    int b = ${b};`, "init-b"),
        L("    echanger(&a, &b);", "init-pa", "init-pb"),
        L(`    printf("%d %d\\n", a, b);   // → ${b}, ${a}`, "end"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L("def echanger(pa, pb):         # pa, pb = adresses simulées", "start"),
        L("    tmp = pa[0]               # sauvegarde", "tmp"),
        L("    pa[0] = pb[0]             # a ← valeur de b", "write-a"),
        L("    pb[0] = tmp               # b ← valeur de a", "write-b"),
        L(`a = [${a}]                     # case mémoire`, "init-a"),
        L(`b = [${b}]`, "init-b"),
        L("echanger(a, b)               # transmission des adresses", "init-pa", "init-pb"),
        L(`print(a[0], b[0])            # → ${b}, ${a}`, "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static void echanger(int[] pa, int[] pb) {   // adresses simulées", "start"),
        L("        int tmp = pa[0];                        // sauvegarde", "tmp"),
        L("        pa[0] = pb[0];                          // a ← valeur de b", "write-a"),
        L("        pb[0] = tmp;                            // b ← valeur de a", "write-b"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        int[] a = {${a}};`, "init-a"),
        L(`        int[] b = {${b}};`, "init-b"),
        L("        echanger(a, b);", "init-pa", "init-pb"),
        L(`        System.out.println(a[0] + " " + b[0]);   // → ${b}, ${a}`, "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("function echanger(pa: number[], pb: number[]): void {   // adresses simulées", "start"),
        L("  const tmp: number = pa[0];                           // sauvegarde", "tmp"),
        L("  pa[0] = pb[0];                                       // a ← valeur de b", "write-a"),
        L("  pb[0] = tmp;                                         // b ← valeur de a", "write-b"),
        L("}"),
        L(`const a: number[] = [${a}];`, "init-a"),
        L(`const b: number[] = [${b}];`, "init-b"),
        L("echanger(a, b);", "init-pa", "init-pb"),
        L(`console.log(a[0], b[0]);            // → ${b}, ${a}`, "end"),
      ],
      JavaScript: [
        L("function echanger(pa, pb) {                   // adresses simulées", "start"),
        L("  const tmp = pa[0];                          // sauvegarde", "tmp"),
        L("  pa[0] = pb[0];                              // a ← valeur de b", "write-a"),
        L("  pb[0] = tmp;                                // b ← valeur de a", "write-b"),
        L("}"),
        L(`const a = [${a}];`, "init-a"),
        L(`const b = [${b}];`, "init-b"),
        L("echanger(a, b);                              // transmission des adresses", "init-pa", "init-pb"),
        L(`console.log(a[0], b[0]);                     // → ${b}, ${a}`, "end"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "les valeurs de a et b",
};
