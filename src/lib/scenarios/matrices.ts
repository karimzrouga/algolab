import { parseNumber, parseNumberList } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type { MatrixFrame } from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type Scenario } from "./types";

interface MatriceInput {
  rows: number;
  cols: number;
  values: number[][];
  ordre: "lignes" | "colonnes";
}

const matrixField = {
  key: "valeurs",
  label: "Valeurs de la matrice (remplissage ligne par ligne)",
  kind: "text" as const,
  placeholder: "5, 12, 7, 3, 9, 1, 6, 2, 11, 8, 4, 10",
  help: "Le nombre de valeurs doit être exactement lignes × colonnes.",
};

export const parcourirUneMatrice: Scenario<MatriceInput> = {
  id: "parcourir-une-matrice",
  lesson: 36,
  title: "Parcourir une matrice",
  category: "matrices",
  objective:
    "Une matrice est un tableau à deux dimensions. Chaque cellule est repérée par deux indices : la ligne i et la colonne j. On parcourt les cellules avec deux boucles imbriquées, dans un ordre choisi.",
  fields: [
    { key: "lignes", label: "Nombre de lignes", kind: "text", placeholder: "3" },
    { key: "colonnes", label: "Nombre de colonnes", kind: "text", placeholder: "4" },
    matrixField,
    {
      key: "ordre",
      label: "Ordre de parcours",
      kind: "select",
      options: [
        { value: "lignes", label: "Ligne par ligne" },
        { value: "colonnes", label: "Colonne par colonne" },
      ],
      help: "Choisissez le sens dans lequel les cellules sont visitées.",
    },
  ],
  defaults: {
    lignes: "3",
    colonnes: "4",
    valeurs: "5, 12, 7, 3, 9, 1, 6, 2, 11, 8, 4, 10",
    ordre: "lignes",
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

    const ordre = raw.ordre === "colonnes" ? "colonnes" : "lignes";
    const values: number[][] = [];
    for (let i = 0; i < rows.value; i++) {
      values.push(list.value.slice(i * cols.value, (i + 1) * cols.value));
    }
    return { ok: true, value: { rows: rows.value, cols: cols.value, values, ordre } };
  },
  generate(input) {
    const r = recorder<MatrixFrame>("matrix");
    const { rows, cols, values, ordre } = input;

    const base = (): FrameContent<MatrixFrame> => ({
      rows,
      cols,
      values,
      active: null,
      visited: [],
      aux: [],
      status: "run",
    });

    const fmtCell = (i: number, j: number) => values[i][j];
    let visited: string[] = [];

    r.push(
      "start",
      `La matrice M mesure ${rows} lignes × ${cols} colonnes. Chaque cellule est repérée par (i, j). Parcours ${ordre === "lignes" ? "ligne par ligne" : "colonne par colonne"}.`,
      { ...base() },
    );

    if (ordre === "lignes") {
      for (let i = 0; i < rows; i++) {
        r.push(
          "row",
          `On traite la ligne ${i} : i ← ${i}.`,
          { ...base(), aux: [{ name: "i", value: String(i) }] },
        );
        r.bump("iterations");
        for (let j = 0; j < cols; j++) {
          visited = [...visited, `${i},${j}`];
          r.push(
            "cell",
            `Cellule (${i}, ${j}) : M[${i}][${j}] = ${fmtCell(i, j)}.`,
            {
              ...base(),
              active: [i, j],
              visited: [...visited],
              aux: [
                { name: "i", value: String(i) },
                { name: "j", value: String(j) },
              ],
            },
          );
          r.bump("reads");
          r.print(`M[${i}][${j}] = ${fmtCell(i, j)}`);
        }
        if (i < rows - 1) {
          r.push(
            "next-row",
            `Ligne ${i} terminée : on passe à la ligne ${i + 1}.`,
            {
              ...base(),
              visited: [...visited],
              aux: [{ name: "i", value: String(i + 1) }],
            },
          );
        }
      }
    } else {
      for (let j = 0; j < cols; j++) {
        r.push(
          "col",
          `On traite la colonne ${j} : j ← ${j}.`,
          { ...base(), aux: [{ name: "j", value: String(j) }] },
        );
        r.bump("iterations");
        for (let i = 0; i < rows; i++) {
          visited = [...visited, `${i},${j}`];
          r.push(
            "cell",
            `Cellule (${i}, ${j}) : M[${i}][${j}] = ${fmtCell(i, j)}.`,
            {
              ...base(),
              active: [i, j],
              visited: [...visited],
              aux: [
                { name: "i", value: String(i) },
                { name: "j", value: String(j) },
              ],
            },
          );
          r.bump("reads");
          r.print(`M[${i}][${j}] = ${fmtCell(i, j)}`);
        }
        if (j < cols - 1) {
          r.push(
            "next-col",
            `Colonne ${j} terminée : on passe à la colonne ${j + 1}.`,
            {
              ...base(),
              visited: [...visited],
              aux: [{ name: "j", value: String(j + 1) }],
            },
          );
        }
      }
    }

    r.push(
      "end",
      `Parcours terminé : les ${rows * cols} cellules ont été visitées une seule fois.`,
      {
        ...base(),
        visited: [...visited],
        status: "done",
      },
    );

    return r.frames;
  },
  code(input) {
    const { rows, cols, values, ordre } = input;
    const grid = values.map((row) => `{${row.join(", ")}}`).join(", ");
    const flat = values.flat().join(", ");

    const pseudo =
      ordre === "lignes"
        ? [
            L("Début", "start"),
            L(`M ← matrice ${rows} × ${cols} : [${flat}]`, "start"),
            L(`pour i de 0 à ${rows - 1} faire`, "row", "next-row"),
            L(`  pour j de 0 à ${cols - 1} faire`, "col"),
            L("    ecrire(M[i][j])   # la cellule (i, j)", "cell"),
            L("  fin pour", "col"),
            L("fin pour", "row", "next-row"),
            L("Fin", "end"),
          ]
        : [
            L("Début", "start"),
            L(`M ← matrice ${rows} × ${cols} : [${flat}]`, "start"),
            L(`pour j de 0 à ${cols - 1} faire`, "col", "next-col"),
            L(`  pour i de 0 à ${rows - 1} faire`, "row"),
            L("    ecrire(M[i][j])   # la cellule (i, j)", "cell"),
            L("  fin pour", "row"),
            L("fin pour", "col", "next-col"),
            L("Fin", "end"),
          ];

    const cLines =
      ordre === "lignes"
        ? [
            L("    for (i = 0; i < " + rows + "; i++) {      // ligne i", "row", "next-row"),
            L("        for (j = 0; j < " + cols + "; j++) {  // colonne j", "col"),
            L('            printf("%d\\n", M[i][j]);  // la cellule (i, j)', "cell"),
            L("        }", "col"),
            L("    }", "row", "next-row"),
          ]
        : [
            L("    for (j = 0; j < " + cols + "; j++) {      // colonne j", "col", "next-col"),
            L("        for (i = 0; i < " + rows + "; i++) {  // ligne i", "row"),
            L('            printf("%d\\n", M[i][j]);  // la cellule (i, j)', "cell"),
            L("        }", "row"),
            L("    }", "col", "next-col"),
          ];

    const pyLines =
      ordre === "lignes"
        ? [
            L(`for i in range(${rows}):      # ligne i`, "row", "next-row"),
            L(`    for j in range(${cols}):  # colonne j`, "col"),
            L("        print(M[i][j])       # la cellule (i, j)", "cell"),
          ]
        : [
            L(`for j in range(${cols}):      # colonne j`, "col", "next-col"),
            L(`    for i in range(${rows}):  # ligne i`, "row"),
            L("        print(M[i][j])       # la cellule (i, j)", "cell"),
          ];

    const javaLines =
      ordre === "lignes"
        ? [
            L(`for (int i = 0; i < ${rows}; i++) {      // ligne i`, "row", "next-row"),
            L(`    for (int j = 0; j < ${cols}; j++) {  // colonne j`, "col"),
            L("        System.out.println(M[i][j]);  // la cellule (i, j)", "cell"),
            L("    }", "col"),
            L("}", "row", "next-row"),
          ]
        : [
            L(`for (int j = 0; j < ${cols}; j++) {      // colonne j`, "col", "next-col"),
            L(`    for (int i = 0; i < ${rows}; i++) {  // ligne i`, "row"),
            L("        System.out.println(M[i][j]);  // la cellule (i, j)", "cell"),
            L("    }", "row"),
            L("}", "col", "next-col"),
          ];

    const jsGrid = values.map((row) => `[${row.join(", ")}]`).join(", ");

    const tsLines =
      ordre === "lignes"
        ? [
            L(`for (let i: number = 0; i < ${rows}; i++) {      // ligne i`, "row", "next-row"),
            L(`  for (let j: number = 0; j < ${cols}; j++) {    // colonne j`, "col"),
            L("    console.log(M[i][j]);                     // la cellule (i, j)", "cell"),
            L("  }", "col"),
            L("}", "row", "next-row"),
          ]
        : [
            L(`for (let j: number = 0; j < ${cols}; j++) {      // colonne j`, "col", "next-col"),
            L(`  for (let i: number = 0; i < ${rows}; i++) {    // ligne i`, "row"),
            L("    console.log(M[i][j]);                     // la cellule (i, j)", "cell"),
            L("  }", "row"),
            L("}", "col", "next-col"),
          ];

    const jsLines =
      ordre === "lignes"
        ? [
            L(`for (let i = 0; i < ${rows}; i++) {      // ligne i`, "row", "next-row"),
            L(`  for (let j = 0; j < ${cols}; j++) {    // colonne j`, "col"),
            L("    console.log(M[i][j]);               // la cellule (i, j)", "cell"),
            L("  }", "col"),
            L("}", "row", "next-row"),
          ]
        : [
            L(`for (let j = 0; j < ${cols}; j++) {      // colonne j`, "col", "next-col"),
            L(`  for (let i = 0; i < ${rows}; i++) {    // ligne i`, "row"),
            L("    console.log(M[i][j]);               // la cellule (i, j)", "cell"),
            L("  }", "row"),
            L("}", "col", "next-col"),
          ];

    return {
      Pseudocode: pseudo,
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int M[${rows}][${cols}] = {${grid}};`, "start"),
        L("    int i, j;"),
        ...cLines,
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`M = [${values.map((row) => `[${row.join(", ")}]`).join(", ")}]`, "start"),
        ...pyLines,
      ],
      Java: javaMain([L(`int[][] M = {${grid}};`, "start"), ...javaLines]),
      TypeScript: [L(`const M: number[][] = [${jsGrid}];`, "start"), ...tsLines],
      JavaScript: [L(`const M = [${jsGrid}];`, "start"), ...jsLines],
    };
  },
  counters: ["iterations", "reads"],
  inputHint: "dimensions et valeurs",
};
