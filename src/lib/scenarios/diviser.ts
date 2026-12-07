import { parseNumber, parseNumberList } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type {
  AuxVar,
  CellsFrame,
  ExprToken,
  VarCard,
  VariablesFrame,
} from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type ParseResult, type Scenario } from "./types";

const pair = (name: string, value: string | number | null): AuxVar => ({
  name,
  value: value === null ? null : String(value),
});

const fmt = (n: number): string => String(n);

const card = (name: string, value: number | null): VarCard => ({
  name,
  type: "entier",
  value,
  initialized: value !== null,
});

const opTok = (text: string): ExprToken => ({ text, role: "operator" });

const val = (
  text: string,
  value: number,
  state?: ExprToken["state"],
): ExprToken => ({ text, role: "operand", value: fmt(value), state });

const triField = {
  key: "valeurs",
  label: "Valeurs du tableau (séparées par des virgules)",
  kind: "text" as const,
  placeholder: "8, 3, 6, 1, 5, 9, 2, 7",
  help: "3 à 12 nombres entiers (1 à 99).",
};

const parseValues = (
  raw: Record<string, string>,
): ParseResult<{ values: number[] }> => {
  const list = parseNumberList(raw.valeurs ?? "", {
    label: "les valeurs du tableau",
    integers: true,
    min: 1,
    max: 99,
    minCount: 3,
    maxCount: 12,
  });
  if (!list.ok) return list;
  return { ok: true, value: { values: list.value } };
};

const cellsBase = (
  values: number[],
  extra: Partial<FrameContent<CellsFrame>> = {},
): FrameContent<CellsFrame> => ({
  values: [...values],
  display: "cells",
  ascending: true,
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
  ...extra,
});

const range = (lo: number, hi: number, mid: number | null) => ({
  left: lo,
  mid,
  right: hi - 1,
});

const sortedIdx = (n: number) => Array.from({ length: n }, (_, k) => k);

/* ------------------------------------------------------------------ */
/* 64. Tri fusion                                                      */
/* ------------------------------------------------------------------ */

interface MergeInput {
  values: number[];
}

export const triFusion: Scenario<MergeInput> = {
  id: "tri-fusion",
  lesson: 64,
  title: "Trier avec le tri fusion",
  category: "diviser",
  objective:
    "Le tri fusion découpe le tableau en deux moitiés, trie chacune séparément, puis fusionne les deux moitiés triées en parcourant les deux à la fois et en rangeant la plus petite valeur dans un tampon. Le tampon est ensuite recopié dans le tableau.",
  fields: [triField],
  defaults: { valeurs: "8, 3, 6, 1, 5, 9, 2, 7" },
  validate: parseValues,
  generate(input) {
    const r = recorder<CellsFrame>("cells");
    const { values } = input;
    const T = [...values];
    const n = T.length;

    r.push(
      "start",
      `Objectif : trier les ${n} valeurs en ordre croissant en scindant le tableau en deux moitiés, puis en fusionnant.`,
      cellsBase(T),
    );

    const trier = (lo: number, hi: number): void => {
      if (hi - lo <= 1) return;
      const mid = Math.floor((lo + hi) / 2);

      r.push(
        "decoupe",
        `Découpe de [${lo}..${hi - 1}] en [${lo}..${mid - 1}] (${mid - lo} valeur(s)) et [${mid}..${hi - 1}] (${hi - mid} valeur(s)).`,
        cellsBase(T, {
          bounds: range(lo, hi, mid),
          aux: [
            pair("début", lo),
            pair("fin", hi - 1),
            pair("taille", hi - lo),
          ],
        }),
      );
      r.bump("iterations");

      trier(lo, mid);
      trier(mid, hi);

      const tampon: number[] = [];
      const consommes: number[] = [];
      let i = lo;
      let j = mid;

      while (i < mid && j < hi) {
        const i0 = i;
        const j0 = j;
        const prendGauche = T[i] <= T[j];
        const pris = prendGauche ? T[i] : T[j];
        tampon.push(pris);
        consommes.push(prendGauche ? i0 : j0);
        if (prendGauche) i++;
        else j++;

        r.push(
          "fusion",
          `Comparaison : ${T[i0]} (gauche) et ${T[j0]} (droite) → ${pris} est le plus petit, il rejoint le tampon [${tampon.join(", ")}].`,
          cellsBase(T, {
            bounds: range(lo, hi, mid),
            compared: [i0, j0],
            visited: [...consommes],
            aux: [
              pair("tampon", tampon.join(", ")),
              pair("i", i),
              pair("j", j),
            ],
          }),
        );
        r.bump("comparisons");
        r.bump("assignments");
      }

      const restGauche = mid - i;
      const restDroite = hi - j;
      if (restGauche > 0 || restDroite > 0) {
        const cote = restGauche > 0 ? "gauche" : "droite";
        const reste = restGauche + restDroite;
        while (i < mid) {
          tampon.push(T[i]);
          consommes.push(i);
          i++;
        }
        while (j < hi) {
          tampon.push(T[j]);
          consommes.push(j);
          j++;
        }
        r.push(
          "reste",
          `Une moitié est épuisée : les ${reste} valeur(s) restantes de la moitié ${cote} sont recopiées telles quelles dans le tampon [${tampon.join(", ")}].`,
          cellsBase(T, {
            bounds: range(lo, hi, mid),
            visited: [...consommes],
            aux: [
              pair("tampon", tampon.join(", ")),
              pair("reste", reste),
            ],
          }),
        );
        r.bump("assignments", reste);
      }

      for (let k = 0; k < tampon.length; k++) T[lo + k] = tampon[k];
      r.push(
        "recopie",
        `Le tampon [${tampon.join(", ")}] est recopié dans T[${lo}..${hi - 1}] : le bloc est maintenant trié.`,
        cellsBase(T, {
          bounds: range(lo, hi, null),
          swapped: [lo, hi - 1],
          aux: [pair("bloc", `${lo}..${hi - 1}`), pair("taille", tampon.length)],
        }),
      );
      r.bump("assignments", tampon.length);
    };

    trier(0, n);

    r.print(`T = ${T.join(", ")}`);
    r.push(
      "done",
      `Tableau trié : ${T.join(", ")}. Les ${n} valeurs ont été scindées puis fusionnées.`,
      cellsBase(T, {
        sorted: sortedIdx(n),
        status: "done",
        aux: [pair("n", n)],
      }),
    );

    return r.frames;
  },
  code(input) {
    const { values } = input;
    const arr = values.join(", ");
    const n = values.length;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${arr}]`, "start"),
        L("fonction trier(g, d) :            # T[g..d-1]"),
        L("  si d - g <= 1 alors retourner    # cas de base"),
        L("  m ← (g + d) / 2", "decoupe"),
        L("  trier(g, m)                      # moitié gauche"),
        L("  trier(m, d)                      # moitié droite"),
        L("  i ← g"),
        L("  j ← m"),
        L("  tampon ← []"),
        L("  tant que i < m et j < d faire"),
        L("    si T[i] <= T[j] alors", "fusion"),
        L("      tampon ← tampon + [T[i]]", "fusion"),
        L("      i ← i + 1"),
        L("    sinon"),
        L("      tampon ← tampon + [T[j]]", "fusion"),
        L("      j ← j + 1"),
        L("    fin si"),
        L("  fin tant que"),
        L("  tant que i < m faire             # reste", "reste"),
        L("    tampon ← tampon + [T[i]]", "reste"),
        L("    i ← i + 1"),
        L("  fin tant que"),
        L("  tant que j < d faire             # reste", "reste"),
        L("    tampon ← tampon + [T[j]]", "reste"),
        L("    j ← j + 1"),
        L("  fin tant que"),
        L("  pour k de 0 à longueur(tampon) - 1 faire", "recopie"),
        L("    T[g + k] ← tampon[k]", "recopie"),
        L("  fin pour"),
        L("fin fonction"),
        L(`trier(0, ${n})`, "start"),
        L("ecrire(T)", "done"),
        L("Fin", "done"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("void trier(int T[], int g, int d) {"),
        L("    if (d - g <= 1) return;                 // cas de base"),
        L("    int m = (g + d) / 2;                    // decoupe", "decoupe"),
        L("    trier(T, g, m);                         // moitié gauche"),
        L("    trier(T, m, d);                         // moitié droite"),
        L("    int tampon[64]; int i = g, j = m, k = 0;"),
        L("    while (i < m && j < d) {"),
        L("        if (T[i] <= T[j])                   // fusion", "fusion"),
        L("            tampon[k++] = T[i++];", "fusion"),
        L("        else"),
        L("            tampon[k++] = T[j++];", "fusion"),
        L("    }"),
        L("    while (i < m) tampon[k++] = T[i++];     // reste", "reste"),
        L("    while (j < d) tampon[k++] = T[j++];     // reste", "reste"),
        L("    for (int x = 0; x < k; x++) T[g + x] = tampon[x];  // recopie", "recopie"),
        L("}"),
        L("int main(void) {"),
        L(`    int T[] = {${arr}};                     // start`, "start"),
        L(`    int n = ${n};`, "start"),
        L("    trier(T, 0, n);", "start"),
        L("    for (int i = 0; i < n; i++) printf(\"%d \", T[i]);  // done", "done"),
        L("    printf(\"\\n\");", "done"),
        L("    return 0;", "done"),
        L("}"),
        L(""),
      ],
      Python: [
        L("def trier(T, g, d):"),
        L("    if d - g <= 1:                     # cas de base"),
        L("        return"),
        L("    m = (g + d) // 2                   # decoupe", "decoupe"),
        L("    trier(T, g, m)                     # moitié gauche"),
        L("    trier(T, m, d)                     # moitié droite"),
        L("    i, j = g, m"),
        L("    tampon = []"),
        L("    while i < m and j < d:"),
        L("        if T[i] <= T[j]:               # fusion", "fusion"),
        L("            tampon.append(T[i]); i += 1", "fusion"),
        L("        else:"),
        L("            tampon.append(T[j]); j += 1", "fusion"),
        L("    while i < m:                       # reste", "reste"),
        L("        tampon.append(T[i]); i += 1", "reste"),
        L("    while j < d:                       # reste", "reste"),
        L("        tampon.append(T[j]); j += 1", "reste"),
        L("    for x in range(len(tampon)):       # recopie", "recopie"),
        L("        T[g + x] = tampon[x]", "recopie"),
        L(`T = [${arr}]`, "start"),
        L("trier(T, 0, len(T))", "start"),
        L("print(T)", "done"),
      ],
      Java: javaMain([
        L("static void trier(int[] T, int g, int d) {"),
        L("    if (d - g <= 1) return;                 // cas de base"),
        L("    int m = (g + d) / 2;                    // decoupe", "decoupe"),
        L("    trier(T, g, m);                         // moitié gauche"),
        L("    trier(T, m, d);                         // moitié droite"),
        L("    int[] tampon = new int[d - g]; int i = g, j = m, k = 0;"),
        L("    while (i < m && j < d) {"),
        L("        if (T[i] <= T[j])                   // fusion", "fusion"),
        L("            tampon[k++] = T[i++];", "fusion"),
        L("        else"),
        L("            tampon[k++] = T[j++];", "fusion"),
        L("    }"),
        L("    while (i < m) tampon[k++] = T[i++];     // reste", "reste"),
        L("    while (j < d) tampon[k++] = T[j++];     // reste", "reste"),
        L("    for (int x = 0; x < k; x++) T[g + x] = tampon[x];  // recopie", "recopie"),
        L("}"),
        L(`int[] T = {${arr}};                     // start`, "start"),
        L("trier(T, 0, T.length);", "start"),
        L("for (int i = 0; i < T.length; i++) System.out.print(T[i] + \" \");  // done", "done"),
        L("System.out.println();", "done"),
      ]),
      TypeScript: [
        L("function trier(T: number[], g: number, d: number): void {"),
        L("  if (d - g <= 1) return;                 // cas de base"),
        L("  const m: number = Math.floor((g + d) / 2);  // decoupe", "decoupe"),
        L("  trier(T, g, m);                         // moitié gauche"),
        L("  trier(T, m, d);                         // moitié droite"),
        L("  let i: number = g, j: number = m;"),
        L("  const tampon: number[] = [];"),
        L("  while (i < m && j < d) {"),
        L("    if (T[i] <= T[j]) {                   // fusion", "fusion"),
        L("      tampon.push(T[i++]);", "fusion"),
        L("    } else {"),
        L("      tampon.push(T[j++]);", "fusion"),
        L("    }"),
        L("  }"),
        L("  while (i < m) tampon.push(T[i++]);     // reste", "reste"),
        L("  while (j < d) tampon.push(T[j++]);     // reste", "reste"),
        L("  for (let x = 0; x < tampon.length; x++) T[g + x] = tampon[x];  // recopie", "recopie"),
        L("}"),
        L(`const T: number[] = [${arr}];             // start`, "start"),
        L("trier(T, 0, T.length);", "start"),
        L("console.log(T.join(' '));                // done", "done"),
      ],
      JavaScript: [
        L("function trier(T, g, d) {"),
        L("  if (d - g <= 1) return;                 // cas de base"),
        L("  const m = Math.floor((g + d) / 2);      // decoupe", "decoupe"),
        L("  trier(T, g, m);                         // moitié gauche"),
        L("  trier(T, m, d);                         // moitié droite"),
        L("  let i = g, j = m;"),
        L("  const tampon = [];"),
        L("  while (i < m && j < d) {"),
        L("    if (T[i] <= T[j]) {                   // fusion", "fusion"),
        L("      tampon.push(T[i++]);", "fusion"),
        L("    } else {"),
        L("      tampon.push(T[j++]);", "fusion"),
        L("    }"),
        L("  }"),
        L("  while (i < m) tampon.push(T[i++]);     // reste", "reste"),
        L("  while (j < d) tampon.push(T[j++]);     // reste", "reste"),
        L("  for (let x = 0; x < tampon.length; x++) T[g + x] = tampon[x];  // recopie", "recopie"),
        L("}"),
        L(`const T = [${arr}];                       // start`, "start"),
        L("trier(T, 0, T.length);", "start"),
        L("console.log(T.join(' '));                // done", "done"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "assignments"],
  inputHint: "valeurs du tableau",
};

/* ------------------------------------------------------------------ */
/* 65. Tri rapide                                                      */
/* ------------------------------------------------------------------ */

interface QuickInput {
  values: number[];
}

export const triRapide: Scenario<QuickInput> = {
  id: "tri-rapide",
  lesson: 65,
  title: "Trier avec le tri rapide",
  category: "diviser",
  objective:
    "Le tri rapide choisit un pivot (ici la dernière valeur), déplace toutes les valeurs plus petites ou égales à sa gauche puis place le pivot à sa place définitive. Il recommence de la même façon sur chaque partie restante.",
  fields: [triField],
  defaults: { valeurs: "8, 3, 6, 1, 5, 9, 2, 7" },
  validate: parseValues,
  generate(input) {
    const r = recorder<CellsFrame>("cells");
    const { values } = input;
    const T = [...values];
    const n = T.length;

    r.push(
      "start",
      `Objectif : trier les ${n} valeurs en ordre croissant en scindant le tableau autour d'un pivot.`,
      cellsBase(T),
    );

    const partitionner = (lo: number, hi: number): number => {
      const pivot = T[hi];
      let i = lo - 1;

      r.push(
        "decoupe",
        `Partition de [${lo}..${hi}] : le pivot est ${pivot}, la dernière valeur du bloc.`,
        cellsBase(T, {
          bounds: range(lo, hi + 1, null),
          aux: [pair("bloc", `${lo}..${hi}`), pair("pivot", pivot), pair("i", i)],
        }),
      );
      r.bump("iterations");

      for (let j = lo; j < hi; j++) {
        const dansLaBonnePartie = T[j] <= pivot;
        r.push(
          "compare",
          `Comparaison : T[${j}] = ${T[j]} et pivot = ${pivot} → ${dansLaBonnePartie ? "plus petit ou égal, il bascule à gauche" : "plus grand, il reste à droite"}.`,
          cellsBase(T, {
            bounds: range(lo, hi + 1, null),
            compared: [j, hi],
            aux: [
              pair("bloc", `${lo}..${hi}`),
              pair("pivot", pivot),
              pair("i", i),
              pair("j", j),
            ],
          }),
        );
        r.bump("comparisons");

        if (dansLaBonnePartie) {
          i++;
          if (i !== j) {
            const avI = T[i];
            const avJ = T[j];
            T[i] = avJ;
            T[j] = avI;
            r.push(
              "swap",
              `Échange : T[${i}] ← ${avJ} et T[${j}] ← ${avI} — la valeur plus petite rejoint la partie de gauche (i = ${i}).`,
              cellsBase(T, {
                bounds: range(lo, hi + 1, null),
                swapped: [i, j],
                aux: [
                  pair("bloc", `${lo}..${hi}`),
                  pair("pivot", pivot),
                  pair("i", i),
                  pair("j", j),
                ],
              }),
            );
            r.bump("swaps");
            r.bump("assignments", 3);
          }
        }
      }

      const place = i + 1;
      const tmp = T[place];
      T[place] = T[hi];
      T[hi] = tmp;
      r.push(
        "placer",
        `Le pivot ${pivot} est placé à l'indice ${place} : toutes les valeurs de sa gauche sont ≤ ${pivot}, toutes celles de sa droite sont > ${pivot}.`,
        cellsBase(T, {
          bounds: range(lo, hi + 1, place),
          swapped: [place, hi],
          aux: [
            pair("bloc", `${lo}..${hi}`),
            pair("pivot", pivot),
            pair("place", place),
          ],
        }),
      );
      r.bump("swaps");
      r.bump("assignments", 3);
      return place;
    };

    const trier = (lo: number, hi: number): void => {
      if (lo >= hi) return;
      const p = partitionner(lo, hi);
      trier(lo, p - 1);
      trier(p + 1, hi);
    };

    trier(0, n - 1);

    r.print(`T = ${T.join(", ")}`);
    r.push(
      "done",
      `Tableau trié : ${T.join(", ")}. Chaque pivot est resté à sa place définitive.`,
      cellsBase(T, {
        sorted: sortedIdx(n),
        status: "done",
        aux: [pair("n", n)],
      }),
    );

    return r.frames;
  },
  code(input) {
    const { values } = input;
    const arr = values.join(", ");
    const n = values.length;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${arr}]`, "start"),
        L("fonction partitionner(g, d) : entier   # pivot = T[d]"),
        L("  pivot ← T[d]", "decoupe"),
        L("  i ← g - 1", "decoupe"),
        L("  pour j de g à d - 1 faire"),
        L("    si T[j] <= pivot alors", "compare"),
        L("      i ← i + 1"),
        L("      échanger T[i] et T[j]", "swap"),
        L("    fin si"),
        L("  fin pour"),
        L("  échanger T[i + 1] et T[d]", "placer"),
        L("  retourner i + 1"),
        L("fin fonction"),
        L("fonction trier(g, d) :"),
        L("  si g < d alors"),
        L("    p ← partitionner(g, d)"),
        L("    trier(g, p - 1)"),
        L("    trier(p + 1, d)"),
        L("  fin si"),
        L("fin fonction"),
        L(`trier(0, ${n - 1})`, "start"),
        L("ecrire(T)", "done"),
        L("Fin", "done"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int partitionner(int T[], int g, int d) {"),
        L("    int pivot = T[d];                          // decoupe", "decoupe"),
        L("    int i = g - 1;                             // decoupe", "decoupe"),
        L("    for (int j = g; j < d; j++) {"),
        L("        if (T[j] <= pivot) {                  // compare", "compare"),
        L("            i++;"),
        L("            int t = T[i]; T[i] = T[j]; T[j] = t;   // swap", "swap"),
        L("        }"),
        L("    }"),
        L("    int t = T[i + 1]; T[i + 1] = T[d]; T[d] = t;   // placer", "placer"),
        L("    return i + 1;"),
        L("}"),
        L("void trier(int T[], int g, int d) {"),
        L("    if (g < d) {"),
        L("        int p = partitionner(T, g, d);"),
        L("        trier(T, g, p - 1);"),
        L("        trier(T, p + 1, d);"),
        L("    }"),
        L("}"),
        L("int main(void) {"),
        L(`    int T[] = {${arr}};`, "start"),
        L(`    int n = ${n};`, "start"),
        L("    trier(T, 0, n - 1);", "start"),
        L("    for (int i = 0; i < n; i++) printf(\"%d \", T[i]);  // done", "done"),
        L("    printf(\"\\n\");", "done"),
        L("    return 0;", "done"),
        L("}"),
        L(""),
      ],
      Python: [
        L("def partitionner(T, g, d):"),
        L("    pivot = T[d]                        # decoupe", "decoupe"),
        L("    i = g - 1                           # decoupe", "decoupe"),
        L("    for j in range(g, d):"),
        L("        if T[j] <= pivot:               # compare", "compare"),
        L("            i += 1"),
        L("            T[i], T[j] = T[j], T[i]    # swap", "swap"),
        L("    T[i + 1], T[d] = T[d], T[i + 1]    # placer", "placer"),
        L("    return i + 1"),
        L(""),
        L("def trier(T, g, d):"),
        L("    if g < d:"),
        L("        p = partitionner(T, g, d)"),
        L("        trier(T, g, p - 1)"),
        L("        trier(T, p + 1, d)"),
        L(`T = [${arr}]`, "start"),
        L("trier(T, 0, len(T) - 1)", "start"),
        L("print(T)", "done"),
      ],
      Java: javaMain([
        L("static int partitionner(int[] T, int g, int d) {"),
        L("    int pivot = T[d];                          // decoupe", "decoupe"),
        L("    int i = g - 1;                             // decoupe", "decoupe"),
        L("    for (int j = g; j < d; j++) {"),
        L("        if (T[j] <= pivot) {                  // compare", "compare"),
        L("            i++;"),
        L("            int t = T[i]; T[i] = T[j]; T[j] = t;   // swap", "swap"),
        L("        }"),
        L("    }"),
        L("    int t = T[i + 1]; T[i + 1] = T[d]; T[d] = t;   // placer", "placer"),
        L("    return i + 1;"),
        L("}"),
        L("static void trier(int[] T, int g, int d) {"),
        L("    if (g < d) {"),
        L("        int p = partitionner(T, g, d);"),
        L("        trier(T, g, p - 1);"),
        L("        trier(T, p + 1, d);"),
        L("    }"),
        L("}"),
        L(`int[] T = {${arr}};`, "start"),
        L("trier(T, 0, T.length - 1);", "start"),
        L("for (int i = 0; i < T.length; i++) System.out.print(T[i] + \" \");  // done", "done"),
        L("System.out.println();", "done"),
      ]),
      TypeScript: [
        L("function partitionner(T: number[], g: number, d: number): number {"),
        L("  const pivot: number = T[d];                      // decoupe", "decoupe"),
        L("  let i: number = g - 1;                           // decoupe", "decoupe"),
        L("  for (let j: number = g; j < d; j++) {"),
        L("    if (T[j] <= pivot) {                           // compare", "compare"),
        L("      i++;"),
        L("      const t: number = T[i]; T[i] = T[j]; T[j] = t;   // swap", "swap"),
        L("    }"),
        L("  }"),
        L("  const t: number = T[i + 1]; T[i + 1] = T[d]; T[d] = t;   // placer", "placer"),
        L("  return i + 1;"),
        L("}"),
        L("function trier(T: number[], g: number, d: number): void {"),
        L("  if (g < d) {"),
        L("    const p: number = partitionner(T, g, d);"),
        L("    trier(T, g, p - 1);"),
        L("    trier(T, p + 1, d);"),
        L("  }"),
        L("}"),
        L(`const T: number[] = [${arr}];`, "start"),
        L("trier(T, 0, T.length - 1);", "start"),
        L("console.log(T.join(' '));", "done"),
      ],
      JavaScript: [
        L("function partitionner(T, g, d) {"),
        L("  const pivot = T[d];                           // decoupe", "decoupe"),
        L("  let i = g - 1;                                // decoupe", "decoupe"),
        L("  for (let j = g; j < d; j++) {"),
        L("    if (T[j] <= pivot) {                        // compare", "compare"),
        L("      i++;"),
        L("      const t = T[i]; T[i] = T[j]; T[j] = t;    // swap", "swap"),
        L("    }"),
        L("  }"),
        L("  const t = T[i + 1]; T[i + 1] = T[d]; T[d] = t;   // placer", "placer"),
        L("  return i + 1;"),
        L("}"),
        L("function trier(T, g, d) {"),
        L("  if (g < d) {"),
        L("    const p = partitionner(T, g, d);"),
        L("    trier(T, g, p - 1);"),
        L("    trier(T, p + 1, d);"),
        L("  }"),
        L("}"),
        L(`const T = [${arr}];`, "start"),
        L("trier(T, 0, T.length - 1);", "start"),
        L("console.log(T.join(' '));", "done"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "swaps", "assignments"],
  inputHint: "valeurs du tableau",
};

/* ------------------------------------------------------------------ */
/* 66. Exponentiation rapide                                           */
/* ------------------------------------------------------------------ */

interface PuissanceInput {
  base: number;
  exposant: number;
}

const baseField = {
  key: "base",
  label: "Base",
  kind: "text" as const,
  placeholder: "3",
  help: "De 2 à 10.",
};

const exposantField = {
  key: "exposant",
  label: "Exposant",
  kind: "text" as const,
  placeholder: "13",
  help: "De 0 à 15.",
};

export const exponentiationRapide: Scenario<PuissanceInput> = {
  id: "exponentiation-rapide",
  lesson: 66,
  title: "Calculer une puissance rapidement",
  category: "diviser",
  objective:
    "Multiplier la base par elle-même autant de fois que l'exposant coûte cher. En divisant l'exposant par deux à chaque étape, on ne fait que log2(exposant) multiplications : si l'exposant est impair, on multiplie d'abord le résultat par la base.",
  fields: [baseField, exposantField],
  defaults: { base: "3", exposant: "13" },
  validate(raw) {
    const b = parseNumber(raw.base ?? "", {
      label: "la base",
      integers: true,
      min: 2,
      max: 10,
    });
    if (!b.ok) return b;
    const e = parseNumber(raw.exposant ?? "", {
      label: "l'exposant",
      integers: true,
      min: 0,
      max: 15,
    });
    if (!e.ok) return e;
    return { ok: true, value: { base: b.value, exposant: e.value } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { base: B, exposant: E } = input;
    const objectif = Math.pow(B, E);

    r.push(
      "start",
      `Objectif : calculer ${B}^${E} = ${objectif} en multipliant la base par elle-même et en divisant l'exposant par deux.`,
      {
        vars: [card("base", B), card("exposant", E), card("resultat", 1)],
        change: { name: "resultat", from: "∅", to: "1" },
        expr: null,
      },
    );
    r.bump("assignments");

    let b = B;
    let e = E;
    let res = 1;
    let etape = 0;

    while (e > 0) {
      etape++;
      const impair = e % 2 === 1;
      r.push(
        "parite",
        `Étape ${etape} : exposant = ${e}, ${e} mod 2 = ${e % 2} → ${impair ? "vrai (impair)" : "faux (pair)"}.`,
        {
          vars: [card("base", b), card("exposant", e), card("resultat", res)],
          change: null,
          expr: {
            tokens: [
              val("exposant", e, "done"),
              opTok("mod"),
              val("2", 2, "done"),
              opTok("="),
              val("1", 1, "done"),
            ],
            sub: `${e} mod 2 = ${e % 2} → ${impair ? "vrai" : "faux"}`,
            note: impair
              ? "Exposant impair : le résultat doit encore multiplier la base."
              : "Exposant pair : le résultat ne change pas cette étape.",
          },
        },
      );
      r.bump("comparisons");
      r.bump("iterations");

      if (impair) {
        const avant = res;
        res *= b;
        r.push(
          "impair",
          `Exposant impair : résultat ← ${avant} × ${b} = ${res}.`,
          {
            vars: [card("base", b), card("exposant", e), card("resultat", res)],
            change: { name: "resultat", from: fmt(avant), to: fmt(res) },
            expr: {
              tokens: [
                val("résultat", avant, "done"),
                opTok("×"),
                val("base", b, "done"),
              ],
              sub: `${avant} × ${b} = ${res}`,
              note: "On garde cette multiplication dans le résultat.",
            },
          },
        );
        r.bump("assignments");
      }

      const avantB = b;
      b *= b;
      r.push("carre", `Base ← ${avantB} × ${avantB} = ${b}.`, {
        vars: [card("base", b), card("exposant", e), card("resultat", res)],
        change: { name: "base", from: fmt(avantB), to: fmt(b) },
        expr: {
          tokens: [
            val("base", avantB, "done"),
            opTok("×"),
            val("base", avantB, "done"),
          ],
          sub: `${avantB} × ${avantB} = ${b}`,
          note: "La base est carrée pour l'étape suivante.",
        },
      });
      r.bump("assignments");

      const avantE = e;
      e = Math.floor(e / 2);
      r.push(
        "demie",
        `Exposant ← ${avantE} / 2 = ${e} (division entière).`,
        {
        vars: [card("base", b), card("exposant", e), card("resultat", res)],
        change: { name: "exposant", from: fmt(avantE), to: fmt(e) },
        expr: {
          tokens: [
            val("exposant", avantE, "done"),
            opTok("/"),
            val("2", 2, "done"),
          ],
          sub: `${avantE} / 2 = ${e}`,
          note: "L'exposant est divisé par deux : la moitié du travail est faite.",
        },
      });
      r.bump("assignments");
    }

    r.print(`${B} ^ ${E} = ${res}`);
    r.push(
      "done",
      `${B}^${E} = ${res} en ${etape} étape(s) seulement, au lieu de ${E} multiplications.`,
      {
        vars: [card("base", b), card("exposant", e), card("resultat", res)],
        change: null,
        expr: null,
      },
    );

    return r.frames;
  },
  code(input) {
    const { base: B, exposant: E } = input;
    const objectif = Math.pow(B, E);
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`base ← ${B}`, "start"),
        L(`exposant ← ${E}`, "start"),
        L("résultat ← 1", "start"),
        L("tant que exposant > 0 faire"),
        L("  si exposant mod 2 = 1 alors", "parite"),
        L("    résultat ← résultat × base", "impair"),
        L("  fin si"),
        L("  base ← base × base", "carre"),
        L("  exposant ← exposant / 2", "demie"),
        L("fin tant que"),
        L(`ecrire(résultat)      # → ${objectif}`, "done"),
        L("Fin", "done"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    long long base = ${B};`, "start"),
        L(`    int exposant = ${E};`, "start"),
        L("    long long resultat = 1;", "start"),
        L("    while (exposant > 0) {"),
        L("        if (exposant % 2 == 1)              // parite", "parite"),
        L("            resultat *= base;               // impair", "impair"),
        L("        base *= base;                       // carre", "carre"),
        L("        exposant /= 2;                      // demi", "demie"),
        L("    }"),
        L(`    printf("%lld\\n", resultat);             // → ${objectif}`, "done"),
        L("    return 0;", "done"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`base = ${B}`, "start"),
        L(`exposant = ${E}`, "start"),
        L("resultat = 1", "start"),
        L("while exposant > 0:"),
        L("    if exposant % 2 == 1:               # parite", "parite"),
        L("        resultat *= base                # impair", "impair"),
        L("    base *= base                        # carre", "carre"),
        L("    exposant //= 2                      # demi", "demie"),
        L(`print(resultat)                       # → ${objectif}`, "done"),
      ],
      Java: javaMain([
        L(`long base = ${B};`, "start"),
        L(`int exposant = ${E};`, "start"),
        L("long resultat = 1;", "start"),
        L("while (exposant > 0) {"),
        L("    if (exposant % 2 == 1)              // parite", "parite"),
        L("        resultat *= base;               // impair", "impair"),
        L("    base *= base;                       // carre", "carre"),
        L("    exposant /= 2;                      // demi", "demie"),
        L("}"),
        L(`System.out.println(resultat);          // → ${objectif}`, "done"),
      ]),
      TypeScript: [
        L(`let base: number = ${B};`, "start"),
        L(`let exposant: number = ${E};`, "start"),
        L("let resultat: number = 1;", "start"),
        L("while (exposant > 0) {"),
        L("  if (exposant % 2 === 1)             // parite", "parite"),
        L("    resultat *= base;                 // impair", "impair"),
        L("  base *= base;                       // carre", "carre"),
        L("  exposant = Math.floor(exposant / 2);  // demi", "demie"),
        L("}"),
        L(`console.log(resultat);                // → ${objectif}`, "done"),
      ],
      JavaScript: [
        L(`let base = ${B};`, "start"),
        L(`let exposant = ${E};`, "start"),
        L("let resultat = 1;", "start"),
        L("while (exposant > 0) {"),
        L("  if (exposant % 2 === 1)             // parite", "parite"),
        L("    resultat *= base;                 // impair", "impair"),
        L("  base *= base;                       // carre", "carre"),
        L("  exposant = Math.floor(exposant / 2);  // demi", "demie"),
        L("}"),
        L(`console.log(resultat);                // → ${objectif}`, "done"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "assignments"],
  inputHint: "base et exposant",
};
