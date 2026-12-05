import { parseNumberList } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type { CellsFrame } from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type Scenario } from "./types";

type Ordre = "croissant" | "decroissant";

interface TriTableauInput {
  values: number[];
  ordre: Ordre;
}

const valeursField = {
  key: "valeurs",
  label: "Valeurs du tableau (séparées par des virgules)",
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

const parseTriTableau = (raw: Record<string, string>) => {
  const list = parseNumberList(raw.valeurs ?? "", {
    label: "les valeurs du tableau",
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
  display: "cells",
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
/* 27. Trier un tableau (tri à bulles)                                  */
/* ------------------------------------------------------------------ */

export const trierUnTableau: Scenario<TriTableauInput> = {
  id: "trier-un-tableau",
  lesson: 27,
  title: "Trier un tableau",
  category: "tableaux",
  objective:
    "Remettre les cases d'un tableau dans l'ordre : le tri à bulles compare deux voisins et les échange s'ils sont dans le mauvais sens. Après chaque passage, la plus grande valeur de la zone non triée trouve sa place en fin de tableau.",
  fields: [valeursField, ordreField],
  defaults: { valeurs: "8, 3, 6, 1, 5", ordre: "croissant" },
  validate: parseTriTableau,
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
      `Objectif : trier les ${n} cases du tableau en ordre ${ordreAffiche}. On compare deux voisins et on les échange s'ils sont dans le mauvais sens.`,
      { ...base(T, ordre), aux: [] },
    );

    r.push(
      "init-n",
      `n ← longueur(T) = ${n}. La taille du tableau est connue à l'avance.`,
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
          `j ← ${j} : on regarde les deux voisins des cases ${j} et ${j + 1}.`,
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
            ? `Comparaison de ${a} et ${b} : ${a} ${op} ${b} → les voisins sont dans le mauvais sens, il faut échanger.`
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
            `Échange des cases ${j} et ${j + 1} : ${avant} devient ${T[j]} puis ${T[j + 1]}.`,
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
            `Pas d'échange : ${a} et ${b} sont déjà en ordre ${ordreAffiche}.`,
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
      `Tableau trié en ordre ${ordreAffiche} : ${T.join(", ")}.`,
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
