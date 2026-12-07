import {
  err,
  parseIdentifier,
  parseNumber,
  parseNumberList,
} from "@/lib/simulation/inputs";
import { recorder } from "@/lib/simulation/record";
import type {
  ExprToken,
  VarCard,
  VariablesFrame,
} from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type Scenario } from "./types";

const fmt = (n: number): string => String(n);

/* ------------------------------------------------------------------ */
/* 1. Comprendre une variable                                          */
/* ------------------------------------------------------------------ */

interface ComprendreInput {
  name: string;
  value: number;
}

export const comprendreUneVariable: Scenario<ComprendreInput> = {
  id: "comprendre-une-variable",
  lesson: 1,
  title: "Comprendre une variable",
  category: "variables",
  objective:
    "Une variable est une case mémoire repérée par un nom. Elle est d'abord déclarée (sans valeur), puis initialisée : on lui donne une valeur de départ qu'on peut ensuite lire ou modifier.",
  fields: [
    {
      key: "nom",
      label: "Nom de la variable",
      kind: "text",
      placeholder: "age",
      help: "Lettres, chiffres et _ uniquement, sans espace.",
    },
    {
      key: "valeur",
      label: "Première valeur",
      kind: "text",
      placeholder: "15",
      help: "Entier stocké dans la variable.",
    },
  ],
  defaults: { nom: "age", valeur: "15" },
  validate(raw) {
    const name = parseIdentifier(raw.nom ?? "", { label: "le nom de variable" });
    if (!name.ok) return name;
    const value = parseNumber(raw.valeur ?? "", {
      label: "la première valeur",
      integers: true,
      min: -9999,
      max: 9999,
    });
    if (!value.ok) return value;
    return { ok: true, value: { name: name.value, value: value.value } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { name, value } = input;
    const undeclared: VarCard = { name, type: "entier", value: null, initialized: false };
    const filled: VarCard = { name, type: "entier", value, initialized: true };

    r.push(
      "declare",
      `« ${name} » est une variable de type entier : une case mémoire identifiée par un nom. Elle n'a pas encore de valeur (non initialisée).`,
      { vars: [undeclared], change: null, expr: null },
    );

    r.push(
      "init",
      `Initialisation : on donne à ${name} sa valeur de départ ${value}. Elle passe de « non initialisée » à ${value}.`,
      {
        vars: [filled],
        change: { name, from: "∅", to: fmt(value) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "read",
      `Lecture : ${name} contient maintenant ${value}. On peut l'afficher ou l'utiliser dans un calcul.`,
      { vars: [filled], change: null, expr: null },
    );
    r.bump("reads");
    r.print(`${name} = ${value}`);

    r.push(
      "end",
      `Fin : la variable conserve sa valeur ${value} tant qu'une nouvelle affectation ne la remplace pas.`,
      { vars: [filled], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { name, value } = input;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`// ${name} est une variable de type entier`, "declare"),
        L(`${name} ← ${value}        # initialisation`, "init"),
        L(`ecrire(${name})        # ${name} vaut ${value}`, "read"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    // ${name} est une variable de type entier`, "declare"),
        L(`    int ${name} = ${value};   // initialisation : sans elle, la valeur serait indéfinie`, "init"),
        L(`    printf("%d\\n", ${name}); // ${name} vaut ${value}`, "read"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`# ${name} est une variable de type entier`, "declare"),
        L(`${name} = ${value}      # initialisation`, "init"),
        L(`print(${name})         # ${name} vaut ${value}`, "read"),
      ],
      Java: javaMain([
        L(`// ${name} est une variable de type entier`, "declare"),
        L(`int ${name} = ${value};   // initialisation : sans elle, la valeur serait indéfinie`, "init"),
        L(`System.out.println(${name});  // ${name} vaut ${value}`, "read"),
      ]),
      TypeScript: [
        L(`// ${name} est une variable de type entier`, "declare"),
        L(`let ${name}: number = ${value};   // initialisation : sans elle, la valeur serait indéfinie`, "init"),
        L(`console.log(${name});  // ${name} vaut ${value}`, "read"),
      ],
      JavaScript: [
        L(`// ${name} est une variable de type entier`, "declare"),
        L(`let ${name} = ${value};   // initialisation : sans elle, la valeur serait indéfinie`, "init"),
        L(`console.log(${name});  // ${name} vaut ${value}`, "read"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "nom et valeur",
};

/* ------------------------------------------------------------------ */
/* 2. Initialiser une variable                                         */
/* ------------------------------------------------------------------ */

type InitialiserInput = [number, number];

export const initialiserUneVariable: Scenario<InitialiserInput> = {
  id: "initialiser-une-variable",
  lesson: 2,
  title: "Initialiser une variable",
  category: "variables",
  objective:
    "Initialiser, c'est donner une valeur de départ à une variable. Une variable non initialisée contient une valeur indéfinie qui pourrait faire échouer les calculs : on l'initialise toujours au début du programme.",
  fields: [
    {
      key: "valeurs",
      label: "Valeurs initiales (compteur, total)",
      kind: "text",
      placeholder: "0, 0",
      help: "Deux entiers séparés par une virgule.",
    },
  ],
  defaults: { valeurs: "0, 0" },
  validate(raw) {
    const list = parseNumberList(raw.valeurs ?? "", {
      label: "les valeurs initiales",
      integers: true,
      min: -999,
      max: 999,
      minCount: 2,
      maxCount: 2,
    });
    if (!list.ok) return list;
    return { ok: true, value: [list.value[0], list.value[1]] };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const [v1, v2] = input;
    const vars: VarCard[] = [
      { name: "compteur", type: "entier", value: null, initialized: false },
      { name: "total", type: "entier", value: null, initialized: false },
    ];
    const after1: VarCard[] = [
      { name: "compteur", type: "entier", value: v1, initialized: true },
      { name: "total", type: "entier", value: null, initialized: false },
    ];
    const after2: VarCard[] = [
      { name: "compteur", type: "entier", value: v1, initialized: true },
      { name: "total", type: "entier", value: v2, initialized: true },
    ];

    r.push(
      "declare",
      "Avant initialisation, compteur et total sont déclarées mais sans valeur : leur lecture renverrait une valeur indéfinie.",
      { vars, change: null, expr: null },
    );

    r.push(
      "init1",
      `On initialise compteur avec ${v1}. C'est la valeur de départ du compteur.`,
      {
        vars: after1,
        change: { name: "compteur", from: "∅", to: fmt(v1) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "init2",
      `On initialise total avec ${v2}. Toutes les variables utilisées dans les calculs ont maintenant une valeur.`,
      {
        vars: after2,
        change: { name: "total", from: "∅", to: fmt(v2) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "read1",
      `Lecture de compteur : elle vaut ${v1}.`,
      { vars: after2, change: null, expr: null },
    );
    r.bump("reads");
    r.print(`compteur = ${v1}`);

    r.push(
      "read2",
      `Lecture de total : elle vaut ${v2}.`,
      { vars: after2, change: null, expr: null },
    );
    r.bump("reads");
    r.print(`total = ${v2}`);

    r.push(
      "end",
      "Fin de l'initialisation : chaque variable possède une valeur connue, les calculs à venir seront fiables.",
      { vars: after2, change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const [v1, v2] = input;
    return {
      Pseudocode: [
        L("Début", "start"),
        L("// compteur et total sont déclarées mais sans valeur", "declare"),
        L(`compteur ← ${v1}   # initialisation`, "init1"),
        L(`total ← ${v2}      # initialisation`, "init2"),
        L("ecrire(compteur)", "read1"),
        L("ecrire(total)", "read2"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L("    // compteur et total sont déclarées mais sans valeur", "declare"),
        L(`    int compteur = ${v1};  // initialisation obligatoire en C`, "init1"),
        L(`    int total = ${v2};     // initialisation obligatoire en C`, "init2"),
        L('    printf("compteur = %d\\n", compteur);', "read1"),
        L('    printf("total = %d\\n", total);', "read2"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L("# compteur et total sont déclarées mais sans valeur", "declare"),
        L(`compteur = ${v1}     # initialisation`, "init1"),
        L(`total = ${v2}        # initialisation`, "init2"),
        L('print("compteur =", compteur)', "read1"),
        L('print("total =", total)', "read2"),
      ],
      Java: javaMain([
        L("// compteur et total sont déclarées mais sans valeur", "declare"),
        L(`int compteur = ${v1};  // initialisation obligatoire en Java`, "init1"),
        L(`int total = ${v2};     // initialisation obligatoire en Java`, "init2"),
        L(`System.out.println("compteur = " + compteur);`, "read1"),
        L(`System.out.println("total = " + total);`, "read2"),
      ]),
      TypeScript: [
        L("// compteur et total sont déclarées mais sans valeur", "declare"),
        L(`let compteur: number = ${v1};     // initialisation`, "init1"),
        L(`let total: number = ${v2};        // initialisation`, "init2"),
        L('console.log("compteur =", compteur);', "read1"),
        L('console.log("total =", total);', "read2"),
      ],
      JavaScript: [
        L("// compteur et total sont déclarées mais sans valeur", "declare"),
        L(`let compteur = ${v1};     // initialisation`, "init1"),
        L(`let total = ${v2};        // initialisation`, "init2"),
        L('console.log("compteur =", compteur);', "read1"),
        L('console.log("total =", total);', "read2"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "valeurs initiales",
};

/* ------------------------------------------------------------------ */
/* 3. Affecter une valeur                                              */
/* ------------------------------------------------------------------ */

interface AffecterInput {
  depart: number;
  nouvelle: number;
}

export const affecterUneValeur: Scenario<AffecterInput> = {
  id: "affecter-une-valeur",
  lesson: 3,
  title: "Affecter une valeur",
  category: "variables",
  objective:
    "L'affectation (← ou =) évalue l'expression de droite puis remplace le contenu de la variable de gauche. L'ancienne valeur est perdue : la variable contient toujours une seule valeur à la fois.",
  fields: [
    {
      key: "depart",
      label: "Valeur initiale de x",
      kind: "text",
      placeholder: "0",
      help: "Valeur de départ de la variable x.",
    },
    {
      key: "nouvelle",
      label: "Nouvelle valeur affectée à x",
      kind: "text",
      placeholder: "5",
      help: "Valeur qui remplacera l'ancienne valeur de x.",
    },
  ],
  defaults: { depart: "0", nouvelle: "5" },
  validate(raw) {
    const depart = parseNumber(raw.depart ?? "", {
      label: "la valeur initiale de x",
      integers: true,
      min: -9999,
      max: 9999,
    });
    if (!depart.ok) return depart;
    const nouvelle = parseNumber(raw.nouvelle ?? "", {
      label: "la nouvelle valeur de x",
      integers: true,
      min: -9999,
      max: 9999,
    });
    if (!nouvelle.ok) return nouvelle;
    return { ok: true, value: { depart: depart.value, nouvelle: nouvelle.value } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { depart, nouvelle } = input;
    const y = nouvelle + 2;
    const xFin = y * 3;

    const x = (v: number | null): VarCard => ({
      name: "x",
      type: "entier",
      value: v,
      initialized: v !== null,
    });
    const yCard = (v: number | null): VarCard => ({
      name: "y",
      type: "entier",
      value: v,
      initialized: v !== null,
    });
    const none = (): ExprToken[] => [];
    const op = (text: string): ExprToken => ({ text, role: "operator" });

    r.push(
      "declare",
      "x et y sont déclarées : les deux cases mémoire existent mais n'ont pas encore de valeur.",
      { vars: [x(null), yCard(null)], change: null, expr: { tokens: none() } },
    );

    r.push(
      "init",
      `Affectation initiale : x reçoit ${depart}. La variable n'est plus vide.`,
      {
        vars: [x(depart), yCard(null)],
        change: { name: "x", from: "∅", to: fmt(depart) },
        expr: { tokens: none() },
      },
    );
    r.bump("assignments");

    r.push(
      "read1",
      `ecrire(x) : la variable contient ${depart}.`,
      {
        vars: [x(depart), yCard(null)],
        change: null,
        expr: { tokens: none() },
      },
    );
    r.bump("reads");
    r.print(`x = ${depart}`);

    r.push(
      "assign2",
      `Nouvelle affectation : on remplace le contenu de x par ${nouvelle}. L'ancienne valeur ${depart} est perdue.`,
      {
        vars: [x(nouvelle), yCard(null)],
        change: { name: "x", from: fmt(depart), to: fmt(nouvelle) },
        expr: { tokens: none() },
      },
    );
    r.bump("assignments");

    r.push(
      "read2",
      `ecrire(x) : x vaut maintenant ${nouvelle}.`,
      {
        vars: [x(nouvelle), yCard(null)],
        change: null,
        expr: { tokens: none() },
      },
    );
    r.bump("reads");
    r.print(`x = ${nouvelle}`);

    r.push(
      "assign3",
      `On évalue d'abord l'expression : x + 2 = ${nouvelle} + 2 = ${y}. Le résultat est stocké dans y.`,
      {
        vars: [x(nouvelle), yCard(y)],
        change: { name: "y", from: "∅", to: fmt(y) },
        expr: {
          tokens: [
            { text: "x", role: "operand", value: fmt(nouvelle), state: "active" },
            op("+"),
            { text: "2", role: "operand", value: "2", state: "active" },
          ],
          sub: `x + 2 = ${nouvelle} + 2 = ${y}`,
          note: "L'expression de droite est calculée avant le stockage.",
        },
      },
    );
    r.bump("assignments");

    r.push(
      "read3",
      `ecrire(y) : la variable y contient ${y}.`,
      {
        vars: [x(nouvelle), yCard(y)],
        change: null,
        expr: {
          tokens: [
            { text: "y", role: "operand", value: fmt(y), state: "done" },
          ],
          sub: `y = ${y}`,
          note: null,
        },
      },
    );
    r.bump("reads");
    r.print(`y = ${y}`);

    r.push(
      "assign4",
      `Encore une affectation : x reçoit y * 3 = ${y} * 3 = ${xFin}.`,
      {
        vars: [x(xFin), yCard(y)],
        change: { name: "x", from: fmt(nouvelle), to: fmt(xFin) },
        expr: {
          tokens: [
            { text: "y", role: "operand", value: fmt(y), state: "active" },
            op("*"),
            { text: "3", role: "operand", value: "3", state: "active" },
          ],
          sub: `y * 3 = ${y} * 3 = ${xFin}`,
          note: null,
        },
      },
    );
    r.bump("assignments");

    r.push(
      "read4",
      `ecrire(x) : x contient la dernière valeur affectée, ${xFin}.`,
      {
        vars: [x(xFin), yCard(y)],
        change: null,
        expr: {
          tokens: [{ text: "x", role: "operand", value: fmt(xFin), state: "done" }],
          sub: `x = ${xFin}`,
          note: null,
        },
      },
    );
    r.bump("reads");
    r.print(`x = ${xFin}`);

    r.push(
      "end",
      `Fin : chaque affectation remplace le contenu de la variable. x finit à ${xFin}, y reste à ${y}.`,
      {
        vars: [x(xFin), yCard(y)],
        change: null,
        expr: { tokens: none() },
      },
    );

    return r.frames;
  },
  code(input) {
    const { depart, nouvelle } = input;
    const y = nouvelle + 2;
    const xFin = y * 3;
    return {
      Pseudocode: [
        L("Début", "start"),
        L("// x et y sont déclarées mais sans valeur", "declare"),
        L(`x ← ${depart}          # initialisation`, "init"),
        L(`ecrire(x)        # ${depart}`, "read1"),
        L(`x ← ${nouvelle}          # nouvelle affectation`, "assign2"),
        L(`ecrire(x)        # ${nouvelle}`, "read2"),
        L(`y ← x + 2          # y reçoit ${y}`, "assign3"),
        L(`ecrire(y)        # ${y}`, "read3"),
        L(`x ← y * 3          # x devient ${xFin}`, "assign4"),
        L(`ecrire(x)        # ${xFin}`, "read4"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L("    // x et y sont déclarées mais sans valeur", "declare"),
        L(`    int x = ${depart};          // initialisation`, "init"),
        L(`    printf("%d\\n", x);         // ${depart}`, "read1"),
        L(`    x = ${nouvelle};            // affectation : l'ancienne valeur est perdue`, "assign2"),
        L(`    printf("%d\\n", x);         // ${nouvelle}`, "read2"),
        L(`    int y = x + 2;          // on calcule d'abord x + 2, on stocke ensuite`, "assign3"),
        L(`    printf("%d\\n", y);         // ${y}`, "read3"),
        L(`    x = y * 3;            // x prend une nouvelle valeur`, "assign4"),
        L(`    printf("%d\\n", x);         // ${xFin}`, "read4"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L("# x et y sont déclarées mais sans valeur", "declare"),
        L(`x = ${depart}          # initialisation`, "init"),
        L(`print(x)           # ${depart}`, "read1"),
        L(`x = ${nouvelle}            # affectation : l'ancienne valeur est perdue`, "assign2"),
        L(`print(x)           # ${nouvelle}`, "read2"),
        L(`y = x + 2          # y reçoit ${y}`, "assign3"),
        L(`print(y)           # ${y}`, "read3"),
        L(`x = y * 3          # x devient ${xFin}`, "assign4"),
        L(`print(x)           # ${xFin}`, "read4"),
      ],
      Java: javaMain([
        L("// x et y sont déclarées mais sans valeur", "declare"),
        L(`int x = ${depart};          // initialisation`, "init"),
        L(`System.out.println(x);         // ${depart}`, "read1"),
        L(`x = ${nouvelle};            // affectation : l'ancienne valeur est perdue`, "assign2"),
        L(`System.out.println(x);         // ${nouvelle}`, "read2"),
        L(`int y = x + 2;          // on calcule d'abord x + 2, on stocke ensuite`, "assign3"),
        L(`System.out.println(y);         // ${y}`, "read3"),
        L(`x = y * 3;            // x prend une nouvelle valeur`, "assign4"),
        L(`System.out.println(x);         // ${xFin}`, "read4"),
      ]),
      TypeScript: [
        L("// x et y sont déclarées mais sans valeur", "declare"),
        L(`let x: number = ${depart};          // initialisation`, "init"),
        L(`console.log(x);         // ${depart}`, "read1"),
        L(`x = ${nouvelle};            // affectation : l'ancienne valeur est perdue`, "assign2"),
        L(`console.log(x);         // ${nouvelle}`, "read2"),
        L(`let y: number = x + 2;          // y reçoit ${y}`, "assign3"),
        L(`console.log(y);         // ${y}`, "read3"),
        L(`x = y * 3;            // x devient ${xFin}`, "assign4"),
        L(`console.log(x);         // ${xFin}`, "read4"),
      ],
      JavaScript: [
        L("// x et y sont déclarées mais sans valeur", "declare"),
        L(`let x = ${depart};          // initialisation`, "init"),
        L(`console.log(x);         // ${depart}`, "read1"),
        L(`x = ${nouvelle};            // affectation : l'ancienne valeur est perdue`, "assign2"),
        L(`console.log(x);         // ${nouvelle}`, "read2"),
        L(`let y = x + 2;          // y reçoit ${y}`, "assign3"),
        L(`console.log(y);         // ${y}`, "read3"),
        L(`x = y * 3;            // x devient ${xFin}`, "assign4"),
        L(`console.log(x);         // ${xFin}`, "read4"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "valeurs de x",
};

/* ------------------------------------------------------------------ */
/* 4. Permuter des variables                                           */
/* ------------------------------------------------------------------ */

type PermMode = "2" | "3";

const PERM_MODES: PermMode[] = ["2", "3"];

interface PermutationInput {
  mode: PermMode;
  values: number[];
}

interface PermState {
  a: number | null;
  b: number | null;
  c: number | null;
  temp: number | null;
}

export const permuterDesVariables: Scenario<PermutationInput> = {
  id: "permuter-des-variables",
  lesson: 4,
  title: "Permuter des variables",
  category: "variables",
  objective:
    "Échanger les valeurs de deux variables fait perdre la première dès qu'on la réécrit : on la copie donc d'abord dans une variable temporaire. Le même principe s'étend à une rotation de trois variables, où chaque variable reçoit la valeur de la suivante.",
  fields: [
    {
      key: "mode",
      label: "Permutation",
      kind: "select",
      options: [
        { value: "2", label: "Échanger deux variables (a ↔ b)" },
        { value: "3", label: "Rotation de trois variables (a → b → c → a)" },
      ],
    },
    {
      key: "valeurs",
      label: "Valeurs initiales",
      kind: "text",
      placeholder: "4, 7, 2",
      help: "Deux valeurs pour l'échange, trois pour la rotation.",
    },
  ],
  defaults: { mode: "3", valeurs: "4, 7, 2" },
  validate(raw) {
    const mode = (PERM_MODES as string[]).includes(raw.mode ?? "")
      ? (raw.mode as PermMode)
      : "3";
    const list = parseNumberList(raw.valeurs ?? "", {
      label: "les valeurs initiales",
      integers: true,
      min: -999,
      max: 999,
      minCount: 2,
      maxCount: 3,
      unique: true,
    });
    if (!list.ok) return list;
    const want = mode === "3" ? 3 : 2;
    if (list.value.length !== want) {
      return err([
        `Le mode ${
          mode === "3" ? "« rotation de trois variables »" : "« échange de deux variables »"
        } attend ${want} valeurs, vous en avez saisi ${list.value.length}.`,
      ]);
    }
    return { ok: true, value: { mode, values: list.value } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { mode, values } = input;
    const three = mode === "3";
    const a = values[0];
    const b = values[1];
    const c = values[2] ?? 0;

    const make = (name: string, value: number | null): VarCard => ({
      name,
      type: "entier",
      value,
      initialized: value !== null,
    });

    const st: PermState = { a: null, b: null, c: null, temp: null };
    const at = (): VarCard[] =>
      three
        ? [make("a", st.a), make("b", st.b), make("c", st.c), make("temp", st.temp)]
        : [make("a", st.a), make("b", st.b), make("temp", st.temp)];

    r.push(
      "start",
      three
        ? "Objectif : faire tourner les valeurs de a, b et c — a reçoit b, b reçoit c, c reçoit a — sans en perdre aucune."
        : "Objectif : échanger les valeurs de a et b sans perdre l'une des deux.",
      { vars: at(), change: null, expr: null },
    );

    st.a = a;
    r.push("init-a", `Initialisation : a ← ${a}.`, {
      vars: at(),
      change: { name: "a", from: "∅", to: fmt(a) },
      expr: null,
    });
    r.bump("assignments");

    st.b = b;
    r.push("init-b", `Initialisation : b ← ${b}.`, {
      vars: at(),
      change: { name: "b", from: "∅", to: fmt(b) },
      expr: null,
    });
    r.bump("assignments");

    if (three) {
      st.c = c;
      r.push("init-c", `Initialisation : c ← ${c}.`, {
        vars: at(),
        change: { name: "c", from: "∅", to: fmt(c) },
        expr: null,
      });
      r.bump("assignments");
    }

    st.temp = st.a;
    r.push(
      "save",
      `temp ← a : on copie ${a} dans la variable temporaire. Sans cette copie, la valeur serait perdue à l'instruction suivante.`,
      { vars: at(), change: { name: "temp", from: "∅", to: fmt(a) }, expr: null },
    );
    r.bump("assignments");
    r.bump("reads");

    st.a = st.b;
    r.push(
      "move-a",
      `a ← b : a reçoit ${b}. L'ancienne valeur de a (${a}) n'est plus dans a — elle est gardée dans temp.`,
      { vars: at(), change: { name: "a", from: fmt(a), to: fmt(b) }, expr: null },
    );
    r.bump("assignments");
    r.bump("reads");

    if (three) {
      st.b = st.c;
      r.push("move-b", `b ← c : b reçoit ${c}.`, {
        vars: at(),
        change: { name: "b", from: fmt(b), to: fmt(c) },
        expr: null,
      });
      r.bump("assignments");
      r.bump("reads");

      st.c = st.temp;
      r.push(
        "move-c",
        `c ← temp : c récupère la valeur mise de côté (${a}). La rotation est terminée.`,
        { vars: at(), change: { name: "c", from: fmt(c), to: fmt(a) }, expr: null },
      );
      r.bump("assignments");
      r.bump("reads");
    } else {
      st.b = st.temp;
      r.push(
        "move-b",
        `b ← temp : b récupère la valeur mise de côté (${a}). L'échange est terminé.`,
        { vars: at(), change: { name: "b", from: fmt(b), to: fmt(a) }, expr: null },
      );
      r.bump("assignments");
      r.bump("reads");
    }

    r.print(`a = ${st.a}`);
    r.print(`b = ${st.b}`);
    if (three) r.print(`c = ${st.c}`);

    r.push(
      "read",
      `Affichage : a = ${st.a}, b = ${st.b}${three ? `, c = ${st.c}` : ""}.`,
      { vars: at(), change: null, expr: null },
    );
    r.bump("reads");

    r.push(
      "end",
      three
        ? `Fin : chaque variable a reçu la valeur de la suivante et c a récupéré celle de a — aucune valeur n'a été perdue grâce à temp.`
        : `Fin : a et b ont échangé leurs valeurs grâce à la variable temporaire temp.`,
      { vars: at(), change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { mode, values } = input;
    const three = mode === "3";
    const a = values[0];
    const b = values[1];
    const c = values[2] ?? 0;

    const pseudo = three
      ? [L("a ← b", "move-a"), L("b ← c", "move-b"), L("c ← temp", "move-c")]
      : [L("a ← b", "move-a"), L("b ← temp", "move-b")];
    const cLang = three
      ? [L("    a = b;", "move-a"), L("    b = c;", "move-b"), L("    c = temp;", "move-c")]
      : [L("    a = b;", "move-a"), L("    b = temp;", "move-b")];
    const py = three
      ? [L("a = b", "move-a"), L("b = c", "move-b"), L("c = temp", "move-c")]
      : [L("a = b", "move-a"), L("b = temp", "move-b")];
    const js = three
      ? [
          L("a = b;", "move-a"),
          L("b = c;", "move-b"),
          L("c = temp;", "move-c"),
        ]
      : [L("a = b;", "move-a"), L("b = temp;", "move-b")];
    const names = three ? ["a", "b", "c"] : ["a", "b"];
    const writes = names.map((n) => `    printf("%d\\n", ${n});`);
    const prints = names.map((n) => `print(${n})`);
    const ecrire = names.map((n) => `ecrire(${n})`);
    const jwrites = names.map((n) => `System.out.println(${n});`);
    const logs = names.map((n) => `console.log(${n});`);

    return {
      Pseudocode: [
        L("Début", "start"),
        L(`a ← ${a}`, "init-a"),
        L(`b ← ${b}`, "init-b"),
        ...(three ? [L(`c ← ${c}`, "init-c")] : []),
        L("temp ← a          # copie de sécurité", "save"),
        ...pseudo,
        ...ecrire.map((p) => L(p, "read")),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int a = ${a};`, "init-a"),
        L(`    int b = ${b};`, "init-b"),
        ...(three ? [L(`    int c = ${c};`, "init-c")] : []),
        L("    int temp = a;   // copie de sécurité", "save"),
        ...cLang,
        ...writes.map((w) => L(w, "read")),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`a = ${a}`, "init-a"),
        L(`b = ${b}`, "init-b"),
        ...(three ? [L(`c = ${c}`, "init-c")] : []),
        L("temp = a          # copie de sécurité", "save"),
        ...py,
        ...prints.map((p) => L(p, "read")),
      ],
      Java: javaMain([
        L(`int a = ${a};`, "init-a"),
        L(`int b = ${b};`, "init-b"),
        ...(three ? [L(`int c = ${c};`, "init-c")] : []),
        L("int temp = a;   // copie de sécurité", "save"),
        ...cLang.map((l) => L(l.text.trim(), ...(l.keys ?? []))),
        ...jwrites.map((w) => L(w, "read")),
      ]),
      TypeScript: [
        L(`let a: number = ${a};`, "init-a"),
        L(`let b: number = ${b};`, "init-b"),
        ...(three ? [L(`let c: number = ${c};`, "init-c")] : []),
        L("let temp: number = a;   // copie de sécurité", "save"),
        ...js,
        ...logs.map((l) => L(l, "read")),
      ],
      JavaScript: [
        L(`let a = ${a};`, "init-a"),
        L(`let b = ${b};`, "init-b"),
        ...(three ? [L(`let c = ${c};`, "init-c")] : []),
        L("let temp = a;   // copie de sécurité", "save"),
        ...js,
        ...logs.map((l) => L(l, "read")),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "valeurs de a, b, c",
};

/* ------------------------------------------------------------------ */
/* 5. Convertir un type (casting)                                      */
/* ------------------------------------------------------------------ */

type CastSense = "reel-vers-entier" | "entier-vers-reel";

const CAST_SENSES: CastSense[] = ["reel-vers-entier", "entier-vers-reel"];

interface CastingInput {
  sens: CastSense;
  value: number;
}

export const casterUneValeur: Scenario<CastingInput> = {
  id: "casting",
  lesson: 5,
  title: "Convertir un type (casting)",
  category: "variables",
  objective:
    "Un casting convertit une valeur d'un type vers un autre. Le passage d'un entier à un réel (élargissement) conserve toujours la valeur ; le passage d'un réel à un entier (réduction) supprime la partie décimale : c'est une troncature, pas un arrondi.",
  fields: [
    {
      key: "sens",
      label: "Sens de la conversion",
      kind: "select",
      options: [
        {
          value: "reel-vers-entier",
          label: "réel → entier : (int) — tronque la décimale",
        },
        {
          value: "entier-vers-reel",
          label: "entier → réel : (double) — élargit sans perte",
        },
      ],
    },
    {
      key: "valeur",
      label: "Valeur à convertir",
      kind: "text",
      placeholder: "3.7",
      help: "Un entier pour élargir, un nombre décimal pour tronquer.",
    },
  ],
  defaults: { sens: "reel-vers-entier", valeur: "3.7" },
  validate(raw) {
    const sens = (CAST_SENSES as string[]).includes(raw.sens ?? "")
      ? (raw.sens as CastSense)
      : "reel-vers-entier";
    const value = parseNumber(raw.valeur ?? "", {
      label: "la valeur à convertir",
      integers: sens === "entier-vers-reel",
      min: -9999,
      max: 9999,
    });
    if (!value.ok) return value;
    return { ok: true, value: { sens, value: value.value } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { sens, value } = input;
    const toInt = sens === "reel-vers-entier";
    const srcType = toInt ? "réel" : "entier";
    const dstType = toInt ? "entier" : "réel";
    const castOp = toInt ? "(int)" : "(double)";

    // Un réel entier s'affiche toujours avec sa virgule (5 → 5.0).
    const reelText = (n: number): string =>
      Number.isInteger(n) ? `${n}.0` : fmt(n);
    const srcText = toInt ? reelText(value) : fmt(value);
    const truncated = toInt && !Number.isInteger(value);
    const result = toInt ? Math.trunc(value) : value;
    const dstText = toInt ? fmt(result) : reelText(result);

    const src: VarCard = { name: "x", type: srcType, value: null, initialized: false };
    const srcFilled: VarCard = { name: "x", type: srcType, value, initialized: true };
    const dst: VarCard = { name: "y", type: dstType, value: null, initialized: false };
    const dstFilled: VarCard = {
      name: "y",
      type: dstType,
      value: result,
      initialized: true,
    };

    const castExplain = toInt
      ? truncated
        ? `Conversion ${castOp} : ${srcText} → ${dstText}. On supprime la partie décimale : c'est une troncature, pas un arrondi.`
        : `Conversion ${castOp} : ${srcText} → ${dstText}. Ce réel n'a pas de partie décimale : la conversion ne change rien.`
      : `Conversion ${castOp} : ${srcText} → ${dstText}. L'élargissement est toujours sûr : la valeur ne change pas, seul le type change.`;

    const castNote = toInt
      ? truncated
        ? "La décimale est perdue : elle n'est pas reportée dans l'entier."
        : "Rien à tronquer."
      : "Rien n'est perdu : l'entier tient toujours dans le réel.";

    const tokensIdle: ExprToken[] = [
      { text: castOp, role: "operator" },
      { text: srcText, role: "operand", value: srcText, state: "active" },
    ];
    const tokensDone: ExprToken[] = [
      { text: castOp, role: "operator" },
      { text: srcText, role: "operand", value: srcText, state: "done" },
    ];

    r.push(
      "start",
      `Objectif : convertir ${srcText} de ${srcType} en ${dstType} à l'aide du casting ${castOp}.`,
      { vars: [src, dst], change: null, expr: null },
    );

    r.push("init-x", `Initialisation : x ← ${srcText}, de type ${srcType}.`, {
      vars: [srcFilled, dst],
      change: { name: "x", from: "∅", to: srcText },
      expr: null,
    });
    r.bump("assignments");

    r.push("cast", castExplain, {
      vars: [srcFilled, dst],
      change: null,
      expr: {
        tokens: tokensIdle,
        sub: `${srcText} → ${dstText}`,
        note: castNote,
      },
    });
    r.bump("reads");

    r.push("assign", `Affectation : y reçoit ${dstText}. x n'a pas été modifié.`, {
      vars: [srcFilled, dstFilled],
      change: { name: "y", from: "∅", to: dstText },
      expr: { tokens: tokensDone, sub: `y ← ${dstText}`, note: null },
    });
    r.bump("assignments");

    r.print(`y = ${dstText}`);

    r.push(
      "end",
      `Fin : x vaut toujours ${srcText} (type ${srcType}) et y vaut ${dstText} (type ${dstType}). Le casting a créé une nouvelle valeur sans changer l'original.`,
      { vars: [srcFilled, dstFilled], change: null, expr: { tokens: [] } },
    );

    return r.frames;
  },
  code(input) {
    const { sens, value } = input;
    const toInt = sens === "reel-vers-entier";
    const srcType = toInt ? "réel" : "entier";
    const castOp = toInt ? "(int)" : "(double)";
    const srcC = toInt ? "double" : "int";
    const dstC = toInt ? "int" : "double";
    const reelText = (n: number): string =>
      Number.isInteger(n) ? `${n}.0` : fmt(n);
    const srcText = toInt ? reelText(value) : fmt(value);
    const result = toInt ? Math.trunc(value) : value;
    const dstText = toInt ? fmt(result) : reelText(result);
    const note = `${srcText} → ${dstText}`;

    const castLine = toInt
      ? `y = int(x)      # ${note}`
      : `y = float(x)    # ${note}`;
    const jsCast = toInt
      ? `let y = Math.trunc(x);   // ${note}`
      : `let y = x;               // ${note} : JS ne distingue pas entier et réel`;

    return {
      Pseudocode: [
        L("Début", "start"),
        L(`x ← ${srcText}        # ${srcType}`, "init-x"),
        L(`y ← ${castOp} x    # ${note}`, "cast", "assign"),
        L("ecrire(y)", "read"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    ${srcC} x = ${srcText};   // ${srcType}`, "init-x"),
        L(`    ${dstC} y = ${castOp} x;   // ${note}`, "cast", "assign"),
        L(toInt ? '    printf("%d\\n", y);' : '    printf("%.1f\\n", y);', "read"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`x = ${srcText}      # ${srcType}`, "init-x"),
        L(castLine, "cast", "assign"),
        L("print(y)", "read"),
      ],
      Java: javaMain([
        L(`${srcC} x = ${srcText};   // ${srcType}`, "init-x"),
        L(`${dstC} y = ${castOp} x;   // ${note}`, "cast", "assign"),
        L("System.out.println(y);", "read"),
      ]),
      TypeScript: [
        L(`let x: number = ${srcText};   // ${srcType}`, "init-x"),
        L(
          toInt
            ? `let y: number = Math.trunc(x);   // ${note}`
            : `let y: number = x;               // ${note}`,
          "cast",
          "assign",
        ),
        L("console.log(y);", "read"),
      ],
      JavaScript: [
        L(`let x = ${srcText};   // ${srcType}`, "init-x"),
        L(jsCast, "cast", "assign"),
        L("console.log(y);", "read"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "valeur à convertir",
};

/* ------------------------------------------------------------------ */
/* 6. Évaluer une expression                                           */
/* ------------------------------------------------------------------ */

interface ExpressionInput {
  a: number;
  b: number;
  c: number;
}

export const evaluerUneExpression: Scenario<ExpressionInput> = {
  id: "evaluer-une-expression",
  lesson: 6,
  title: "Évaluer une expression",
  category: "variables",
  objective:
    "Évaluer une expression, c'est calculer sa valeur en suivant les priorités opératoires (* avant +). Chaque opérande est lu dans sa variable, l'opération intermédiaire est calculée, puis le résultat final est affecté à une variable.",
  fields: [
    { key: "a", label: "Valeur de a", kind: "text", placeholder: "3" },
    { key: "b", label: "Valeur de b", kind: "text", placeholder: "4" },
    { key: "c", label: "Valeur de c", kind: "text", placeholder: "2" },
  ],
  defaults: { a: "3", b: "4", c: "2" },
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
    const c = parseNumber(raw.c ?? "", {
      label: "la valeur de c",
      integers: true,
      min: -99,
      max: 99,
    });
    if (!c.ok) return c;
    return { ok: true, value: { a: a.value, b: b.value, c: c.value } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { a, b, c } = input;
    const mul = b * c;
    const sum = a + mul;

    const card = (name: string, value: number | null): VarCard => ({
      name,
      type: "entier",
      value,
      initialized: value !== null,
    });

    const base = (): VarCard[] => [card("a", null), card("b", null), card("c", null)];
    const inited = (): VarCard[] => [card("a", a), card("b", b), card("c", c)];
    const finalVars = (result: number | null): VarCard[] => [
      card("a", a),
      card("b", b),
      card("c", c),
      card("resultat", result),
    ];

    const op = (text: string): ExprToken => ({ text, role: "operator" });

    r.push(
      "declare",
      "a, b et c sont déclarées mais sans valeur : on ne peut pas encore calculer l'expression.",
      { vars: base(), change: null, expr: { tokens: [] } },
    );

    r.push(
      "init-a",
      `Initialisation de a : a ← ${a}.`,
      {
        vars: [card("a", a), card("b", null), card("c", null)],
        change: { name: "a", from: "∅", to: fmt(a) },
        expr: { tokens: [] },
      },
    );
    r.bump("assignments");

    r.push(
      "init-b",
      `Initialisation de b : b ← ${b}.`,
      {
        vars: [card("a", a), card("b", b), card("c", null)],
        change: { name: "b", from: "∅", to: fmt(b) },
        expr: { tokens: [] },
      },
    );
    r.bump("assignments");

    r.push(
      "init-c",
      `Initialisation de c : c ← ${c}. Les trois opérandes sont prêtes.`,
      {
        vars: [card("a", a), card("b", b), card("c", c)],
        change: { name: "c", from: "∅", to: fmt(c) },
        expr: { tokens: [] },
      },
    );
    r.bump("assignments");

    r.push(
      "compute",
      `Expression à évaluer : a + b * c. Rappel : la multiplication (*) a la priorité sur l'addition (+).`,
      {
        vars: inited(),
        change: null,
        expr: {
          tokens: [
            { text: "a", role: "operand", value: fmt(a), state: "idle" },
            op("+"),
            { text: "b", role: "operand", value: fmt(b), state: "idle" },
            op("*"),
            { text: "c", role: "operand", value: fmt(c), state: "idle" },
          ],
          sub: null,
          note: "On commence par b * c (priorité de *).",
        },
      },
    );

    r.push(
      "mul",
      `Première opération (prioritaire) : b * c = ${b} * ${c} = ${mul}.`,
      {
        vars: inited(),
        change: null,
        expr: {
          tokens: [
            { text: "a", role: "operand", value: fmt(a), state: "idle" },
            op("+"),
            { text: "b", role: "operand", value: fmt(b), state: "active" },
            op("*"),
            { text: "c", role: "operand", value: fmt(c), state: "active" },
          ],
          sub: `b * c = ${b} * ${c} = ${mul}`,
          note: "Résultat intermédiaire : " + mul,
        },
      },
    );

    r.push(
      "add",
      `Seconde opération : a + ${mul} = ${a} + ${mul} = ${sum}.`,
      {
        vars: inited(),
        change: null,
        expr: {
          tokens: [
            { text: "a", role: "operand", value: fmt(a), state: "active" },
            op("+"),
            { text: "b * c", role: "operand", value: fmt(mul), state: "done" },
          ],
          sub: `a + ${mul} = ${a} + ${mul} = ${sum}`,
          note: "Priorité respectée : la multiplication a été faite d'abord.",
        },
      },
    );

    r.push(
      "assign",
      `Affectation : la variable resultat reçoit ${sum}.`,
      {
        vars: finalVars(sum),
        change: { name: "resultat", from: "∅", to: fmt(sum) },
        expr: {
          tokens: [
            { text: "a", role: "operand", value: fmt(a), state: "done" },
            op("+"),
            { text: "b * c", role: "operand", value: fmt(mul), state: "done" },
            op("="),
            { text: fmt(sum), role: "operand", value: fmt(sum), state: "done" },
          ],
          sub: `resultat ← ${sum}`,
          note: null,
        },
      },
    );
    r.bump("assignments");

    r.push(
      "read",
      `ecrire(resultat) : le résultat du calcul est ${sum}.`,
      {
        vars: finalVars(sum),
        change: null,
        expr: {
          tokens: [
            { text: "resultat", role: "operand", value: fmt(sum), state: "done" },
          ],
          sub: `resultat = ${sum}`,
          note: null,
        },
      },
    );
    r.bump("reads");
    r.print(`resultat = ${sum}`);

    r.push(
      "end",
      `Fin : l'expression a été évaluée en deux opérations (priorité de *), le résultat ${sum} est stocké dans resultat.`,
      {
        vars: finalVars(sum),
        change: null,
        expr: { tokens: [] },
      },
    );

    return r.frames;
  },
  code(input) {
    const { a, b, c } = input;
    const sum = a + b * c;
    return {
      Pseudocode: [
        L("Début", "start"),
        L("// a, b et c sont déclarées mais sans valeur", "declare"),
        L(`a ← ${a}`, "init-a"),
        L(`b ← ${b}`, "init-b"),
        L(`c ← ${c}`, "init-c"),
        L(`resultat ← a + b * c   # = ${a} + ${b} * ${c} = ${sum}`, "compute", "mul", "add", "assign"),
        L("ecrire(resultat)", "read"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L("    // a, b et c sont déclarées mais sans valeur", "declare"),
        L(`    int a = ${a};`, "init-a"),
        L(`    int b = ${b};`, "init-b"),
        L(`    int c = ${c};`, "init-c"),
        L(`    int resultat = a + b * c; // * avant + : ${a} + ${b} * ${c} = ${sum}`, "compute", "mul", "add", "assign"),
        L('    printf("%d\\n", resultat);', "read"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L("# a, b et c sont déclarées mais sans valeur", "declare"),
        L(`a = ${a}`, "init-a"),
        L(`b = ${b}`, "init-b"),
        L(`c = ${c}`, "init-c"),
        L(`resultat = a + b * c   # * avant + : ${a} + ${b} * ${c} = ${sum}`, "compute", "mul", "add", "assign"),
        L("print(resultat)", "read"),
      ],
      Java: javaMain([
        L("// a, b et c sont déclarées mais sans valeur", "declare"),
        L(`int a = ${a};`, "init-a"),
        L(`int b = ${b};`, "init-b"),
        L(`int c = ${c};`, "init-c"),
        L(`int resultat = a + b * c; // * avant + : ${a} + ${b} * ${c} = ${sum}`, "compute", "mul", "add", "assign"),
        L("System.out.println(resultat);", "read"),
      ]),
      TypeScript: [
        L("// a, b et c sont déclarées mais sans valeur", "declare"),
        L(`let a: number = ${a};`, "init-a"),
        L(`let b: number = ${b};`, "init-b"),
        L(`let c: number = ${c};`, "init-c"),
        L(`let resultat: number = a + b * c;   // * avant + : ${a} + ${b} * ${c} = ${sum}`, "compute", "mul", "add", "assign"),
        L("console.log(resultat);", "read"),
      ],
      JavaScript: [
        L("// a, b et c sont déclarées mais sans valeur", "declare"),
        L(`let a = ${a};`, "init-a"),
        L(`let b = ${b};`, "init-b"),
        L(`let c = ${c};`, "init-c"),
        L(`let resultat = a + b * c;   // * avant + : ${a} + ${b} * ${c} = ${sum}`, "compute", "mul", "add", "assign"),
        L("console.log(resultat);", "read"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "valeurs de a, b, c",
};
