import { parseNumberList } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type { CellsFrame } from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type Scenario } from "./types";

type Ordre = "croissant" | "decroissant";

interface TriInput {
  values: number[];
  ordre: Ordre;
}

const triField = {
  key: "valeurs",
  label: "Valeurs à trier (séparées par des virgules)",
  kind: "text" as const,
  placeholder: "8, 3, 6, 1, 5",
  help: "3 à 12 entiers positifs (1 à 99).",
};

const ordreField = {
  key: "ordre",
  label: "Ordre du tri",
  kind: "select" as const,
  options: [
    { value: "croissant", label: "Croissant (du plus petit au plus grand)" },
    { value: "decroissant", label: "Décroissant (du plus grand au plus petit)" },
  ],
};

const parseTri = (raw: Record<string, string>) => {
  const list = parseNumberList(raw.valeurs ?? "", {
    label: "les valeurs à trier",
    integers: true,
    min: 1,
    max: 99,
    minCount: 3,
    maxCount: 12,
  });
  if (!list.ok) return list;
  const ordre: Ordre = raw.ordre === "decroissant" ? "decroissant" : "croissant";
  return { ok: true as const, value: { values: list.value, ordre } };
};

const base = (values: number[], ordre: Ordre): FrameContent<CellsFrame> => ({
  values: [...values],
  display: "bars",
  ascending: ordre === "croissant",
  active: null,
  compared: null,
  swapped: null,
  visited: [],
  sorted: [],
  discarded: [],
  target: null,
  bounds: null,
  found: null,
  status: "run",
  aux: [],
});

const ordreTexte = (o: Ordre) => (o === "croissant" ? "croissant" : "décroissant");
const opTexte = (o: Ordre) => (o === "croissant" ? ">" : "<");
/** vrai si a et b sont dans le mauvais sens par rapport à l'ordre demandé */
const malOrdre = (a: number, b: number, o: Ordre) =>
  o === "croissant" ? a > b : a < b;

/* ------------------------------------------------------------------ */
/* 53. Tri à bulles                                                    */
/* ------------------------------------------------------------------ */

export const triABulles: Scenario<TriInput> = {
  id: "tri-a-bulles",
  lesson: 53,
  title: "Trier avec le tri à bulles",
  category: "tri",
  objective:
    "Le tri à bulles compare chaque paire de voisins et les échange s'ils sont dans le mauvais sens. Après chaque passage, le plus grand élément de la zone non triée « remonte » en fin de tableau.",
  fields: [triField, ordreField],
  defaults: { valeurs: "8, 3, 6, 1, 5", ordre: "croissant" },
  validate: parseTri,
  generate(input) {
    const r = recorder<CellsFrame>("cells");
    const { values, ordre } = input;
    const T = [...values];
    const n = T.length;
    const sorted: number[] = [];
    const auxPass = (passe: number) => [{ name: "passe", value: String(passe) }];
    const ordreAffiche = ordreTexte(ordre);
    const op = opTexte(ordre);

    r.push(
      "start",
      `Objectif : trier les ${n} valeurs en ordre ${ordreAffiche}. Le tri à bulles compare deux voisins et les échange s'ils sont dans le mauvais sens.`,
      { ...base(T, ordre), aux: [] },
    );

    r.push(
      "init-n",
      `n ← longueur(T) = ${n}. On connaît la taille du tableau.`,
      { ...base(T, ordre), aux: [{ name: "n", value: String(n) }] },
    );
    r.bump("assignments");

    for (let i = 0; i <= n - 2; i++) {
      r.push(
        "outer",
        `Passage ${i + 1} : on compare les voisins de la position 0 à ${n - 2 - i}.`,
        {
          ...base(T, ordre),
          sorted: [...sorted],
          aux: [
            { name: "n", value: String(n) },
            ...auxPass(i + 1),
          ],
        },
      );
      r.bump("iterations");

      let echanges = 0;
      for (let j = 0; j <= n - 2 - i; j++) {
        r.push(
          "inner",
          `j ← ${j} : on regarde la paire de voisins (${j}, ${j + 1}).`,
          {
            ...base(T, ordre),
            sorted: [...sorted],
            aux: [
              { name: "n", value: String(n) },
              { name: "j", value: String(j) },
              ...auxPass(i + 1),
            ],
          },
        );

        const a = T[j];
        const b = T[j + 1];
        const doitEchanger = malOrdre(a, b, ordre);
        r.push(
          "compare",
          doitEchanger
            ? `Comparaison de ${a} et ${b} : ${a} ${op} ${b} → ils sont dans le mauvais sens, il faut échanger.`
            : `Comparaison de ${a} et ${b} : ${a} ${op} ${b} est faux → les voisins sont déjà dans le bon ordre.`,
          {
            ...base(T, ordre),
            compared: [j, j + 1],
            sorted: [...sorted],
            aux: [
              { name: "n", value: String(n) },
              { name: "j", value: String(j) },
              ...auxPass(i + 1),
            ],
          },
        );
        r.bump("comparisons");

        if (doitEchanger) {
          const avant = `${a} puis ${b}`;
          [T[j], T[j + 1]] = [T[j + 1], T[j]];
          echanges += 1;
          r.push(
            "swap",
            `Échange des voisins : ${avant} devient ${T[j]} puis ${T[j + 1]}.`,
            {
              ...base(T, ordre),
              swapped: [j, j + 1],
              sorted: [...sorted],
              aux: [
                { name: "n", value: String(n) },
                { name: "j", value: String(j) },
                ...auxPass(i + 1),
              ],
            },
          );
          r.bump("swaps");
          r.bump("assignments", 3);
        } else {
          r.push(
            "compare",
            `Aucun échange : ${a} et ${b} sont déjà en ordre ${ordreAffiche}.`,
            {
              ...base(T, ordre),
              compared: [j, j + 1],
              sorted: [...sorted],
              aux: [
                { name: "n", value: String(n) },
                { name: "j", value: String(j) },
                ...auxPass(i + 1),
              ],
            },
          );
        }
      }

      sorted.push(n - 1 - i);
      r.push(
        "pass-end",
        `Fin du passage ${i + 1} (${echanges} échange(s)) : la valeur ${T[n - 1 - i]} est à sa place définitive en ${n - 1 - i}.`,
        {
          ...base(T, ordre),
          sorted: [...sorted],
          aux: [{ name: "n", value: String(n) }, ...auxPass(i + 1)],
        },
      );
    }

    sorted.push(0);
    const fini = T.map((_, k) => k);
    r.push(
      "done",
      `Le tableau est trié en ordre ${ordreAffiche} : ${T.join(", ")}.`,
      {
        ...base(T, ordre),
        sorted: fini,
        status: "done",
        aux: [{ name: "n", value: String(n) }],
      },
    );

    return r.frames;
  },
  code(input) {
    const { values, ordre } = input;
    const arr = values.join(", ");
    const op = opTexte(ordre);
    const sens = ordreTexte(ordre);
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${arr}]`, "start"),
        L("n ← longueur(T)", "init-n"),
        L("pour i de 0 à n-2 faire", "outer"),
        L("  pour j de 0 à n-2-i faire", "inner"),
        L(`  si T[j] ${op} T[j+1] alors   # voisins dans le mauvais sens`, "compare"),
        L("    temp ← T[j]           # échange en 3 affectations", "swap"),
        L("    T[j] ← T[j+1]", "swap"),
        L("    T[j+1] ← temp", "swap"),
        L("  fin si", "compare"),
        L("  fin pour", "inner-end"),
        L("fin pour", "pass-end"),
        L("Fin", "done"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${arr}};   // valeurs à trier en ordre ${sens}`, "start"),
        L(`    int n = ${values.length};`, "init-n"),
        L("    for (int i = 0; i <= n - 2; i++) {       // passage i", "outer"),
        L("        for (int j = 0; j <= n - 2 - i; j++) {  // voisins (j, j+1)", "inner"),
        L(`            if (T[j] ${op} T[j+1]) {        // dans le mauvais sens ?`, "compare"),
        L("                int temp = T[j];           // échange en 3 affectations", "swap"),
        L("                T[j] = T[j+1];", "swap"),
        L("                T[j+1] = temp;", "swap"),
        L("            }", "compare"),
        L("        }", "inner-end"),
        L("    }", "pass-end"),
        L("    return 0;", "done"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${arr}]   # valeurs à trier en ordre ${sens}`, "start"),
        L("n = len(T)", "init-n"),
        L("for i in range(n - 1):                  # passage i", "outer"),
        L("    for j in range(n - 1 - i):          # voisins (j, j+1)", "inner"),
        L(`        if T[j] ${op} T[j + 1]:         # dans le mauvais sens ?`, "compare"),
        L("            temp = T[j]                 # échange en 3 affectations", "swap"),
        L("            T[j] = T[j + 1]", "swap"),
        L("            T[j + 1] = temp", "swap"),
      ],
      Java: javaMain([
        L(`int[] T = {${arr}};   // valeurs à trier en ordre ${sens}`, "start"),
        L("int n = T.length;", "init-n"),
        L("for (int i = 0; i <= n - 2; i++) {       // passage i", "outer"),
        L("    for (int j = 0; j <= n - 2 - i; j++) {  // voisins (j, j+1)", "inner"),
        L(`        if (T[j] ${op} T[j+1]) {        // dans le mauvais sens ?`, "compare"),
        L("            int temp = T[j];           // échange en 3 affectations", "swap"),
        L("            T[j] = T[j+1];", "swap"),
        L("            T[j+1] = temp;", "swap"),
        L("        }", "compare"),
        L("    }", "inner-end"),
        L("}", "pass-end"),
      ]),
      TypeScript: [
        L(`const T: number[] = [${arr}];   // valeurs à trier en ordre ${sens}`, "start"),
        L("const n: number = T.length;", "init-n"),
        L("for (let i: number = 0; i <= n - 2; i++) {       // passage i", "outer"),
        L("  for (let j: number = 0; j <= n - 2 - i; j++) {  // voisins (j, j+1)", "inner"),
        L(`    if (T[j] ${op} T[j+1]) {        // dans le mauvais sens ?`, "compare"),
        L("      const temp: number = T[j];           // échange en 3 affectations", "swap"),
        L("      T[j] = T[j+1];", "swap"),
        L("      T[j+1] = temp;", "swap"),
        L("    }", "compare"),
        L("  }", "inner-end"),
        L("}", "pass-end"),
      ],
      JavaScript: [
        L(`const T = [${arr}];   // valeurs à trier en ordre ${sens}`, "start"),
        L("const n = T.length;", "init-n"),
        L("for (let i = 0; i <= n - 2; i++) {       // passage i", "outer"),
        L("  for (let j = 0; j <= n - 2 - i; j++) {  // voisins (j, j+1)", "inner"),
        L(`    if (T[j] ${op} T[j+1]) {        // dans le mauvais sens ?`, "compare"),
        L("      const temp = T[j];           // échange en 3 affectations", "swap"),
        L("      T[j] = T[j+1];", "swap"),
        L("      T[j+1] = temp;", "swap"),
        L("    }", "compare"),
        L("  }", "inner-end"),
        L("}", "pass-end"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "swaps", "assignments"],
  inputHint: "valeurs et ordre",
};

/* ------------------------------------------------------------------ */
/* 54. Tri par sélection                                               */
/* ------------------------------------------------------------------ */

export const triParSelection: Scenario<TriInput> = {
  id: "tri-par-selection",
  lesson: 54,
  title: "Trier par sélection",
  category: "tri",
  objective:
    "Le tri par sélection parcourt la partie non triée pour trouver le plus petit élément, puis le place à la bonne position. Chaque passe fixe exactement une valeur définitivement.",
  fields: [triField, ordreField],
  defaults: { valeurs: "8, 3, 6, 1, 5", ordre: "croissant" },
  validate: parseTri,
  generate(input) {
    const r = recorder<CellsFrame>("cells");
    const { values, ordre } = input;
    const T = [...values];
    const n = T.length;
    const sorted: number[] = [];
    const opInverse = ordre === "croissant" ? "<" : ">";
    const sens = ordreTexte(ordre);

    const auxDe = (i: number, min: number, j?: number) => {
      const a = [
        { name: "i", value: String(i) },
        { name: "min", value: String(min) },
      ];
      if (j !== undefined) a.push({ name: "j", value: String(j) });
      return a;
    };

    r.push(
      "start",
      `Objectif : trier en ordre ${sens} en recherchant à chaque passe le meilleur élément de la zone non triée.`,
      { ...base(T, ordre), aux: [] },
    );

    r.push(
      "init-n",
      `n ← longueur(T) = ${n}.`,
      { ...base(T, ordre), aux: [{ name: "n", value: String(n) }] },
    );
    r.bump("assignments");

    for (let i = 0; i <= n - 2; i++) {
      r.push(
        "outer",
        `Passe ${i + 1} : la zone non triée va de ${i} à ${n - 1}. On y cherche le meilleur élément.`,
        {
          ...base(T, ordre),
          sorted: [...sorted],
          aux: auxDe(i, i),
        },
      );
      r.bump("iterations");

      let min = i;
      r.push(
        "init-min",
        `min ← ${i} : on suppose que la case ${i} contient le meilleur élément.`,
        {
          ...base(T, ordre),
          active: i,
          sorted: [...sorted],
          aux: auxDe(i, min),
        },
      );
      r.bump("assignments");

      for (let j = i + 1; j <= n - 1; j++) {
        r.push(
          "inner",
          `j ← ${j} : on examine la case ${j}.`,
          {
            ...base(T, ordre),
            sorted: [...sorted],
            aux: auxDe(i, min, j),
          },
        );

        const a = T[j];
        const b = T[min];
        const meilleur = malOrdre(a, b, ordre);
        r.push(
          "compare",
          meilleur
            ? `Comparaison : ${a} est meilleur que ${b} (${opInverse}), donc min ← ${j}.`
            : `Comparaison : ${a} n'est pas meilleur que ${b} : min reste à ${min}.`,
          {
            ...base(T, ordre),
            compared: [min, j],
            sorted: [...sorted],
            aux: auxDe(i, min, j),
          },
        );
        r.bump("comparisons");

        if (meilleur) {
          min = j;
          r.push(
            "update-min",
            `Nouveau meilleur candidat : min ← ${min} (valeur ${T[min]}).`,
            {
              ...base(T, ordre),
              active: min,
              compared: [i, min],
              sorted: [...sorted],
              aux: auxDe(i, min, j),
            },
          );
          r.bump("assignments");
        }
      }

      if (min !== i) {
        r.push(
          "check-swap",
          `Le meilleur élément est en ${min} (valeur ${T[min]}). Il doit rejoindre la position ${i}.`,
          {
            ...base(T, ordre),
            active: min,
            sorted: [...sorted],
            aux: auxDe(i, min),
          },
        );

        const avant = `T[${i}] = ${T[i]} et T[${min}] = ${T[min]}`;
        [T[i], T[min]] = [T[min], T[i]];
        sorted.push(i);
        r.push(
          "swap",
          `Échange : ${avant} devient T[${i}] = ${T[i]} et T[${min}] = ${T[min]}.`,
          {
            ...base(T, ordre),
            swapped: [i, min],
            sorted: [...sorted],
            aux: auxDe(i, min),
          },
        );
        r.bump("swaps");
        r.bump("assignments", 3);
      } else {
        sorted.push(i);
        r.push(
          "no-swap",
          `Le meilleur élément est déjà en position ${i} : aucun échange nécessaire.`,
          {
            ...base(T, ordre),
            active: i,
            sorted: [...sorted],
            aux: auxDe(i, min),
          },
        );
      }
    }

    sorted.push(n - 1);
    r.push(
      "done",
      `Le tableau est trié en ordre ${sens} : ${T.join(", ")}.`,
      {
        ...base(T, ordre),
        sorted: T.map((_, k) => k),
        status: "done",
        aux: [{ name: "n", value: String(n) }],
      },
    );

    return r.frames;
  },
  code(input) {
    const { values, ordre } = input;
    const arr = values.join(", ");
    const opInverse = ordre === "croissant" ? "<" : ">";
    const sens = ordreTexte(ordre);
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${arr}]`, "start"),
        L("n ← longueur(T)", "init-n"),
        L("pour i de 0 à n-2 faire", "outer"),
        L("  min ← i", "init-min"),
        L("  pour j de i+1 à n-1 faire", "inner"),
        L(`  si T[j] ${opInverse} T[min] alors`, "compare"),
        L("    min ← j          # nouveau meilleur candidat", "update-min"),
        L("  fin si", "compare"),
        L("  fin pour", "inner-end"),
        L("  si min ≠ i alors", "check-swap", "no-swap"),
        L("    temp ← T[i]     # échange en 3 affectations", "swap"),
        L("    T[i] ← T[min]", "swap"),
        L("    T[min] ← temp", "swap"),
        L("  fin si", "check-swap", "no-swap"),
        L("fin pour", "outer"),
        L("Fin", "done"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${arr}};   // valeurs à trier en ordre ${sens}`, "start"),
        L("    int n = sizeof(T) / sizeof(T[0]);", "init-n"),
        L("    for (int i = 0; i <= n - 2; i++) {     // passe i", "outer"),
        L("        int min = i;                     // meilleur candidat", "init-min"),
        L("        for (int j = i + 1; j <= n - 1; j++) {", "inner"),
        L(`            if (T[j] ${opInverse} T[min]) {   // meilleur candidat ?`, "compare"),
        L("                min = j;                 // nouveau meilleur candidat", "update-min"),
        L("            }", "compare"),
        L("        }", "inner-end"),
        L("        if (min != i) {                 // le minimum n'est pas à sa place", "check-swap", "no-swap"),
        L("            int temp = T[i];             // échange en 3 affectations", "swap"),
        L("            T[i] = T[min];", "swap"),
        L("            T[min] = temp;", "swap"),
        L("        }", "check-swap", "no-swap"),
        L("    }", "outer"),
        L("    return 0;", "done"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${arr}]   # valeurs à trier en ordre ${sens}`, "start"),
        L("n = len(T)", "init-n"),
        L("for i in range(n - 1):                  # passe i", "outer"),
        L("    min = i                             # meilleur candidat", "init-min"),
        L("    for j in range(i + 1, n):", "inner"),
        L(`        if T[j] ${opInverse} T[min]:       # meilleur candidat ?`, "compare"),
        L("            min = j                     # nouveau meilleur candidat", "update-min"),
        L("    if min != i:                        # le minimum n'est pas à sa place", "check-swap", "no-swap"),
        L("        temp = T[i]                     # échange en 3 affectations", "swap"),
        L("        T[i] = T[min]", "swap"),
        L("        T[min] = temp", "swap"),
      ],
      Java: javaMain([
        L(`int[] T = {${arr}};   // valeurs à trier en ordre ${sens}`, "start"),
        L("int n = T.length;", "init-n"),
        L("for (int i = 0; i <= n - 2; i++) {     // passe i", "outer"),
        L("    int min = i;                     // meilleur candidat", "init-min"),
        L("    for (int j = i + 1; j <= n - 1; j++) {", "inner"),
        L(`        if (T[j] ${opInverse} T[min]) {   // meilleur candidat ?`, "compare"),
        L("            min = j;                 // nouveau meilleur candidat", "update-min"),
        L("        }", "compare"),
        L("    }", "inner-end"),
        L("    if (min != i) {                 // le minimum n'est pas à sa place", "check-swap", "no-swap"),
        L("        int temp = T[i];             // échange en 3 affectations", "swap"),
        L("        T[i] = T[min];", "swap"),
        L("        T[min] = temp;", "swap"),
        L("    }", "check-swap", "no-swap"),
        L("}", "outer"),
      ]),
      TypeScript: [
        L(`const T: number[] = [${arr}];   // valeurs à trier en ordre ${sens}`, "start"),
        L("const n: number = T.length;", "init-n"),
        L("for (let i: number = 0; i <= n - 2; i++) {     // passe i", "outer"),
        L("  let min: number = i;                     // meilleur candidat", "init-min"),
        L("  for (let j: number = i + 1; j <= n - 1; j++) {", "inner"),
        L(`    if (T[j] ${opInverse} T[min]) {   // meilleur candidat ?`, "compare"),
        L("      min = j;                 // nouveau meilleur candidat", "update-min"),
        L("    }", "compare"),
        L("  }", "inner-end"),
        L("  if (min !== i) {                 // le minimum n'est pas à sa place", "check-swap", "no-swap"),
        L("    const temp: number = T[i];             // échange en 3 affectations", "swap"),
        L("    T[i] = T[min];", "swap"),
        L("    T[min] = temp;", "swap"),
        L("  }", "check-swap", "no-swap"),
        L("}", "outer"),
      ],
      JavaScript: [
        L(`const T = [${arr}];   // valeurs à trier en ordre ${sens}`, "start"),
        L("const n = T.length;", "init-n"),
        L("for (let i = 0; i <= n - 2; i++) {     // passe i", "outer"),
        L("  let min = i;                     // meilleur candidat", "init-min"),
        L("  for (let j = i + 1; j <= n - 1; j++) {", "inner"),
        L(`    if (T[j] ${opInverse} T[min]) {   // meilleur candidat ?`, "compare"),
        L("      min = j;                 // nouveau meilleur candidat", "update-min"),
        L("    }", "compare"),
        L("  }", "inner-end"),
        L("  if (min !== i) {                 // le minimum n'est pas à sa place", "check-swap", "no-swap"),
        L("    const temp = T[i];             // échange en 3 affectations", "swap"),
        L("    T[i] = T[min];", "swap"),
        L("    T[min] = temp;", "swap"),
        L("  }", "check-swap", "no-swap"),
        L("}", "outer"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "swaps", "assignments"],
  inputHint: "valeurs et ordre",
};

/* ------------------------------------------------------------------ */
/* 55. Tri par insertion                                               */
/* ------------------------------------------------------------------ */

export const triParInsertion: Scenario<TriInput> = {
  id: "tri-par-insertion",
  lesson: 55,
  title: "Trier par insertion",
  category: "tri",
  objective:
    "Le tri par insertion construit progressivement une partie triée à gauche. À chaque passe, il prend l'élément suivant et le glisse à la bonne place en décalant les valeurs plus grandes.",
  fields: [triField, ordreField],
  defaults: { valeurs: "8, 3, 6, 1, 5", ordre: "croissant" },
  validate: parseTri,
  generate(input) {
    const r = recorder<CellsFrame>("cells");
    const { values, ordre } = input;
    const T = [...values];
    const n = T.length;
    const op = opTexte(ordre);
    const sens = ordreTexte(ordre);

    r.push(
      "start",
      `Objectif : trier en ordre ${sens} en insérant chaque élément dans la partie déjà triée située à gauche.`,
      { ...base(T, ordre), aux: [] },
    );

    r.push(
      "init-n",
      `n ← longueur(T) = ${n}.`,
      { ...base(T, ordre), aux: [{ name: "n", value: String(n) }] },
    );
    r.bump("assignments");

    for (let i = 1; i <= n - 1; i++) {
      const sorted = Array.from({ length: i }, (_, k) => k);
      r.push(
        "outer",
        `Passe ${i} : les cases 0 à ${i - 1} sont déjà triées. On insère T[${i}] = ${T[i]}.`,
        { ...base(T, ordre), sorted, aux: [{ name: "i", value: String(i) }] },
      );
      r.bump("iterations");

      const cle = T[i];
      r.push(
        "key",
        `cle ← T[${i}] = ${cle} : c'est la valeur à replacer.`,
        {
          ...base(T, ordre),
          active: i,
          sorted,
          aux: [
            { name: "i", value: String(i) },
            { name: "cle", value: String(cle) },
          ],
        },
      );
      r.bump("assignments");
      r.bump("reads");

      let j = i - 1;
      r.push(
        "j-init",
        `j ← i - 1 = ${j} : on commence juste à gauche de la clé.`,
        {
          ...base(T, ordre),
          active: i,
          sorted,
          aux: [
            { name: "i", value: String(i) },
            { name: "cle", value: String(cle) },
            { name: "j", value: String(j) },
          ],
        },
      );
      r.bump("assignments");

      let arret = false;
      while (!arret) {
        const doitDeplacer = j >= 0 && malOrdre(T[j], cle, ordre);
        const test = j >= 0 ? `T[${j}] = ${T[j]} ${op} ${cle}` : "j < 0";
        const verdict = doitDeplacer
          ? "vraie → on décale la valeur vers la droite."
          : "fausse → la place de la clé est trouvée.";
        r.push(
          "cond",
          `Condition : ${test} ? ${verdict}`,
          {
            ...base(T, ordre),
            active: i,
            compared: j >= 0 ? [j, i] : null,
            sorted,
            aux: [
              { name: "i", value: String(i) },
              { name: "cle", value: String(cle) },
              { name: "j", value: String(j) },
            ],
          },
        );
        if (j >= 0) {
          r.bump("comparisons");
          r.bump("reads");
        }

        if (!doitDeplacer) {
          arret = true;
          break;
        }

        const decale = T[j];
        T[j + 1] = T[j];
        r.push(
          "shift",
          `Décalage : la valeur ${decale} est recopiée vers la droite (case ${j + 1}).`,
          {
            ...base(T, ordre),
            active: j + 1,
            compared: [j, j + 1],
            sorted,
            aux: [
              { name: "i", value: String(i) },
              { name: "cle", value: String(cle) },
              { name: "j", value: String(j) },
            ],
          },
        );
        r.bump("assignments");
        r.bump("reads");

        j -= 1;
        r.push(
          "j-dec",
          `j ← ${j} : on continue vers la gauche tant que c'est nécessaire.`,
          {
            ...base(T, ordre),
            active: i,
            sorted,
            aux: [
              { name: "i", value: String(i) },
              { name: "cle", value: String(cle) },
              { name: "j", value: String(j) },
            ],
          },
        );
        r.bump("assignments");
      }

      T[j + 1] = cle;
      const sortedApres = Array.from({ length: i + 1 }, (_, k) => k);
      r.push(
        "insert",
        `Insertion : la clé ${cle} est écrite en case ${j + 1}. Les cases 0 à ${i} sont maintenant triées.`,
        {
          ...base(T, ordre),
          active: j + 1,
          sorted: sortedApres,
          aux: [
            { name: "i", value: String(i) },
            { name: "cle", value: String(cle) },
            { name: "j", value: String(j) },
          ],
        },
      );
      r.bump("assignments");
    }

    r.push(
      "done",
      `Le tableau est trié en ordre ${sens} : ${T.join(", ")}.`,
      {
        ...base(T, ordre),
        sorted: T.map((_, k) => k),
        status: "done",
        aux: [{ name: "n", value: String(n) }],
      },
    );

    return r.frames;
  },
  code(input) {
    const { values, ordre } = input;
    const arr = values.join(", ");
    const op = opTexte(ordre);
    const sens = ordreTexte(ordre);
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${arr}]`, "start"),
        L("n ← longueur(T)", "init-n"),
        L("pour i de 1 à n-1 faire", "outer"),
        L("  cle ← T[i]           # valeur à replacer", "key"),
        L("  j ← i - 1", "j-init"),
        L(`  tant que j ≥ 0 et T[j] ${op} cle faire`, "cond"),
        L("    T[j+1] ← T[j]      # décalage vers la droite", "shift"),
        L("    j ← j - 1", "j-dec"),
        L("  fin tant que", "cond"),
        L("  T[j+1] ← cle         # insertion de la clé", "insert"),
        L("fin pour", "insert"),
        L("Fin", "done"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${arr}};   // valeurs à trier en ordre ${sens}`, "start"),
        L("    int n = sizeof(T) / sizeof(T[0]);"),
        L("    for (int i = 1; i <= n - 1; i++) {   // partie triée : 0 à i-1", "outer"),
        L("        int cle = T[i];                 // valeur à replacer", "key"),
        L("        int j = i - 1;                  // case juste à gauche", "j-init"),
        L(`        while (j >= 0 && T[j] ${op} cle) {  // tant que la place n'est pas trouvée`, "cond"),
        L("            T[j + 1] = T[j];            // décalage vers la droite", "shift"),
        L("            j = j - 1;                  // on avance vers la gauche", "j-dec"),
        L("        }", "cond"),
        L("        T[j + 1] = cle;                // insertion de la clé", "insert"),
        L("    }", "insert"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${arr}]   # valeurs à trier en ordre ${sens}`, "start"),
        L("n = len(T)", "init-n"),
        L("for i in range(1, n):                  # partie triée : 0 à i-1", "outer"),
        L("    cle = T[i]                        # valeur à replacer", "key"),
        L("    j = i - 1                         # case juste à gauche", "j-init"),
        L(`    while j >= 0 and T[j] ${op} cle:      # tant que la place n'est pas trouvée`, "cond"),
        L("        T[j + 1] = T[j]               # décalage vers la droite", "shift"),
        L("        j = j - 1                     # on avance vers la gauche", "j-dec"),
        L("    T[j + 1] = cle                    # insertion de la clé", "insert"),
      ],
      Java: javaMain([
        L(`int[] T = {${arr}};   // valeurs à trier en ordre ${sens}`, "start"),
        L("int n = T.length;", "init-n"),
        L("for (int i = 1; i <= n - 1; i++) {   // partie triée : 0 à i-1", "outer"),
        L("    int cle = T[i];                 // valeur à replacer", "key"),
        L("    int j = i - 1;                  // case juste à gauche", "j-init"),
        L(`    while (j >= 0 && T[j] ${op} cle) {  // tant que la place n'est pas trouvée`, "cond"),
        L("        T[j + 1] = T[j];            // décalage vers la droite", "shift"),
        L("        j = j - 1;                  // on avance vers la gauche", "j-dec"),
        L("    }", "cond"),
        L("    T[j + 1] = cle;                // insertion de la clé", "insert"),
        L("}", "insert"),
      ]),
      TypeScript: [
        L(`const T: number[] = [${arr}];   // valeurs à trier en ordre ${sens}`, "start"),
        L("const n: number = T.length;", "init-n"),
        L("for (let i: number = 1; i <= n - 1; i++) {   // partie triée : 0 à i-1", "outer"),
        L("  let cle: number = T[i];                 // valeur à replacer", "key"),
        L("  let j: number = i - 1;                  // case juste à gauche", "j-init"),
        L(`  while (j >= 0 && T[j] ${op} cle) {  // tant que la place n'est pas trouvée`, "cond"),
        L("    T[j + 1] = T[j];            // décalage vers la droite", "shift"),
        L("    j = j - 1;                  // on avance vers la gauche", "j-dec"),
        L("  }", "cond"),
        L("  T[j + 1] = cle;                // insertion de la clé", "insert"),
        L("}", "insert"),
      ],
      JavaScript: [
        L(`const T = [${arr}];   // valeurs à trier en ordre ${sens}`, "start"),
        L("const n = T.length;", "init-n"),
        L("for (let i = 1; i <= n - 1; i++) {   // partie triée : 0 à i-1", "outer"),
        L("  let cle = T[i];                 // valeur à replacer", "key"),
        L("  let j = i - 1;                  // case juste à gauche", "j-init"),
        L(`  while (j >= 0 && T[j] ${op} cle) {  // tant que la place n'est pas trouvée`, "cond"),
        L("    T[j + 1] = T[j];            // décalage vers la droite", "shift"),
        L("    j = j - 1;                  // on avance vers la gauche", "j-dec"),
        L("  }", "cond"),
        L("  T[j + 1] = cle;                // insertion de la clé", "insert"),
        L("}", "insert"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "reads", "assignments"],
  inputHint: "valeurs et ordre",
};
