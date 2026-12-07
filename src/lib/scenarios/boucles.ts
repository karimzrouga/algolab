import { parseNumber } from "@/lib/simulation/inputs";
import { recorder } from "@/lib/simulation/record";
import type {
  ExprToken,
  VarCard,
  VariablesFrame,
} from "@/lib/simulation/types";
import { javaMain } from "./codegen";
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

/* ------------------------------------------------------------------ */
/* 14. Répéter avec une boucle pour                                     */
/* ------------------------------------------------------------------ */

interface PourInput {
  n: number;
}

export const bouclePour: Scenario<PourInput> = {
  id: "boucle-pour",
  lesson: 14,
  title: "Répéter avec une boucle pour",
  category: "boucles",
  objective:
    "La boucle pour répète un bloc un nombre fixe de fois : le compteur i prend chaque valeur de 0 à n-1, le corps s'exécute à chaque tour, puis i avance de 1 automatiquement.",
  fields: [
    fieldN(
      "Nombre d'itérations (n)",
      "4",
      "Le corps s'exécute n fois (i de 0 à n-1).",
    ),
  ],
  defaults: { n: "4" },
  validate(raw) {
    return parseN(raw, { min: 1, max: 10, label: "le nombre d'itérations" });
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { n } = input;

    const exprFor = (i: number, state?: ExprToken["state"]): ExprToken[] => [
      val("i", i, state),
      opTok("<"),
      val("n", n),
    ];

    r.push(
      "start",
      `Objectif : exécuter le corps de la boucle ${n} fois, avec le compteur i allant de 0 à ${n - 1}.`,
      { vars: [card("i", null), card("n", null)], change: null, expr: null },
    );

    r.push(
      "init-n",
      `Initialisation de n : n ← ${n} (le nombre de tours est fixé).`,
      {
        vars: [card("i", null), card("n", n)],
        change: { name: "n", from: "∅", to: fmt(n) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "init-i",
      `Initialisation du compteur : i ← 0 (premier tour).`,
      {
        vars: [card("i", 0), card("n", n)],
        change: { name: "i", from: "∅", to: "0" },
        expr: null,
      },
    );
    r.bump("assignments");

    for (let i = 0; i < n; i++) {
      r.push(
        "cond",
        `Tour ${i + 1} : condition i < n, soit ${i} < ${n} → vraie : on entre dans le corps.`,
        {
          vars: [card("i", i), card("n", n)],
          change: null,
          expr: {
            tokens: exprFor(i, "done"),
            sub: `${i} < ${n} = vrai`,
            note: `Itération ${i + 1} sur ${n}.`,
          },
        },
      );
      r.bump("comparisons");
      r.bump("iterations");

      r.push(
        "body",
        `Corps de la boucle : ecrire(i) → on affiche ${i}.`,
        {
          vars: [card("i", i), card("n", n)],
          change: null,
          expr: {
            tokens: exprFor(i, "done"),
            sub: `i = ${i}`,
            note: "Corps exécuté.",
          },
        },
      );
      r.print(String(i));
      r.bump("reads");

      r.push(
        "inc",
        `Fin du tour : i ← i + 1 = ${i + 1} (le compteur avance automatiquement).`,
        {
          vars: [card("i", i + 1), card("n", n)],
          change: { name: "i", from: fmt(i), to: fmt(i + 1) },
          expr: null,
        },
      );
      r.bump("assignments");
    }

    r.push(
      "cond",
      `Condition finale : ${n} < ${n} → fausse : la boucle s'arrête.`,
      {
        vars: [card("i", n), card("n", n)],
        change: null,
        expr: {
          tokens: exprFor(n, "done"),
          sub: `${n} < ${n} = faux`,
          note: "Sortie de boucle.",
        },
      },
    );
    r.bump("comparisons");

    r.push(
      "end",
      `Fin : le corps a été exécuté ${n} fois, les valeurs 0 à ${n - 1} ont été affichées.`,
      { vars: [card("i", n), card("n", n)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { n } = input;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`n ← ${n}`, "init-n"),
        L("i ← 0", "init-i"),
        L("pour i de 0 à n-1 faire", "cond"),
        L("  ecrire(i)", "body"),
        L("fin pour                # i ← i + 1", "inc", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int n = ${n};`, "init-n"),
        L("    int i = 0;", "init-i"),
        L("    for (i = 0; i < n; i++) {    // condition puis incrément", "cond", "inc"),
        L('        printf("%d\\n", i);      // corps', "body"),
        L("    }", "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`n = ${n}`, "init-n"),
        L("i = 0", "init-i"),
        L("for i in range(n):         # i de 0 à n-1", "cond", "inc"),
        L("    print(i)               # corps", "body"),
        L("# fin de boucle", "end"),
      ],
      Java: javaMain([
        L(`int n = ${n};`, "init-n"),
        L("int i = 0;", "init-i"),
        L("for (i = 0; i < n; i++) {    // condition puis incrément", "cond", "inc"),
        L('    System.out.println(i);    // corps', "body"),
        L("}", "end"),
      ]),
      TypeScript: [
        L(`const n: number = ${n};`, "init-n"),
        L("let i: number = 0;", "init-i"),
        L("for (i = 0; i < n; i++) {    // condition puis incrément", "cond", "inc"),
        L('  console.log(i);            // corps', "body"),
        L("}", "end"),
      ],
      JavaScript: [
        L(`const n = ${n};`, "init-n"),
        L("let i = 0;", "init-i"),
        L("for (i = 0; i < n; i++) {    // condition puis incrément", "cond", "inc"),
        L('  console.log(i);            // corps', "body"),
        L("}", "end"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "assignments", "reads"],
  inputHint: "le nombre d'itérations",
};

/* ------------------------------------------------------------------ */
/* 15. Répéter avec une boucle tant que                                 */
/* ------------------------------------------------------------------ */

interface TantQueInput {
  n: number;
}

export const boucleTantQue: Scenario<TantQueInput> = {
  id: "boucle-tant-que",
  lesson: 15,
  title: "Répéter avec une boucle tant que",
  category: "boucles",
  objective:
    "La boucle tant que teste sa condition avant chaque tour : tant qu'elle est vraie, le corps s'exécute. Ici on additionne les entiers de 1 à n dans la variable somme.",
  fields: [
    fieldN(
      "Dernier entier à additionner (n)",
      "5",
      "On calcule 1 + 2 + ... + n.",
    ),
  ],
  defaults: { n: "5" },
  validate(raw) {
    return parseN(raw, { min: 1, max: 12, label: "la valeur de n" });
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { n } = input;

    const exprFor = (i: number, state?: ExprToken["state"]): ExprToken[] => [
      val("i", i, state),
      opTok("<="),
      val("n", n),
    ];

    r.push(
      "start",
      `Objectif : calculer la somme 1 + 2 + ... + ${n} avec une boucle tant que (condition testée avant chaque tour).`,
      {
        vars: [card("somme", null), card("i", null), card("n", null)],
        change: null,
        expr: null,
      },
    );

    r.push(
      "init-n",
      `Initialisation de n : n ← ${n}.`,
      {
        vars: [card("somme", null), card("i", null), card("n", n)],
        change: { name: "n", from: "∅", to: fmt(n) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "init-somme",
      "Initialisation de la somme : somme ← 0 (on part de zéro).",
      {
        vars: [card("somme", 0), card("i", null), card("n", n)],
        change: { name: "somme", from: "∅", to: "0" },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "init-i",
      "Initialisation du compteur : i ← 1 (premier entier à additionner).",
      {
        vars: [card("somme", 0), card("i", 1), card("n", n)],
        change: { name: "i", from: "∅", to: "1" },
        expr: null,
      },
    );
    r.bump("assignments");

    let somme = 0;
    let i = 1;
    while (i <= n) {
      r.push(
        "cond",
        `Condition : i <= n, soit ${i} <= ${n} → vraie : on entre dans le corps.`,
        {
          vars: [card("somme", somme), card("i", i), card("n", n)],
          change: null,
          expr: {
            tokens: exprFor(i, "done"),
            sub: `${i} <= ${n} = vrai`,
            note: "Condition vraie → corps exécuté.",
          },
        },
      );
      r.bump("comparisons");
      r.bump("iterations");

      const avant = somme;
      somme += i;
      r.push(
        "body",
        `Corps : somme ← somme + i = ${avant} + ${i} = ${somme}.`,
        {
          vars: [card("somme", somme), card("i", i), card("n", n)],
          change: { name: "somme", from: fmt(avant), to: fmt(somme) },
          expr: {
            tokens: exprFor(i, "done"),
            sub: `somme = ${somme}`,
            note: "Ajout de i à la somme.",
          },
        },
      );
      r.bump("assignments");
      r.bump("reads");

      const avantI = i;
      i += 1;
      r.push(
        "inc",
        `Compteur : i ← i + 1 = ${i}.`,
        {
          vars: [card("somme", somme), card("i", i), card("n", n)],
          change: { name: "i", from: fmt(avantI), to: fmt(i) },
          expr: null,
        },
      );
      r.bump("assignments");
    }

    r.push(
      "cond",
      `Condition : ${i} <= ${n} → fausse : la boucle s'arrête.`,
      {
        vars: [card("somme", somme), card("i", i), card("n", n)],
        change: null,
        expr: {
          tokens: exprFor(i, "done"),
          sub: `${i} <= ${n} = faux`,
          note: "Sortie de boucle.",
        },
      },
    );
    r.bump("comparisons");

    r.push(
      "end",
      `Fin : la somme des entiers de 1 à ${n} vaut ${somme}. On affiche le résultat.`,
      {
        vars: [card("somme", somme), card("i", i), card("n", n)],
        change: null,
        expr: null,
      },
    );
    r.print(`somme = ${somme}`);
    r.bump("reads");

    return r.frames;
  },
  code(input) {
    const { n } = input;
    const somme = (n * (n + 1)) / 2;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`n ← ${n}`, "init-n"),
        L("somme ← 0", "init-somme"),
        L("i ← 1", "init-i"),
        L("tant que i <= n faire", "cond", "end"),
        L("  somme ← somme + i", "body"),
        L("  i ← i + 1", "inc"),
        L("fin tant que", "end"),
        L(`ecrire(somme)        # = ${somme}`, "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int n = ${n};`, "init-n"),
        L("    int somme = 0;", "init-somme"),
        L("    int i = 1;", "init-i"),
        L("    while (i <= n) {", "cond"),
        L("        somme = somme + i;", "body"),
        L("        i = i + 1;", "inc"),
        L("    }", "end"),
        L(`    printf("%d\\n", somme);   // = ${somme}`, "end"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`n = ${n}`, "init-n"),
        L("somme = 0", "init-somme"),
        L("i = 1", "init-i"),
        L("while i <= n:", "cond"),
        L("    somme = somme + i", "body"),
        L("    i = i + 1", "inc"),
        L(`print(somme)             # = ${somme}`, "end"),
      ],
      Java: javaMain([
        L(`int n = ${n};`, "init-n"),
        L("int somme = 0;", "init-somme"),
        L("int i = 1;", "init-i"),
        L("while (i <= n) {", "cond"),
        L("    somme = somme + i;", "body"),
        L("    i = i + 1;", "inc"),
        L("}", "end"),
        L(`System.out.println(somme);   // = ${somme}`, "end"),
      ]),
      TypeScript: [
        L(`const n: number = ${n};`, "init-n"),
        L("let somme: number = 0;", "init-somme"),
        L("let i: number = 1;", "init-i"),
        L("while (i <= n) {", "cond"),
        L("  somme = somme + i;", "body"),
        L("  i = i + 1;", "inc"),
        L("}", "end"),
        L(`console.log(somme);   // = ${somme}`, "end"),
      ],
      JavaScript: [
        L(`const n = ${n};`, "init-n"),
        L("let somme = 0;", "init-somme"),
        L("let i = 1;", "init-i"),
        L("while (i <= n) {", "cond"),
        L("  somme = somme + i;", "body"),
        L("  i = i + 1;", "inc"),
        L("}", "end"),
        L(`console.log(somme);   // = ${somme}`, "end"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "assignments", "reads"],
  inputHint: "la valeur de n",
};

/* ------------------------------------------------------------------ */
/* 16. Répéter avec faire...tant que                                   */
/* ------------------------------------------------------------------ */

interface FaireTantQueInput {
  n: number;
}

export const boucleFaireTantQue: Scenario<FaireTantQueInput> = {
  id: "boucle-faire-tant-que",
  lesson: 16,
  title: "Répéter avec faire...tant que",
  category: "boucles",
  objective:
    "Avec faire...tant que, le corps s'exécute toujours au moins une fois, puis la condition décide de continuer. Même si la condition est fausse dès le départ, le corps a déjà tourné une fois.",
  fields: [
    fieldN(
      "Condition : i < n avec n =",
      "3",
      "Entier de 0 à 6 (0 montre le « au moins une fois »).",
    ),
  ],
  defaults: { n: "3" },
  validate(raw) {
    return parseN(raw, { min: 0, max: 6, label: "la valeur de n" });
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { n } = input;

    const exprFor = (i: number, state?: ExprToken["state"]): ExprToken[] => [
      val("i", i, state),
      opTok("<"),
      val("n", n),
    ];

    r.push(
      "start",
      `Objectif : afficher i de 0 tant que i < ${n}, en commençant toujours par le corps (au moins une exécution).`,
      { vars: [card("i", null), card("n", null)], change: null, expr: null },
    );

    r.push(
      "init-n",
      `Initialisation de n : n ← ${n}.`,
      {
        vars: [card("i", null), card("n", n)],
        change: { name: "n", from: "∅", to: fmt(n) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "init-i",
      "Initialisation du compteur : i ← 0.",
      {
        vars: [card("i", 0), card("n", n)],
        change: { name: "i", from: "∅", to: "0" },
        expr: null,
      },
    );
    r.bump("assignments");

    let tours = 0;
    let i = 0;
    let continuer = true;
    while (continuer) {
      tours += 1;
      r.push(
        "body",
        `Corps exécuté (tour ${tours}) : ecrire(i) → on affiche ${i}.${tours === 1 ? " Dans faire...tant que, le corps tourne toujours d'abord." : ""}`,
        {
          vars: [card("i", i), card("n", n)],
          change: null,
          expr: {
            tokens: exprFor(i),
            sub: `i = ${i}`,
            note: `Tour ${tours}.`,
          },
        },
      );
      r.print(String(i));
      r.bump("reads");

      const avantI = i;
      i += 1;
      r.push(
        "inc",
        `Compteur : i ← i + 1 = ${i}.`,
        {
          vars: [card("i", i), card("n", n)],
          change: { name: "i", from: fmt(avantI), to: fmt(i) },
          expr: null,
        },
      );
      r.bump("assignments");

      const test = i < n;
      r.push(
        "cond",
        `Condition en fin de tour : i < n, soit ${i} < ${n} → ${test ? "vraie : on retourne au corps." : "fausse : on sort de la boucle."}`,
        {
          vars: [card("i", i), card("n", n)],
          change: null,
          expr: {
            tokens: exprFor(i, "done"),
            sub: `${i} < ${n} = ${test ? "vrai" : "faux"}`,
            note: test ? "Retour au corps." : "Sortie de boucle.",
          },
        },
      );
      r.bump("comparisons");
      r.bump("iterations");

      continuer = test;
    }

    r.push(
      "end",
      `Fin : le corps s'est exécuté ${tours} fois (au moins une) pour n = ${n}.`,
      { vars: [card("i", i), card("n", n)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { n } = input;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`n ← ${n}`, "init-n"),
        L("i ← 0", "init-i"),
        L("faire", "body"),
        L("  ecrire(i)", "body"),
        L("  i ← i + 1", "inc"),
        L("tant que i < n        # test en fin de tour", "cond"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int n = ${n};`, "init-n"),
        L("    int i = 0;", "init-i"),
        L("    do {", "body"),
        L('        printf("%d\\n", i);', "body"),
        L("        i = i + 1;", "inc"),
        L("    } while (i < n);   // test en fin de tour", "cond"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`n = ${n}`, "init-n"),
        L("i = 0", "init-i"),
        L("while True:            # équivalent de faire...tant que", "body"),
        L("    print(i)", "body"),
        L("    i = i + 1", "inc"),
        L("    if not (i < n):     # test en fin de tour", "cond"),
        L("        break", "cond"),
      ],
      Java: javaMain([
        L(`int n = ${n};`, "init-n"),
        L("int i = 0;", "init-i"),
        L("do {", "body"),
        L('    System.out.println(i);', "body"),
        L("    i = i + 1;", "inc"),
        L("} while (i < n);   // test en fin de tour", "cond"),
      ]),
      TypeScript: [
        L(`const n: number = ${n};`, "init-n"),
        L("let i: number = 0;", "init-i"),
        L("do {", "body"),
        L("  console.log(i);", "body"),
        L("  i = i + 1;", "inc"),
        L("} while (i < n);   // test en fin de tour", "cond"),
      ],
      JavaScript: [
        L(`const n = ${n};`, "init-n"),
        L("let i = 0;", "init-i"),
        L("do {", "body"),
        L("  console.log(i);", "body"),
        L("  i = i + 1;", "inc"),
        L("} while (i < n);   // test en fin de tour", "cond"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "assignments", "reads"],
  inputHint: "la valeur de n",
};
