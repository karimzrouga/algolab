import { parseNumber } from "@/lib/simulation/inputs";
import { recorder } from "@/lib/simulation/record";
import type {
  ExprToken,
  VarCard,
  VariablesFrame,
} from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type Scenario } from "./types";

type Op = ">" | "<" | ">=" | "<=" | "==" | "!=";

const OPS: Op[] = [">", "<", ">=", "<=", "==", "!="];

const opFr: Record<Op, string> = {
  ">": "supérieur à",
  "<": "inférieur à",
  ">=": "supérieur ou égal à",
  "<=": "inférieur ou égal à",
  "==": "égal à",
  "!=": "différent de",
};

/** opérateur dans le pseudocode (l'égalité s'écrit =) */
const opPseudo: Record<Op, string> = {
  ">": ">",
  "<": "<",
  ">=": ">=",
  "<=": "<=",
  "==": "=",
  "!=": "≠",
};

const evaluate = (a: number, b: number, o: Op): boolean => {
  switch (o) {
    case ">":
      return a > b;
    case "<":
      return a < b;
    case ">=":
      return a >= b;
    case "<=":
      return a <= b;
    case "==":
      return a === b;
    case "!=":
      return a !== b;
  }
};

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

const parseAB = (raw: Record<string, string>) => {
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
  return { ok: true as const, value: { a: a.value, b: b.value } };
};

const fieldA = {
  key: "a",
  label: "Valeur de a",
  kind: "text" as const,
  placeholder: "7",
};

const fieldB = {
  key: "b",
  label: "Valeur de b",
  kind: "text" as const,
  placeholder: "3",
};

/* ------------------------------------------------------------------ */
/* 7. Tester une condition avec si                                     */
/* ------------------------------------------------------------------ */

interface IfInput {
  a: number;
  b: number;
  o: Op;
}

export const structureIf: Scenario<IfInput> = {
  id: "structure-if",
  lesson: 7,
  title: "Tester une condition avec si",
  category: "conditions",
  objective:
    "Une condition est un test qui vaut vrai ou faux. La structure si exécute son bloc d'instructions uniquement quand le test est vrai ; sinon, le bloc est ignoré et le programme continue.",
  fields: [
    fieldA,
    fieldB,
    {
      key: "op",
      label: "Opérateur de comparaison",
      kind: "select",
      options: [
        { value: ">", label: "a > b — supérieur à" },
        { value: "<", label: "a < b — inférieur à" },
        { value: ">=", label: "a >= b — supérieur ou égal à" },
        { value: "<=", label: "a <= b — inférieur ou égal à" },
        { value: "==", label: "a == b — égal à" },
        { value: "!=", label: "a != b — différent de" },
      ],
    },
  ],
  defaults: { a: "7", b: "3", op: ">" },
  validate(raw) {
    const base = parseAB(raw);
    if (!base.ok) return base;
    const o = (OPS as string[]).includes(raw.op ?? "")
      ? (raw.op as Op)
      : ">";
    return { ok: true, value: { ...base.value, o } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { a, b, o } = input;
    const vrai = evaluate(a, b, o);
    const resultat = vrai ? "vrai" : "faux";
    const exprIdle: ExprToken[] = [
      val("a", a),
      opTok(opPseudo[o]),
      val("b", b),
    ];
    const exprDone: ExprToken[] = [
      val("a", a, "done"),
      opTok(opPseudo[o]),
      val("b", b, "done"),
    ];

    r.push(
      "start",
      `Objectif : exécuter le bloc si seulement quand le test « a ${opPseudo[o]} b » est vrai (a = ${a}, b = ${b}).`,
      { vars: [card("a", null), card("b", null)], change: null, expr: null },
    );

    r.push(
      "init-a",
      `Initialisation de a : a ← ${a}.`,
      {
        vars: [card("a", a), card("b", null)],
        change: { name: "a", from: "∅", to: fmt(a) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "init-b",
      `Initialisation de b : b ← ${b}. Les deux valeurs du test sont prêtes.`,
      {
        vars: [card("a", a), card("b", b)],
        change: { name: "b", from: "∅", to: fmt(b) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "cond",
      `Évaluation de la condition : a ${opFr[o]} b ? On compare les deux valeurs.`,
      {
        vars: [card("a", a), card("b", b)],
        change: null,
        expr: { tokens: exprIdle, sub: null, note: `Condition : a ${opPseudo[o]} b` },
      },
    );

    r.push(
      "eval",
      `${a} ${opFr[o]} ${b} : la condition est ${resultat}.`,
      {
        vars: [card("a", a), card("b", b)],
        change: null,
        expr: {
          tokens: exprDone,
          sub: `${a} ${opPseudo[o]} ${b} = ${resultat}`,
          note: `Résultat du test : ${resultat}.`,
        },
      },
    );
    r.bump("comparisons");
    r.bump("reads");

    if (vrai) {
      r.push(
        "then",
        `Condition vraie → on exécute le bloc si : afficher le résultat du test.`,
        {
          vars: [card("a", a), card("b", b)],
          change: null,
          expr: {
            tokens: exprDone,
            sub: `${a} ${opPseudo[o]} ${b} = vrai`,
            note: "Bloc si exécuté.",
          },
        },
      );
      r.print(`${a} ${o} ${b} est vrai`);
      r.bump("reads");
    } else {
      r.push(
        "cond",
        `Condition fausse → le bloc si est ignoré, on passe directement à la suite.`,
        {
          vars: [card("a", a), card("b", b)],
          change: null,
          expr: {
            tokens: exprDone,
            sub: `${a} ${opPseudo[o]} ${b} = faux`,
            note: "Bloc si ignoré.",
          },
        },
      );
    }

    r.push(
      "end",
      `Fin : le bloc n'a été exécuté que si la condition était vraie (condition actuelle : ${resultat}).`,
      { vars: [card("a", a), card("b", b)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { a, b, o } = input;
    const vrai = evaluate(a, b, o);
    const cond = `a ${opPseudo[o]} b`;
    const condC = `a ${o} b`;
    const message = `${a} ${o} ${b} est ${vrai ? "vrai" : "faux"}`;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`a ← ${a}`, "init-a"),
        L(`b ← ${b}`, "init-b"),
        L(`si ${cond} alors # ${a} ${opFr[o]} ${b}`, "cond", "eval"),
        L(`    ecrire("${message}")`, "then"),
        L("fin si", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#include <stdbool.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int a = ${a};`, "init-a"),
        L(`    int b = ${b};`, "init-b"),
        L(`    if (${condC}) {           // ${a} ${opFr[o]} ${b}`, "cond", "eval"),
        L(`        printf("${message}\\n");`, "then"),
        L("    }", "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`a = ${a}`, "init-a"),
        L(`b = ${b}`, "init-b"),
        L(`if ${condC}:             # ${a} ${opFr[o]} ${b}`, "cond", "eval"),
        L(`    print("${message}")`, "then"),
        L("# fin si", "end"),
      ],
      Java: javaMain([
        L(`int a = ${a};`, "init-a"),
        L(`int b = ${b};`, "init-b"),
        L(`if (${condC}) {           // ${a} ${opFr[o]} ${b}`, "cond", "eval"),
        L(`    System.out.println("${message}");`, "then"),
        L("}", "end"),
      ]),
      TypeScript: [
        L(`const a: number = ${a};`, "init-a"),
        L(`const b: number = ${b};`, "init-b"),
        L(`if (${condC}) {           // ${a} ${opFr[o]} ${b}`, "cond", "eval"),
        L(`  console.log("${message}");`, "then"),
        L("}", "end"),
      ],
      JavaScript: [
        L(`const a = ${a};`, "init-a"),
        L(`const b = ${b};`, "init-b"),
        L(`if (${condC}) {           // ${a} ${opFr[o]} ${b}`, "cond", "eval"),
        L(`  console.log("${message}");`, "then"),
        L("}", "end"),
      ],
    };
  },
  counters: ["comparisons", "assignments", "reads"],
  inputHint: "valeurs de a, b et opérateur",
};

/* ------------------------------------------------------------------ */
/* 8. Choisir entre si et sinon                                        */
/* ------------------------------------------------------------------ */

interface IfElseInput {
  a: number;
  b: number;
}

export const structureIfElse: Scenario<IfElseInput> = {
  id: "structure-if-else",
  lesson: 8,
  title: "Choisir entre si et sinon",
  category: "conditions",
  objective:
    "Avec si...sinon, les deux blocs existent : le programme exécute le premier si la condition est vraie, et le second si elle est fausse. Un seul des deux blocs s'exécute toujours.",
  fields: [fieldA, fieldB],
  defaults: { a: "7", b: "3" },
  validate: parseAB,
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { a, b } = input;
    const vrai = a >= b;
    const exprIdle: ExprToken[] = [val("a", a), opTok(">="), val("b", b)];
    const exprDone: ExprToken[] = [
      val("a", a, "done"),
      opTok(">="),
      val("b", b, "done"),
    ];

    r.push(
      "start",
      `Objectif : exécuter le bloc si quand a >= b, sinon le bloc sinon — un seul des deux blocs.`,
      { vars: [card("a", null), card("b", null)], change: null, expr: null },
    );

    r.push(
      "init-a",
      `Initialisation de a : a ← ${a}.`,
      {
        vars: [card("a", a), card("b", null)],
        change: { name: "a", from: "∅", to: fmt(a) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "init-b",
      `Initialisation de b : b ← ${b}.`,
      {
        vars: [card("a", a), card("b", b)],
        change: { name: "b", from: "∅", to: fmt(b) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "cond",
      `Évaluation du test : a >= b, c'est-à-dire ${a} >= ${b} ?`,
      {
        vars: [card("a", a), card("b", b)],
        change: null,
        expr: { tokens: exprIdle, sub: null, note: "Condition : a >= b" },
      },
    );

    r.push(
      "eval",
      `${a} >= ${b} : la condition est ${vrai ? "vrai" : "faux"}.`,
      {
        vars: [card("a", a), card("b", b)],
        change: null,
        expr: {
          tokens: exprDone,
          sub: `${a} >= ${b} = ${vrai ? "vrai" : "faux"}`,
          note: "Un seul des deux blocs sera exécuté.",
        },
      },
    );
    r.bump("comparisons");
    r.bump("reads");

    if (vrai) {
      r.push(
        "then",
        "Condition vraie → on exécute le bloc si, le bloc sinon est sauté.",
        {
          vars: [card("a", a), card("b", b)],
          change: null,
          expr: {
            tokens: exprDone,
            sub: `${a} >= ${b} = vrai`,
            note: "Bloc si exécuté, bloc sinon ignoré.",
          },
        },
      );
      r.print(`bloc si : ${a} >= ${b} est vrai`);
      r.bump("reads");
    } else {
      r.push(
        "else",
        "Condition fausse → on saute le bloc si et on exécute le bloc sinon.",
        {
          vars: [card("a", a), card("b", b)],
          change: null,
          expr: {
            tokens: exprDone,
            sub: `${a} >= ${b} = faux`,
            note: "Bloc sinon exécuté, bloc si ignoré.",
          },
        },
      );
      r.print(`bloc sinon : ${a} >= ${b} est faux`);
      r.bump("reads");
    }

    r.push(
      "end",
      `Fin : ${vrai ? "le bloc si" : "le bloc sinon"} a été exécuté, puis le programme reprend après fin si.`,
      { vars: [card("a", a), card("b", b)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { a, b } = input;
    const vrai = a >= b;
    const msgSi = `bloc si : ${a} >= ${b} est vrai`;
    const msgSinon = `bloc sinon : ${a} >= ${b} est faux`;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`a ← ${a}`, "init-a"),
        L(`b ← ${b}`, "init-b"),
        L(`si a >= b alors    # ${a} >= ${b} = ${vrai ? "vrai" : "faux"}`, "cond", "eval"),
        L(`    ecrire("${msgSi}")`, "then"),
        L("sinon", "else"),
        L(`    ecrire("${msgSinon}")`, "else"),
        L("fin si", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#include <stdbool.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int a = ${a};`, "init-a"),
        L(`    int b = ${b};`, "init-b"),
        L(`    if (a >= b) {          // ${a} >= ${b} = ${vrai ? "vrai" : "faux"}`, "cond", "eval"),
        L(`        printf("${msgSi}\\n");`, "then"),
        L("    } else {", "else"),
        L(`        printf("${msgSinon}\\n");`, "else"),
        L("    }", "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`a = ${a}`, "init-a"),
        L(`b = ${b}`, "init-b"),
        L(`if a >= b:            # ${a} >= ${b} = ${vrai ? "vrai" : "faux"}`, "cond", "eval"),
        L(`    print("${msgSi}")`, "then"),
        L("else:", "else"),
        L(`    print("${msgSinon}")`, "else"),
        L("# fin si", "end"),
      ],
      Java: javaMain([
        L(`int a = ${a};`, "init-a"),
        L(`int b = ${b};`, "init-b"),
        L(`if (a >= b) {          // ${a} >= ${b} = ${vrai ? "vrai" : "faux"}`, "cond", "eval"),
        L(`    System.out.println("${msgSi}");`, "then"),
        L("} else {", "else"),
        L(`    System.out.println("${msgSinon}");`, "else"),
        L("}", "end"),
      ]),
      TypeScript: [
        L(`const a: number = ${a};`, "init-a"),
        L(`const b: number = ${b};`, "init-b"),
        L(`if (a >= b) {          // ${a} >= ${b} = ${vrai ? "vrai" : "faux"}`, "cond", "eval"),
        L(`  console.log("${msgSi}");`, "then"),
        L("} else {", "else"),
        L(`  console.log("${msgSinon}");`, "else"),
        L("}", "end"),
      ],
      JavaScript: [
        L(`const a = ${a};`, "init-a"),
        L(`const b = ${b};`, "init-b"),
        L(`if (a >= b) {          // ${a} >= ${b} = ${vrai ? "vrai" : "faux"}`, "cond", "eval"),
        L(`  console.log("${msgSi}");`, "then"),
        L("} else {", "else"),
        L(`  console.log("${msgSinon}");`, "else"),
        L("}", "end"),
      ],
    };
  },
  counters: ["comparisons", "assignments", "reads"],
  inputHint: "valeurs de a et b",
};

/* ------------------------------------------------------------------ */
/* 9. Enchaîner les conditions avec else if                            */
/* ------------------------------------------------------------------ */

interface ElseIfInput {
  note: number;
}

export const structureElseIf: Scenario<ElseIfInput> = {
  id: "structure-else-if",
  lesson: 9,
  title: "Enchaîner les conditions avec else if",
  category: "conditions",
  objective:
    "Quand plusieurs cas sont possibles, on enchaîne les tests avec else if : les conditions sont testées dans l'ordre et le premier test vrai est exécuté. Les suivants ne sont même pas évalués.",
  fields: [
    {
      key: "note",
      label: "Note (de 0 à 20)",
      kind: "text",
      placeholder: "14",
      help: "Entier entre 0 et 20.",
    },
  ],
  defaults: { note: "14" },
  validate(raw) {
    const note = parseNumber(raw.note ?? "", {
      label: "la note",
      integers: true,
      min: 0,
      max: 20,
    });
    if (!note.ok) return note;
    return { ok: true, value: { note: note.value } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { note } = input;
    const admis = note >= 10;
    const rattrapage = !admis && note >= 8;
    const statut = admis ? "admis" : rattrapage ? "rattrapage" : "échec";

    const exprFor = (seuil: number, state?: ExprToken["state"]): ExprToken[] => [
      val("note", note, state),
      opTok(">="),
      val(String(seuil), seuil),
    ];

    r.push(
      "start",
      `Objectif : classer la note ${note} en admis (≥ 10), rattrapage (≥ 8) ou échec, en testant les conditions dans l'ordre.`,
      { vars: [card("note", null)], change: null, expr: null },
    );

    r.push(
      "init-note",
      `Initialisation : note ← ${note}.`,
      {
        vars: [card("note", note)],
        change: { name: "note", from: "∅", to: fmt(note) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "cond1",
      "Premier test : note >= 10 ? Si vrai, on s'arrête ici.",
      {
        vars: [card("note", note)],
        change: null,
        expr: { tokens: exprFor(10), sub: null, note: "Condition 1 : note >= 10" },
      },
    );

    r.push(
      "eval1",
      `${note} >= 10 : ${admis ? "vrai" : "faux"}.`,
      {
        vars: [card("note", note)],
        change: null,
        expr: {
          tokens: exprFor(10, "done"),
          sub: `${note} >= 10 = ${admis ? "vrai" : "faux"}`,
          note: admis ? "Premier test vrai : on s'arrête." : "Faux : on essaie le test suivant.",
        },
      },
    );
    r.bump("comparisons");
    r.bump("reads");

    if (admis) {
      r.push(
        "branch1",
        `Test 1 vrai → statut « admis » : les autres tests ne sont pas évalués.`,
        {
          vars: [card("note", note)],
          change: null,
          expr: {
            tokens: exprFor(10, "done"),
            sub: `${note} >= 10 = vrai`,
            note: "Bloc 1 exécuté.",
          },
        },
      );
      r.print("admis");
      r.bump("reads");
    } else {
      r.push(
        "cond2",
        "Deuxième test : note >= 8 ?",
        {
          vars: [card("note", note)],
          change: null,
          expr: { tokens: exprFor(8), sub: null, note: "Condition 2 : note >= 8" },
        },
      );

      const passe2 = note >= 8;
      r.push(
        "eval2",
        `${note} >= 8 : ${passe2 ? "vrai" : "faux"}.`,
        {
          vars: [card("note", note)],
          change: null,
          expr: {
            tokens: exprFor(8, "done"),
            sub: `${note} >= 8 = ${passe2 ? "vrai" : "faux"}`,
            note: passe2 ? "Deuxième test vrai." : "Faux : on passe au cas final.",
          },
        },
      );
      r.bump("comparisons");
      r.bump("reads");

      if (passe2) {
        r.push(
          "branch2",
          `Test 2 vrai → statut « rattrapage ».`,
          {
            vars: [card("note", note)],
            change: null,
            expr: {
              tokens: exprFor(8, "done"),
              sub: `${note} >= 8 = vrai`,
              note: "Bloc 2 exécuté.",
            },
          },
        );
        r.print("rattrapage");
        r.bump("reads");
      } else {
        r.push(
          "branch3",
          `Aucun test n'est vrai → bloc sinon : statut « échec ».`,
          {
            vars: [card("note", note)],
            change: null,
            expr: {
              tokens: exprFor(8, "done"),
              sub: `${note} >= 8 = faux`,
              note: "Bloc final exécuté.",
            },
          },
        );
        r.print("échec");
        r.bump("reads");
      }
    }

    r.push(
      "end",
      `Fin : la note ${note} est classée « ${statut} ». Seul le premier test vrai a été exécuté.`,
      { vars: [card("note", note)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { note } = input;
    const admis = note >= 10;
    const rattrapage = !admis && note >= 8;
    const statut = admis ? "admis" : rattrapage ? "rattrapage" : "échec";
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`note ← ${note}`, "init-note"),
        L("si note >= 10 alors        # test 1", "cond1", "eval1"),
        L(`    ecrire("admis")      # → ${statut}`, "branch1"),
        L("sinon si note >= 8 alors   # test 2", "cond2", "eval2"),
        L(`    ecrire("rattrapage")  # → ${statut}`, "branch2"),
        L("sinon", "branch3"),
        L(`    ecrire("échec")       # → ${statut}`, "branch3"),
        L("fin si", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int note = ${note};`, "init-note"),
        L("    if (note >= 10) {          // test 1", "cond1", "eval1"),
        L(`        printf("admis\\n");     // → ${statut}`, "branch1"),
        L("    } else if (note >= 8) {   // test 2", "cond2", "eval2"),
        L(`        printf("rattrapage\\n"); // → ${statut}`, "branch2"),
        L("    } else {", "branch3"),
        L(`        printf("échec\\n");      // → ${statut}`, "branch3"),
        L("    }", "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`note = ${note}`, "init-note"),
        L("if note >= 10:              # test 1", "cond1", "eval1"),
        L(`    print("admis")          # → ${statut}`, "branch1"),
        L("elif note >= 8:             # test 2", "cond2", "eval2"),
        L(`    print("rattrapage")      # → ${statut}`, "branch2"),
        L("else:", "branch3"),
        L(`    print("échec")           # → ${statut}`, "branch3"),
      ],
      Java: javaMain([
        L(`int note = ${note};`, "init-note"),
        L("if (note >= 10) {          // test 1", "cond1", "eval1"),
        L(`    System.out.println("admis");     // → ${statut}`, "branch1"),
        L("} else if (note >= 8) {   // test 2", "cond2", "eval2"),
        L(`    System.out.println("rattrapage"); // → ${statut}`, "branch2"),
        L("} else {", "branch3"),
        L(`    System.out.println("échec");      // → ${statut}`, "branch3"),
        L("}", "end"),
      ]),
      TypeScript: [
        L(`const note: number = ${note};`, "init-note"),
        L("if (note >= 10) {          // test 1", "cond1", "eval1"),
        L(`  console.log("admis");     // → ${statut}`, "branch1"),
        L("} else if (note >= 8) {   // test 2", "cond2", "eval2"),
        L(`  console.log("rattrapage"); // → ${statut}`, "branch2"),
        L("} else {", "branch3"),
        L(`  console.log("échec");      // → ${statut}`, "branch3"),
        L("}", "end"),
      ],
      JavaScript: [
        L(`const note = ${note};`, "init-note"),
        L("if (note >= 10) {          // test 1", "cond1", "eval1"),
        L(`  console.log("admis");     // → ${statut}`, "branch1"),
        L("} else if (note >= 8) {   // test 2", "cond2", "eval2"),
        L(`  console.log("rattrapage"); // → ${statut}`, "branch2"),
        L("} else {", "branch3"),
        L(`  console.log("échec");      // → ${statut}`, "branch3"),
        L("}", "end"),
      ],
    };
  },
  counters: ["comparisons", "assignments", "reads"],
  inputHint: "la note",
};
