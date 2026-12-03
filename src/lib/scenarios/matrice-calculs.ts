import { parseNumber, parseNumberList } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type { MatrixFrame } from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type Scenario } from "./types";

/** Matrice lignes × colonnes remplie de 0 (état de départ de C/T). */
const zeroMatrix = (rows: number, cols: number): number[][] => {
  const out: number[][] = [];
  for (let i = 0; i < rows; i++) out.push(new Array<number>(cols).fill(0));
  return out;
};

/** Reconvertit un tableau plat (remplissage ligne par ligne) en matrice. */
const pack = (flat: number[], cols: number): number[][] => {
  const out: number[][] = [];
  for (let i = 0; i < flat.length; i += cols) out.push(flat.slice(i, i + cols));
  return out;
};

const jsMatrix = (v: number[][]): string =>
  `[${v.map((row) => `[${row.join(", ")}]`).join(", ")}]`;

const cMatrix = (v: number[][]): string =>
  v.map((row) => `{${row.join(", ")}}`).join(", ");

const rowLine = (row: number[]): string => `[${row.join(", ")}]`;

/** Contenu d'image ; les valeurs sont clonées (l'état change à chaque image). */
const content = (
  values: number[][],
  extra: Partial<FrameContent<MatrixFrame>> = {},
): FrameContent<MatrixFrame> => ({
  rows: values.length,
  cols: values[0]?.length ?? 0,
  values: values.map((row) => [...row]),
  active: null,
  visited: [],
  aux: [],
  status: "run",
  ...extra,
});

const pair = (name: string, value: string | number): { name: string; value: string } => ({
  name,
  value: String(value),
});

/* ------------------------------------------------------------------ */
/* 34. Additionner deux matrices                                       */
/* ------------------------------------------------------------------ */

interface SommeInput {
  rows: number;
  cols: number;
  A: number[][];
  B: number[][];
}

export const sommeDeuxMatrices: Scenario<SommeInput> = {
  id: "somme-deux-matrices",
  lesson: 34,
  title: "Additionner deux matrices",
  category: "matrices",
  objective:
    "Deux matrices de même format s'additionnent case par case : C[i][j] ← A[i][j] + B[i][j]. Le résultat C a exactement les mêmes dimensions que A et B.",
  fields: [
    { key: "lignes", label: "Nombre de lignes", kind: "text", placeholder: "2" },
    { key: "colonnes", label: "Nombre de colonnes", kind: "text", placeholder: "3" },
    {
      key: "valeursA",
      label: "Valeurs de A (remplissage ligne par ligne)",
      kind: "text",
      placeholder: "1, 2, 3, 4, 5, 6",
      help: "Exactement lignes × colonnes valeurs.",
    },
    {
      key: "valeursB",
      label: "Valeurs de B (même format que A)",
      kind: "text",
      placeholder: "7, 8, 9, 10, 11, 12",
      help: "B doit avoir autant de valeurs que A.",
    },
  ],
  defaults: {
    lignes: "2",
    colonnes: "3",
    valeursA: "1, 2, 3, 4, 5, 6",
    valeursB: "7, 8, 9, 10, 11, 12",
  },
  validate(raw) {
    const rows = parseNumber(raw.lignes ?? "", {
      label: "le nombre de lignes",
      integers: true,
      min: 1,
      max: 6,
    });
    if (!rows.ok) return rows;
    const cols = parseNumber(raw.colonnes ?? "", {
      label: "le nombre de colonnes",
      integers: true,
      min: 1,
      max: 8,
    });
    if (!cols.ok) return cols;

    const attendu = rows.value * cols.value;
    const a = parseNumberList(raw.valeursA ?? "", {
      label: "les valeurs de A",
      integers: true,
      min: -99,
      max: 999,
    });
    if (!a.ok) return a;
    if (a.value.length !== attendu) {
      return {
        ok: false,
        errors: [
          `La matrice A ${rows.value} × ${cols.value} attend exactement ${attendu} valeurs (vous en avez saisi ${a.value.length}).`,
        ],
      };
    }
    const b = parseNumberList(raw.valeursB ?? "", {
      label: "les valeurs de B",
      integers: true,
      min: -99,
      max: 999,
    });
    if (!b.ok) return b;
    if (b.value.length !== attendu) {
      return {
        ok: false,
        errors: [
          `La matrice B doit avoir le même format que A, soit ${attendu} valeurs (vous en avez saisi ${b.value.length}).`,
        ],
      };
    }

    return {
      ok: true,
      value: {
        rows: rows.value,
        cols: cols.value,
        A: pack(a.value, cols.value),
        B: pack(b.value, cols.value),
      },
    };
  },
  generate(input) {
    const r = recorder<MatrixFrame>("matrix");
    const { rows, cols, A, B } = input;
    const C = zeroMatrix(rows, cols);

    r.push(
      "decl-a",
      `La matrice A mesure ${rows} lignes × ${cols} colonnes.`,
      content(A, { aux: [pair("matrice", "A")] }),
    );
    r.push(
      "decl-b",
      `La matrice B a le même format : ${rows} × ${cols}. L'addition est donc possible.`,
      content(B, { aux: [pair("matrice", "B")] }),
    );
    r.push(
      "decl-c",
      `On construit C ← matrice ${rows} × ${cols} initialisée à 0 : chaque case recevra la somme des cases correspondantes de A et B.`,
      content(C, { aux: [pair("matrice", "C (à calculer)")] }),
    );

    const visited: string[] = [];
    for (let i = 0; i < rows; i++) {
      r.push(
        "row",
        `Ligne ${i} : i ← ${i}. On va remplir C[${i}][0] à C[${i}][${cols - 1}].`,
        content(C, { aux: [pair("i", i)] }),
      );
      for (let j = 0; j < cols; j++) {
        const sum = A[i][j] + B[i][j];
        C[i][j] = sum;
        visited.push(`${i},${j}`);
        r.push(
          "cell",
          `C[${i}][${j}] ← A[${i}][${j}] + B[${i}][${j}] = ${A[i][j]} + ${B[i][j]} = ${sum}.`,
          content(C, {
            active: [i, j],
            visited: [...visited],
            aux: [
              pair(`A[${i}][${j}]`, A[i][j]),
              pair(`B[${i}][${j}]`, B[i][j]),
              pair(`C[${i}][${j}]`, sum),
            ],
          }),
        );
        r.bump("iterations");
        r.bump("reads", 2);
        r.bump("assignments");
        r.print(`C[${i}][${j}] = ${sum}`);
      }
    }

    for (let i = 0; i < rows; i++) r.print(`Ligne ${i} : ${rowLine(C[i])}`);
    r.push(
      "end",
      `Terminé : C = A + B mesure ${rows} × ${cols}. Les ${rows * cols} sommes ont été calculées case par case.`,
      content(C, { visited: [...visited], status: "done" }),
    );

    return r.frames;
  },
  code(input) {
    const { rows, cols, A, B } = input;
    const jsA = jsMatrix(A);
    const jsB = jsMatrix(B);
    const cA = cMatrix(A);
    const cB = cMatrix(B);
    const jsC = `Array.from({ length: ${rows} }, () => Array(${cols}).fill(0))`;
    return {
      Pseudocode: [
        L("Début", "decl-a"),
        L(`A ← matrice ${rows} × ${cols} : [${A.flat().join(", ")}]`, "decl-a"),
        L(`B ← matrice ${rows} × ${cols} : [${B.flat().join(", ")}]`, "decl-b"),
        L(`C ← matrice ${rows} × ${cols} initialisée à 0`, "decl-c"),
        L(`pour i de 0 à ${rows - 1} faire`, "row"),
        L(`  pour j de 0 à ${cols - 1} faire`, "cell"),
        L("    C[i][j] ← A[i][j] + B[i][j]", "cell"),
        L("  fin pour", "cell"),
        L("fin pour", "row"),
        L("ecrire(C)", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int A[${rows}][${cols}] = {{${cA}}};`, "decl-a"),
        L(`    int B[${rows}][${cols}] = {{${cB}}};`, "decl-b"),
        L(`    int C[${rows}][${cols}] = {0};            // tout à 0`, "decl-c"),
        L(`    for (int i = 0; i < ${rows}; i++) {`, "row"),
        L(`        for (int j = 0; j < ${cols}; j++) {`, "cell"),
        L("            C[i][j] = A[i][j] + B[i][j];", "cell"),
        L("        }", "cell"),
        L("    }", "row"),
        L(`    for (int i = 0; i < ${rows}; i++) {       // afficher C`, "end"),
        L(`        for (int j = 0; j < ${cols}; j++) {`, "end"),
        L('            printf("%d ", C[i][j]);', "end"),
        L("        }", "end"),
        L('        printf("\\n");', "end"),
        L("    }", "end"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`A = ${jsA}`, "decl-a"),
        L(`B = ${jsB}`, "decl-b"),
        L(`C = [[0] * ${cols} for _ in range(${rows})]`, "decl-c"),
        L(`for i in range(${rows}):`, "row"),
        L(`    for j in range(${cols}):`, "cell"),
        L("        C[i][j] = A[i][j] + B[i][j]", "cell"),
        L("print(C)                       # C = A + B", "end"),
      ],
      Java: [
        L("import java.util.Arrays;"),
        L(""),
        ...javaMain([
          L(`int[][] A = {{${cA}}};`, "decl-a"),
          L(`int[][] B = {{${cB}}};`, "decl-b"),
          L(`int[][] C = new int[${rows}][${cols}];    // tout à 0`, "decl-c"),
          L(`for (int i = 0; i < ${rows}; i++) {`, "row"),
          L(`    for (int j = 0; j < ${cols}; j++) {`, "cell"),
          L("        C[i][j] = A[i][j] + B[i][j];", "cell"),
          L("    }", "cell"),
          L("}", "row"),
          L('System.out.println(Arrays.deepToString(C));  // C = A + B', "end"),
        ]),
      ],
      TypeScript: [
        L(`const A: number[][] = ${jsA};`, "decl-a"),
        L(`const B: number[][] = ${jsB};`, "decl-b"),
        L(`const C: number[][] = ${jsC};           // tout à 0`, "decl-c"),
        L(`for (let i: number = 0; i < ${rows}; i++) {`, "row"),
        L(`  for (let j: number = 0; j < ${cols}; j++) {`, "cell"),
        L("    C[i][j] = A[i][j] + B[i][j];", "cell"),
        L("  }", "cell"),
        L("}", "row"),
        L("console.log(C);                        // C = A + B", "end"),
      ],
      JavaScript: [
        L(`const A = ${jsA};`, "decl-a"),
        L(`const B = ${jsB};`, "decl-b"),
        L(`const C = ${jsC};                     // tout à 0`, "decl-c"),
        L(`for (let i = 0; i < ${rows}; i++) {`, "row"),
        L(`  for (let j = 0; j < ${cols}; j++) {`, "cell"),
        L("    C[i][j] = A[i][j] + B[i][j];", "cell"),
        L("  }", "cell"),
        L("}", "row"),
        L("console.log(C);                        // C = A + B", "end"),
      ],
    };
  },
  counters: ["iterations", "reads", "assignments"],
  inputHint: "dimensions et valeurs de A et B",
};

/* ------------------------------------------------------------------ */
/* 35. Transposer une matrice                                          */
/* ------------------------------------------------------------------ */

interface TransposeInput {
  rows: number;
  cols: number;
  A: number[][];
}

export const transposeUneMatrice: Scenario<TransposeInput> = {
  id: "transpose-une-matrice",
  lesson: 35,
  title: "Transposer une matrice",
  category: "matrices",
  objective:
    "Transposer, c'est échanger les lignes et les colonnes : T[j][i] ← A[i][j]. Si A mesure m lignes × n colonnes, sa transposée T mesure n lignes × m colonnes.",
  fields: [
    { key: "lignes", label: "Nombre de lignes", kind: "text", placeholder: "2" },
    { key: "colonnes", label: "Nombre de colonnes", kind: "text", placeholder: "3" },
    {
      key: "valeurs",
      label: "Valeurs de A (remplissage ligne par ligne)",
      kind: "text",
      placeholder: "1, 2, 3, 4, 5, 6",
      help: "Le nombre de valeurs doit être exactement lignes × colonnes.",
    },
  ],
  defaults: {
    lignes: "2",
    colonnes: "3",
    valeurs: "1, 2, 3, 4, 5, 6",
  },
  validate(raw) {
    const rows = parseNumber(raw.lignes ?? "", {
      label: "le nombre de lignes",
      integers: true,
      min: 1,
      max: 6,
    });
    if (!rows.ok) return rows;
    const cols = parseNumber(raw.colonnes ?? "", {
      label: "le nombre de colonnes",
      integers: true,
      min: 1,
      max: 8,
    });
    if (!cols.ok) return cols;

    const list = parseNumberList(raw.valeurs ?? "", {
      label: "les valeurs de la matrice",
      integers: true,
      min: -99,
      max: 999,
    });
    if (!list.ok) return list;

    const attendu = rows.value * cols.value;
    if (list.value.length !== attendu) {
      return {
        ok: false,
        errors: [
          `La matrice ${rows.value} × ${cols.value} attend exactement ${attendu} valeurs (vous en avez saisi ${list.value.length}).`,
        ],
      };
    }

    return {
      ok: true,
      value: { rows: rows.value, cols: cols.value, A: pack(list.value, cols.value) },
    };
  },
  generate(input) {
    const r = recorder<MatrixFrame>("matrix");
    const { rows, cols, A } = input;
    const T = zeroMatrix(cols, rows);

    r.push(
      "decl-a",
      `La matrice A mesure ${rows} lignes × ${cols} colonnes. Transposer signifie échanger lignes et colonnes.`,
      content(A, { aux: [pair("matrice", "A")] }),
    );
    r.push(
      "decl-t",
      `On construit T ← matrice ${cols} × ${rows} initialisée à 0 : T[j][i] recevra la valeur A[i][j].`,
      content(T, { aux: [pair("matrice", "T (à calculer)")] }),
    );

    const visited: string[] = [];
    for (let i = 0; i < rows; i++) {
      r.push(
        "row",
        `Ligne ${i} de A : i ← ${i}. Elle deviendra la colonne ${i} de T.`,
        content(T, { aux: [pair("i", i)] }),
      );
      for (let j = 0; j < cols; j++) {
        const v = A[i][j];
        T[j][i] = v;
        visited.push(`${j},${i}`);
        r.push(
          "cell",
          `T[${j}][${i}] ← A[${i}][${j}] = ${v} : la case change de ligne en colonne.`,
          content(T, {
            active: [j, i],
            visited: [...visited],
            aux: [pair("i", i), pair("j", j), pair(`A[${i}][${j}]`, v)],
          }),
        );
        r.bump("iterations");
        r.bump("reads");
        r.bump("assignments");
        r.print(`T[${j}][${i}] = ${v}`);
      }
    }

    for (let i = 0; i < T.length; i++) r.print(`Ligne ${i} : ${rowLine(T[i])}`);
    r.push(
      "end",
      `Terminé : T mesure ${cols} × ${rows} et contient A lue ligne par ligne. Vérifiez que la ligne 1 de A est bien la colonne 1 de T.`,
      content(T, { visited: [...visited], status: "done" }),
    );

    return r.frames;
  },
  code(input) {
    const { rows, cols, A } = input;
    const jsA = jsMatrix(A);
    const cA = cMatrix(A);
    const jsT = `Array.from({ length: ${cols} }, () => Array(${rows}).fill(0))`;
    return {
      Pseudocode: [
        L("Début", "decl-a"),
        L(`A ← matrice ${rows} × ${cols} : [${A.flat().join(", ")}]`, "decl-a"),
        L(`T ← matrice ${cols} × ${rows} initialisée à 0`, "decl-t"),
        L(`pour i de 0 à ${rows - 1} faire`, "row"),
        L(`  pour j de 0 à ${cols - 1} faire`, "cell"),
        L("    T[j][i] ← A[i][j]", "cell"),
        L("  fin pour", "cell"),
        L("fin pour", "row"),
        L("ecrire(T)", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int A[${rows}][${cols}] = {{${cA}}};`, "decl-a"),
        L(`    int T[${cols}][${rows}] = {0};            // transposée à 0`, "decl-t"),
        L(`    for (int i = 0; i < ${rows}; i++) {`, "row"),
        L(`        for (int j = 0; j < ${cols}; j++) {`, "cell"),
        L("            T[j][i] = A[i][j];              // (i, j) → (j, i)", "cell"),
        L("        }", "cell"),
        L("    }", "row"),
        L(`    for (int i = 0; i < ${cols}; i++) {       // afficher T`, "end"),
        L(`        for (int j = 0; j < ${rows}; j++) {`, "end"),
        L('            printf("%d ", T[i][j]);', "end"),
        L("        }", "end"),
        L('        printf("\\n");', "end"),
        L("    }", "end"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`A = ${jsA}`, "decl-a"),
        L(`T = [[0] * ${rows} for _ in range(${cols})]`, "decl-t"),
        L(`for i in range(${rows}):`, "row"),
        L(`    for j in range(${cols}):`, "cell"),
        L("        T[j][i] = A[i][j]           # (i, j) → (j, i)", "cell"),
        L("print(T)                       # la transposée", "end"),
      ],
      Java: [
        L("import java.util.Arrays;"),
        L(""),
        ...javaMain([
          L(`int[][] A = {{${cA}}};`, "decl-a"),
          L(`int[][] T = new int[${cols}][${rows}];    // transposée à 0`, "decl-t"),
          L(`for (int i = 0; i < ${rows}; i++) {`, "row"),
          L(`    for (int j = 0; j < ${cols}; j++) {`, "cell"),
          L("        T[j][i] = A[i][j];              // (i, j) → (j, i)", "cell"),
          L("    }", "cell"),
          L("}", "row"),
          L('System.out.println(Arrays.deepToString(T));  // la transposée', "end"),
        ]),
      ],
      TypeScript: [
        L(`const A: number[][] = ${jsA};`, "decl-a"),
        L(`const T: number[][] = ${jsT};       // transposée à 0`, "decl-t"),
        L(`for (let i: number = 0; i < ${rows}; i++) {`, "row"),
        L(`  for (let j: number = 0; j < ${cols}; j++) {`, "cell"),
        L("    T[j][i] = A[i][j];                  // (i, j) → (j, i)", "cell"),
        L("  }", "cell"),
        L("}", "row"),
        L("console.log(T);                        // la transposée", "end"),
      ],
      JavaScript: [
        L(`const A = ${jsA};`, "decl-a"),
        L(`const T = ${jsT};                 // transposée à 0`, "decl-t"),
        L(`for (let i = 0; i < ${rows}; i++) {`, "row"),
        L(`  for (let j = 0; j < ${cols}; j++) {`, "cell"),
        L("    T[j][i] = A[i][j];                  // (i, j) → (j, i)", "cell"),
        L("  }", "cell"),
        L("}", "row"),
        L("console.log(T);                        // la transposée", "end"),
      ],
    };
  },
  counters: ["iterations", "reads", "assignments"],
  inputHint: "dimensions et valeurs de A",
};

/* ------------------------------------------------------------------ */
/* 36. Multiplier deux matrices                                        */
/* ------------------------------------------------------------------ */

interface ProduitInput {
  rowsA: number;
  colsA: number;
  colsB: number;
  A: number[][];
  B: number[][];
}

export const produitDeuxMatrices: Scenario<ProduitInput> = {
  id: "produit-deux-matrices",
  lesson: 36,
  title: "Multiplier deux matrices",
  category: "matrices",
  objective:
    "Le produit C = A × B exige colonnes(A) = lignes(B). Chaque case C[i][j] est le produit scalaire de la ligne i de A par la colonne j de B : C[i][j] = Σ A[i][k] × B[k][j].",
  fields: [
    { key: "lignesA", label: "Lignes de A", kind: "text", placeholder: "2" },
    {
      key: "colonnesA",
      label: "Colonnes de A",
      kind: "text",
      placeholder: "2",
      help: "B aura autant de lignes que A a de colonnes.",
    },
    { key: "colonnesB", label: "Colonnes de B", kind: "text", placeholder: "2" },
    {
      key: "valeursA",
      label: "Valeurs de A (remplissage ligne par ligne)",
      kind: "text",
      placeholder: "1, 2, 3, 4",
      help: "Exactement lignes(A) × colonnes(A) valeurs.",
    },
    {
      key: "valeursB",
      label: "Valeurs de B (remplissage ligne par ligne)",
      kind: "text",
      placeholder: "5, 6, 7, 8",
      help: "Exactement colonnes(A) × colonnes(B) valeurs.",
    },
  ],
  defaults: {
    lignesA: "2",
    colonnesA: "2",
    colonnesB: "2",
    valeursA: "1, 2, 3, 4",
    valeursB: "5, 6, 7, 8",
  },
  validate(raw) {
    const rowsA = parseNumber(raw.lignesA ?? "", {
      label: "le nombre de lignes de A",
      integers: true,
      min: 1,
      max: 6,
    });
    if (!rowsA.ok) return rowsA;
    const colsA = parseNumber(raw.colonnesA ?? "", {
      label: "le nombre de colonnes de A",
      integers: true,
      min: 1,
      max: 6,
    });
    if (!colsA.ok) return colsA;
    const colsB = parseNumber(raw.colonnesB ?? "", {
      label: "le nombre de colonnes de B",
      integers: true,
      min: 1,
      max: 6,
    });
    if (!colsB.ok) return colsB;

    const attenduA = rowsA.value * colsA.value;
    const a = parseNumberList(raw.valeursA ?? "", {
      label: "les valeurs de A",
      integers: true,
      min: -99,
      max: 999,
    });
    if (!a.ok) return a;
    if (a.value.length !== attenduA) {
      return {
        ok: false,
        errors: [
          `La matrice A ${rowsA.value} × ${colsA.value} attend exactement ${attenduA} valeurs (vous en avez saisi ${a.value.length}).`,
        ],
      };
    }

    const attenduB = colsA.value * colsB.value;
    const b = parseNumberList(raw.valeursB ?? "", {
      label: "les valeurs de B",
      integers: true,
      min: -99,
      max: 999,
    });
    if (!b.ok) return b;
    if (b.value.length !== attenduB) {
      return {
        ok: false,
        errors: [
          `B mesure ${colsA.value} lignes × ${colsB.value} colonnes et attend exactement ${attenduB} valeurs (vous en avez saisi ${b.value.length}).`,
        ],
      };
    }

    return {
      ok: true,
      value: {
        rowsA: rowsA.value,
        colsA: colsA.value,
        colsB: colsB.value,
        A: pack(a.value, colsA.value),
        B: pack(b.value, colsB.value),
      },
    };
  },
  generate(input) {
    const r = recorder<MatrixFrame>("matrix");
    const { rowsA, colsA, colsB, A, B } = input;
    const C = zeroMatrix(rowsA, colsB);

    r.push(
      "decl-a",
      `La matrice A mesure ${rowsA} lignes × ${colsA} colonnes.`,
      content(A, { aux: [pair("matrice", "A")] }),
    );
    r.push(
      "decl-b",
      `La matrice B mesure ${colsA} × ${colsB} : autant de lignes que A a de colonnes — le produit est possible.`,
      content(B, { aux: [pair("matrice", "B")] }),
    );
    r.push(
      "decl-c",
      `On construit C ← matrice ${rowsA} × ${colsB} initialisée à 0 : C[i][j] sera la somme des produits A[i][k] × B[k][j].`,
      content(C, { aux: [pair("matrice", "C (à calculer)")] }),
    );

    const visited: string[] = [];
    for (let i = 0; i < rowsA; i++) {
      r.push(
        "row",
        `Ligne ${i} de A : on calcule C[${i}][0] à C[${i}][${colsB - 1}].`,
        content(C, { aux: [pair("i", i)] }),
      );
      for (let j = 0; j < colsB; j++) {
        r.push(
          "init",
          `Cellule (${i}, ${j}) : s ← 0, accumulateur du produit scalaire ligne ${i} × colonne ${j}.`,
          content(C, {
            active: [i, j],
            aux: [pair("i", i), pair("j", j), pair("s", 0)],
          }),
        );
        r.bump("assignments");

        let s = 0;
        for (let k = 0; k < colsA; k++) {
          const av = A[i][k];
          const bv = B[k][j];
          const prev = s;
          s += av * bv;
          r.push(
            "dot",
            `k ← ${k} : s ← s + A[${i}][${k}] × B[${k}][${j}] = ${prev} + ${av} × ${bv} = ${s}.`,
            content(C, {
              active: [i, j],
              aux: [pair("i", i), pair("j", j), pair("k", k), pair("s", s)],
            }),
          );
          r.bump("iterations");
          r.bump("reads", 2);
          r.bump("assignments");
        }

        C[i][j] = s;
        visited.push(`${i},${j}`);
        r.push(
          "assign",
          `C[${i}][${j}] ← s = ${s} : le produit scalaire de la ligne ${i} de A par la colonne ${j} de B est terminé.`,
          content(C, {
            active: [i, j],
            visited: [...visited],
            aux: [pair("i", i), pair("j", j), pair("s", s)],
          }),
        );
        r.bump("assignments");
        r.print(`C[${i}][${j}] = ${s}`);
      }
    }

    for (let i = 0; i < C.length; i++) r.print(`Ligne ${i} : ${rowLine(C[i])}`);
    r.push(
      "end",
      `Terminé : C = A × B mesure ${rowsA} × ${colsB}. Chaque case est la somme de ${colsA} produits.`,
      content(C, { visited: [...visited], status: "done" }),
    );

    return r.frames;
  },
  code(input) {
    const { rowsA, colsA, colsB, A, B } = input;
    const jsA = jsMatrix(A);
    const jsB = jsMatrix(B);
    const cA = cMatrix(A);
    const cB = cMatrix(B);
    const jsC = `Array.from({ length: ${rowsA} }, () => Array(${colsB}).fill(0))`;
    return {
      Pseudocode: [
        L("Début", "decl-a"),
        L(`A ← matrice ${rowsA} × ${colsA} : [${A.flat().join(", ")}]`, "decl-a"),
        L(`B ← matrice ${colsA} × ${colsB} : [${B.flat().join(", ")}]`, "decl-b"),
        L(`C ← matrice ${rowsA} × ${colsB} initialisée à 0`, "decl-c"),
        L(`pour i de 0 à ${rowsA - 1} faire`, "row"),
        L(`  pour j de 0 à ${colsB - 1} faire`, "init"),
        L("    s ← 0                        # accumulateur", "init"),
        L(`    pour k de 0 à ${colsA - 1} faire`, "dot"),
        L("      s ← s + A[i][k] × B[k][j]", "dot"),
        L("    fin pour", "dot"),
        L("    C[i][j] ← s", "assign"),
        L("  fin pour", "init"),
        L("fin pour", "row"),
        L("ecrire(C)", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int A[${rowsA}][${colsA}] = {{${cA}}};`, "decl-a"),
        L(`    int B[${colsA}][${colsB}] = {{${cB}}};`, "decl-b"),
        L(`    int C[${rowsA}][${colsB}] = {0};            // tout à 0`, "decl-c"),
        L(`    for (int i = 0; i < ${rowsA}; i++) {`, "row"),
        L(`        for (int j = 0; j < ${colsB}; j++) {`, "init"),
        L("            int s = 0;                      // accumulateur", "init"),
        L(`            for (int k = 0; k < ${colsA}; k++) {`, "dot"),
        L("                s = s + A[i][k] * B[k][j];", "dot"),
        L("            }", "dot"),
        L("            C[i][j] = s;", "assign"),
        L("        }", "init"),
        L("    }", "row"),
        L(`    for (int i = 0; i < ${rowsA}; i++) {       // afficher C`, "end"),
        L(`        for (int j = 0; j < ${colsB}; j++) {`, "end"),
        L('            printf("%d ", C[i][j]);', "end"),
        L("        }", "end"),
        L('        printf("\\n");', "end"),
        L("    }", "end"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`A = ${jsA}`, "decl-a"),
        L(`B = ${jsB}`, "decl-b"),
        L(`C = [[0] * ${colsB} for _ in range(${rowsA})]`, "decl-c"),
        L(`for i in range(${rowsA}):`, "row"),
        L(`    for j in range(${colsB}):`, "init"),
        L("        s = 0                     # accumulateur", "init"),
        L(`        for k in range(${colsA}):`, "dot"),
        L("            s = s + A[i][k] * B[k][j]", "dot"),
        L("        C[i][j] = s", "assign"),
        L("print(C)                       # C = A × B", "end"),
      ],
      Java: [
        L("import java.util.Arrays;"),
        L(""),
        ...javaMain([
          L(`int[][] A = {{${cA}}};`, "decl-a"),
          L(`int[][] B = {{${cB}}};`, "decl-b"),
          L(`int[][] C = new int[${rowsA}][${colsB}];    // tout à 0`, "decl-c"),
          L(`for (int i = 0; i < ${rowsA}; i++) {`, "row"),
          L(`    for (int j = 0; j < ${colsB}; j++) {`, "init"),
          L("        int s = 0;                      // accumulateur", "init"),
          L(`        for (int k = 0; k < ${colsA}; k++) {`, "dot"),
          L("            s = s + A[i][k] * B[k][j];", "dot"),
          L("        }", "dot"),
          L("        C[i][j] = s;", "assign"),
          L("    }", "init"),
          L("}", "row"),
          L('System.out.println(Arrays.deepToString(C));  // C = A × B', "end"),
        ]),
      ],
      TypeScript: [
        L(`const A: number[][] = ${jsA};`, "decl-a"),
        L(`const B: number[][] = ${jsB};`, "decl-b"),
        L(`const C: number[][] = ${jsC};           // tout à 0`, "decl-c"),
        L(`for (let i: number = 0; i < ${rowsA}; i++) {`, "row"),
        L(`  for (let j: number = 0; j < ${colsB}; j++) {`, "init"),
        L("    let s: number = 0;                   // accumulateur", "init"),
        L(`    for (let k: number = 0; k < ${colsA}; k++) {`, "dot"),
        L("      s = s + A[i][k] * B[k][j];", "dot"),
        L("    }", "dot"),
        L("    C[i][j] = s;", "assign"),
        L("  }", "init"),
        L("}", "row"),
        L("console.log(C);                        // C = A × B", "end"),
      ],
      JavaScript: [
        L(`const A = ${jsA};`, "decl-a"),
        L(`const B = ${jsB};`, "decl-b"),
        L(`const C = ${jsC};                     // tout à 0`, "decl-c"),
        L(`for (let i = 0; i < ${rowsA}; i++) {`, "row"),
        L(`  for (let j = 0; j < ${colsB}; j++) {`, "init"),
        L("    let s = 0;                       // accumulateur", "init"),
        L(`    for (let k = 0; k < ${colsA}; k++) {`, "dot"),
        L("      s = s + A[i][k] * B[k][j];", "dot"),
        L("    }", "dot"),
        L("    C[i][j] = s;", "assign"),
        L("  }", "init"),
        L("}", "row"),
        L("console.log(C);                        // C = A × B", "end"),
      ],
    };
  },
  counters: ["iterations", "reads", "assignments"],
  inputHint: "dimensions et valeurs de A et B",
};
