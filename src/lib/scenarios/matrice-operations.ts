import { parseNumber, parseNumberList } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type { MatrixFrame } from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type ParseResult, type Scenario } from "./types";

interface MatriceBase {
  rows: number;
  cols: number;
  values: number[][];
}

const lignesField = {
  key: "lignes",
  label: "Nombre de lignes",
  kind: "text" as const,
  placeholder: "3",
};

const colonnesField = {
  key: "colonnes",
  label: "Nombre de colonnes",
  kind: "text" as const,
  placeholder: "4",
};

const matrixField = {
  key: "valeurs",
  label: "Valeurs de la matrice (remplissage ligne par ligne)",
  kind: "text" as const,
  placeholder: "4, 7, 2, 9, 1, 6, 3, 8, 5",
  help: "Le nombre de valeurs doit être exactement lignes × colonnes.",
};

const ordreField = {
  key: "ordre",
  label: "Ordre de tri",
  kind: "select" as const,
  options: [
    { value: "croissant", label: "Croissant (du plus petit au plus grand)" },
    { value: "décroissant", label: "Décroissant (du plus grand au plus petit)" },
  ],
  help: "Sens dans lequel chaque ligne doit être triée.",
};

/** Valide lignes, colonnes et valeurs (exactement lignes × colonnes). */
function parseMatrixBase(raw: Record<string, string>): ParseResult<MatriceBase> {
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

  const values: number[][] = [];
  for (let i = 0; i < rows.value; i++) {
    values.push(list.value.slice(i * cols.value, (i + 1) * cols.value));
  }
  return { ok: true, value: { rows: rows.value, cols: cols.value, values } };
}

/** Reconvertit un tableau plat (remplissage ligne par ligne) en matrice. */
function pack(flat: number[], cols: number): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < flat.length; i += cols) {
    out.push(flat.slice(i, i + cols));
  }
  return out;
}

const matrixContent = (
  values: number[][],
  extra: Partial<FrameContent<MatrixFrame>> = {},
): FrameContent<MatrixFrame> => ({
  rows: values.length,
  cols: values[0]?.length ?? 0,
  values,
  active: null,
  compared: null,
  swapped: null,
  sorted: [],
  visited: [],
  aux: [],
  status: "run",
  ...extra,
});

const rowLine = (values: number[][]): string =>
  values.map((row) => `[${row.join(", ")}]`).join(" ");

/* ------------------------------------------------------------------ */
/* 37. Trier chaque ligne d'une matrice                                */
/* ------------------------------------------------------------------ */

interface TriMatriceInput extends MatriceBase {
  ordre: "croissant" | "décroissant";
}

export const trierLesLignes: Scenario<TriMatriceInput> = {
  id: "trier-les-lignes-dune-matrice",
  lesson: 37,
  title: "Trier chaque ligne d'une matrice",
  category: "matrices",
  objective:
    "Chaque ligne est triée indépendamment avec un tri à bulles : les comparaisons et les échanges n'ont lieu qu'entre deux cases voisines d'une même ligne. Les autres lignes ne bougent pas.",
  fields: [lignesField, colonnesField, matrixField, ordreField],
  defaults: {
    lignes: "3",
    colonnes: "4",
    valeurs: "5, 12, 7, 3, 9, 1, 6, 2, 11, 8, 4, 10",
    ordre: "croissant",
  },
  validate(raw) {
    const base = parseMatrixBase(raw);
    if (!base.ok) return base;
    const ordre = raw.ordre === "décroissant" ? "décroissant" : "croissant";
    return { ok: true, value: { ...base.value, ordre } };
  },
  generate(input) {
    const r = recorder<MatrixFrame>("matrix");
    const { rows, cols, values, ordre } = input;
    const M = values.map((row) => [...row]);
    const op = ordre === "croissant" ? ">" : "<";
    const state = (extra: Partial<FrameContent<MatrixFrame>> = {}) =>
      matrixContent(
        M.map((row) => [...row]),
        extra,
      );

    const sorted: string[] = [];

    r.push(
      "start",
      `Objectif : trier les ${rows} lignes une à une en ordre ${ordre}, avec un tri à bulles appliqué aux colonnes de chaque ligne.`,
      state(),
    );

    for (let i = 0; i < rows; i++) {
      r.push(
        "row",
        `On traite la ligne ${i} : i ← ${i}. Seules ses ${cols} cases seront manipulées.`,
        state({ aux: [{ name: "ligne", value: String(i) }] }),
      );
      r.bump("assignments");

      let echange = false;
      for (let passe = 0; passe < cols - 1; passe++) {
        echange = false;
        for (let j = 0; j < cols - 1 - passe; j++) {
          const a = M[i][j];
          const b = M[i][j + 1];
          const inverse = ordre === "croissant" ? a > b : a < b;
          r.push(
            "compare",
            inverse
              ? `Comparaison : M[${i}][${j}] = ${a} et M[${i}][${j + 1}] = ${b} : ${a} ${op} ${b} est faux → il faut échanger.`
              : `Comparaison : M[${i}][${j}] = ${a} et M[${i}][${j + 1}] = ${b} : déjà dans l'ordre ${ordre}.`,
            state({
              compared: [
                [i, j],
                [i, j + 1],
              ],
              aux: [
                { name: "ligne", value: String(i) },
                { name: "passe", value: String(passe + 1) },
              ],
            }),
          );
          r.bump("iterations");
          r.bump("comparisons");
          r.bump("reads");

          if (inverse) {
            [M[i][j], M[i][j + 1]] = [b, a];
            r.push(
              "swap",
              `Échange : ${a} et ${b} se permutent sur la ligne ${i} → la case ${j} vaut ${b} et la case ${j + 1} vaut ${a}.`,
              state({
                swapped: [
                  [i, j],
                  [i, j + 1],
                ],
                aux: [
                  { name: "ligne", value: String(i) },
                  { name: "passe", value: String(passe + 1) },
                ],
              }),
            );
            r.bump("swaps");
            r.bump("assignments", 3);
            echange = true;
          }
        }

        const jFixe = cols - 1 - passe;
        sorted.push(`${i},${jFixe}`);
        if (!echange) {
          for (let j = 0; j <= jFixe; j++) {
            const key = `${i},${j}`;
            if (!sorted.includes(key)) sorted.push(key);
          }
        }
        r.push(
          "pass-end",
          `Fin de la passe ${passe + 1} sur la ligne ${i} : la case (${i}, ${jFixe}) contenant ${M[i][jFixe]} est définitivement à sa place.`,
          state({
            sorted: [...sorted],
            aux: [
              { name: "ligne", value: String(i) },
              { name: "passe", value: String(passe + 1) },
            ],
          }),
        );
      }

      if (!sorted.includes(`${i},0`)) sorted.push(`${i},0`);
      r.push(
        "row-done",
        `La ligne ${i} est entièrement triée : ${rowLine([M[i]])}.`,
        state({ sorted: [...sorted], aux: [{ name: "ligne", value: String(i) }] }),
      );
    }

    const toutes: string[] = [];
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) toutes.push(`${i},${j}`);
    }
    r.push(
      "done",
      `Tri terminé : les ${rows} lignes sont triées en ordre ${ordre}.`,
      state({ sorted: toutes, status: "done" }),
    );
    for (let i = 0; i < rows; i++) {
      r.print(`Ligne ${i} : ${rowLine([M[i]])}`);
    }

    return r.frames;
  },
  code(input) {
    const { rows, cols, values, ordre } = input;
    const js = `[${values.map((row) => `[${row.join(", ")}]`).join(", ")}]`;
    const c = values.map((row) => `{${row.join(", ")}}`).join(", ");
    const op = ordre === "croissant" ? ">" : "<";
    const dernier = cols - 2;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`M ← ${js}`, "start"),
        L(`pour i de 0 à ${rows - 1} faire`, "row"),
        L(`  pour passe de 0 à ${dernier} faire`, "pass"),
        L(`    pour j de 0 à ${dernier} - passe faire`, "inner"),
        L(`      si M[i][j] ${op} M[i][j+1] alors   # dans le mauvais ordre ?`, "compare"),
        L("        temp ← M[i][j]", "swap"),
        L("        M[i][j] ← M[i][j+1]", "swap"),
        L("        M[i][j+1] ← temp", "swap"),
        L("      fin si", "compare"),
        L("    fin pour", "inner-end"),
        L("  fin pour", "pass-end"),
        L("fin pour", "row-done"),
        L(`ecrire(M)   # ordre ${ordre}`, "done"),
        L("Fin", "done"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int M[${rows}][${cols}] = {{${c}}};`, "start"),
        L(`    int lignes = ${rows}, cols = ${cols};`),
        L("    for (int i = 0; i < lignes; i++) {           // chaque ligne", "row"),
        L("        for (int passe = 0; passe < cols - 1; passe++) {", "pass"),
        L("            for (int j = 0; j < cols - 1 - passe; j++) {", "inner"),
        L(`                if (M[i][j] ${op} M[i][j+1]) {     // mauvais ordre ?`, "compare"),
        L("                    int temp = M[i][j];            // échange", "swap"),
        L("                    M[i][j] = M[i][j+1];", "swap"),
        L("                    M[i][j+1] = temp;", "swap"),
        L("                }", "compare"),
        L("            }", "inner-end"),
        L("        }", "pass-end"),
        L("    }", "row-done"),
        L(`    printf("Ordre ${ordre}\\n");`, "done"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`M = ${js}`, "start"),
        L(`for i in range(${rows}):                 # chaque ligne`, "row"),
        L(`    for passe in range(${cols - 1}):`, "pass"),
        L(`        for j in range(${cols - 1} - passe):`, "inner"),
        L(`            if M[i][j] ${op} M[i][j+1]:     # mauvais ordre ?`, "compare"),
        L("                temp = M[i][j]           # échange", "swap"),
        L("                M[i][j] = M[i][j+1]", "swap"),
        L("                M[i][j+1] = temp", "swap"),
        L("print(M)                    # ordre " + ordre, "done"),
      ],
      Java: javaMain([
        L(`int[][] M = {{${c}}};`, "start"),
        L(`int lignes = ${rows}, cols = ${cols};`),
        L("for (int i = 0; i < lignes; i++) {           // chaque ligne", "row"),
        L("    for (int passe = 0; passe < cols - 1; passe++) {", "pass"),
        L("        for (int j = 0; j < cols - 1 - passe; j++) {", "inner"),
        L(`            if (M[i][j] ${op} M[i][j+1]) {     // mauvais ordre ?`, "compare"),
        L("                int temp = M[i][j];            // échange", "swap"),
        L("                M[i][j] = M[i][j+1];", "swap"),
        L("                M[i][j+1] = temp;", "swap"),
        L("            }", "compare"),
        L("        }", "inner-end"),
        L("    }", "pass-end"),
        L("}", "row-done"),
        L(`System.out.println("Ordre ${ordre}");`, "done"),
      ]),
      TypeScript: [
        L(`const M: number[][] = ${js};`, "start"),
        L(`const lignes: number = ${rows}, cols: number = ${cols};`),
        L("for (let i: number = 0; i < lignes; i++) {        // chaque ligne", "row"),
        L("  for (let passe: number = 0; passe < cols - 1; passe++) {", "pass"),
        L("    for (let j: number = 0; j < cols - 1 - passe; j++) {", "inner"),
        L(`      if (M[i][j] ${op} M[i][j + 1]) {        // mauvais ordre ?`, "compare"),
        L("        const temp: number = M[i][j];           // échange", "swap"),
        L("        M[i][j] = M[i][j + 1];", "swap"),
        L("        M[i][j + 1] = temp;", "swap"),
        L("      }", "compare"),
        L("    }", "inner-end"),
        L("  }", "pass-end"),
        L("}", "row-done"),
        L(`console.log("Ordre ${ordre}");`, "done"),
      ],
      JavaScript: [
        L(`const M = ${js};`, "start"),
        L(`const lignes = ${rows}, cols = ${cols};`),
        L("for (let i = 0; i < lignes; i++) {           // chaque ligne", "row"),
        L("  for (let passe = 0; passe < cols - 1; passe++) {", "pass"),
        L("    for (let j = 0; j < cols - 1 - passe; j++) {", "inner"),
        L(`      if (M[i][j] ${op} M[i][j + 1]) {        // mauvais ordre ?`, "compare"),
        L("        const temp = M[i][j];             // échange", "swap"),
        L("        M[i][j] = M[i][j + 1];", "swap"),
        L("        M[i][j + 1] = temp;", "swap"),
        L("      }", "compare"),
        L("    }", "inner-end"),
        L("  }", "pass-end"),
        L("}", "row-done"),
        L(`console.log("Ordre ${ordre}");`, "done"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "swaps", "assignments"],
  inputHint: "dimensions, valeurs et ordre",
};

/* ------------------------------------------------------------------ */
/* 38. Insérer une valeur dans une matrice                             */
/* ------------------------------------------------------------------ */

interface InsererMatriceInput extends MatriceBase {
  position: number;
  valeur: number;
}

export const insererDansUneMatrice: Scenario<InsererMatriceInput> = {
  id: "inserer-dans-une-matrice",
  lesson: 38,
  title: "Insérer une valeur dans une matrice",
  category: "matrices",
  objective:
    "On raisonne « à plat » : la matrice est une suite de cases remplies ligne par ligne. Insérer une valeur, c'est décaler vers la droite toutes les cases à partir de la position, puis écrire la nouvelle valeur. La matrice grandit d'une case.",
  fields: [
    lignesField,
    colonnesField,
    matrixField,
    {
      key: "position",
      label: "Position d'insertion (0 = première case, vision à plat)",
      kind: "text",
      placeholder: "4",
      help: "De 0 à lignes × colonnes.",
    },
    {
      key: "valeur",
      label: "Valeur à insérer",
      kind: "text",
      placeholder: "99",
      help: "Entier inséré dans la matrice.",
    },
  ],
  defaults: {
    lignes: "3",
    colonnes: "3",
    valeurs: "4, 7, 2, 9, 1, 6, 3, 8, 5",
    position: "4",
    valeur: "99",
  },
  validate(raw) {
    const base = parseMatrixBase(raw);
    if (!base.ok) return base;
    const total = base.value.rows * base.value.cols;
    const position = parseNumber(raw.position ?? "", {
      label: "la position d'insertion",
      integers: true,
      min: 0,
      max: total,
    });
    if (!position.ok) return position;
    const valeur = parseNumber(raw.valeur ?? "", {
      label: "la valeur à insérer",
      integers: true,
      min: -999,
      max: 999,
    });
    if (!valeur.ok) return valeur;
    return {
      ok: true,
      value: { ...base.value, position: position.value, valeur: valeur.value },
    };
  },
  generate(input) {
    const r = recorder<MatrixFrame>("matrix");
    const { rows, cols, values, position, valeur } = input;
    const flat0 = values.flat();
    const n = flat0.length;

    const cell = (p: number): [number, number] => [
      Math.floor(p / cols),
      p % cols,
    ];
    const label = (p: number): string =>
      p >= n ? `la fin (${Math.floor(p / cols)}, ${p % cols})` : `(${Math.floor(p / cols)}, ${p % cols})`;
    const auxDe = (k: number) => [
      { name: "position", value: String(position) },
      { name: "valeur", value: String(valeur) },
      { name: "k", value: String(k) },
    ];

    r.push(
      "start",
      `Objectif : insérer ${valeur} à la position ${position}, case ${label(position)}, dans la matrice ${rows} × ${cols} (${n} cases en vision à plat).`,
      matrixContent(values, {
        aux: [
          { name: "position", value: String(position) },
          { name: "valeur", value: String(valeur) },
        ],
      }),
    );

    const T = [...flat0, flat0[n - 1]];
    const lignesApres = Math.ceil(T.length / cols);
    r.push(
      "grow",
      `La matrice grandit d'une case (${T.length} au total). La dernière case reçoit provisoirement la copie de ${flat0[n - 1]} pour démarrer le décalage.${lignesApres > rows ? ` La dernière ligne ne contient que ${T.length - (rows * cols)} case(s).` : ""}`,
      matrixContent(pack(T, cols), { aux: auxDe(n - 1) }),
    );

    r.push(
      "init-k",
      `k ← ${n - 1} : on part de la dernière case pour décaler de droite à gauche.`,
      matrixContent(pack(T, cols), { aux: auxDe(n - 1) }),
    );
    r.bump("assignments");

    for (let k = n - 1; k >= position; k--) {
      const decale = T[k];
      T[k + 1] = T[k];
      r.push(
        "shift",
        `Décalage : la case ${label(k)} contenant ${decale} avance en la case ${label(k + 1)}.`,
        matrixContent(pack(T, cols), {
          compared: [cell(k), cell(k + 1)],
          aux: auxDe(k),
        }),
      );
      r.bump("iterations");
      r.bump("assignments");
      r.bump("reads");
    }

    const remplace = T[position];
    T[position] = valeur;
    r.push(
      "write",
      `Écriture : la case ${label(position)} reçoit ${valeur} (elle contenait ${remplace}, décalée plus loin).`,
      matrixContent(pack(T, cols), { active: cell(position), aux: auxDe(position) }),
    );
    r.bump("assignments");

    const finales = pack(T, cols);
    r.push(
      "done",
      `Insertion terminée : ${T.length} cases réparties en ${finales.length} ligne(s). La vision à plat contient ${valeur} en position ${position}.`,
      matrixContent(finales, { aux: auxDe(position), status: "done" }),
    );
    finales.forEach((row, i) => r.print(`Ligne ${i} : ${rowLine([row])}`));

    return r.frames;
  },
  code(input) {
    const { values, position, valeur } = input;
    const flat = values.flat();
    const arr = flat.join(", ");
    const n = flat.length;
    const fin = [...flat];
    fin.splice(position, 0, valeur);
    const res = pack(fin, values[0].length)
      .map((row) => `[${row.join(", ")}]`)
      .join(" ");
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${arr}]   # vision à plat de la matrice`, "start"),
        L(`position ← ${position}`, "start"),
        L(`valeur ← ${valeur}`, "start"),
        L(`T ← [${arr}, ${flat[n - 1]}]   # case préparée en fin`, "grow"),
        L(`k ← ${n - 1}`, "init-k"),
        L(`tant que k ≥ ${position} faire`, "init-k"),
        L("  T[k+1] ← T[k]        # décalage vers la droite", "shift"),
        L("  k ← k - 1", "shift"),
        L("fin tant que", "write"),
        L(`T[${position}] ← ${valeur}`, "write"),
        L(`ecrire(T)            # lignes : ${res}`, "done"),
        L("Fin", "done"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${arr}, ${flat[n - 1]}};   // vision à plat`, "grow"),
        L(`    int n = ${n + 1};`),
        L(`    int position = ${position};`, "start"),
        L(`    int valeur = ${valeur};`, "start"),
        L(`    for (int k = ${n - 1}; k >= position; k--) {   // décalage`, "init-k"),
        L("        T[k + 1] = T[k];              // on pousse vers la droite", "shift"),
        L("    }", "write"),
        L("    T[position] = valeur;              // écriture", "write"),
        L(`    printf("Lignes : ${res}\\n");`, "done"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${arr}]     # vision à plat de la matrice`, "start"),
        L(`position = ${position}`, "start"),
        L(`valeur = ${valeur}`, "start"),
        L("T.append(T[-1])         # case préparée en fin", "grow"),
        L(`k = ${n - 1}`, "init-k"),
        L(`while k >= ${position}:`, "init-k"),
        L("    T[k + 1] = T[k]      # décalage vers la droite", "shift"),
        L("    k = k - 1", "shift"),
        L(`T[position] = valeur`, "write"),
        L(`print("Lignes :", T)     # ${res}`, "done"),
      ],
      Java: javaMain([
        L(`int[] T = {${arr}, ${flat[n - 1]}};   // vision à plat`, "grow"),
        L(`int position = ${position};`, "start"),
        L(`int valeur = ${valeur};`, "start"),
        L(`for (int k = ${n - 1}; k >= position; k--) {   // décalage`, "init-k"),
        L("    T[k + 1] = T[k];              // on pousse vers la droite", "shift"),
        L("}", "write"),
        L("T[position] = valeur;              // écriture", "write"),
        L(`System.out.println("Lignes : ${res}");`, "done"),
      ]),
      TypeScript: [
        L(`const T: number[] = [${arr}];   // vision à plat`, "start"),
        L(`const position: number = ${position};`, "start"),
        L(`const valeur: number = ${valeur};`, "start"),
        L(`T.push(T[T.length - 1]);     // case préparée en fin`, "grow"),
        L(`let k: number = ${n - 1};`, "init-k"),
        L(`while (k >= position) {`, "init-k"),
        L("  T[k + 1] = T[k];          // décalage vers la droite", "shift"),
        L("  k = k - 1;", "shift"),
        L("}", "write"),
        L(`T[position] = valeur;        // écriture`, "write"),
        L(`console.log("Lignes :", T);   // ${res}`, "done"),
      ],
      JavaScript: [
        L(`const T = [${arr}];   // vision à plat`, "start"),
        L(`const position = ${position};`, "start"),
        L(`const valeur = ${valeur};`, "start"),
        L(`T.push(T[T.length - 1]);     // case préparée en fin`, "grow"),
        L(`let k = ${n - 1};`, "init-k"),
        L(`while (k >= position) {`, "init-k"),
        L("  T[k + 1] = T[k];          // décalage vers la droite", "shift"),
        L("  k = k - 1;", "shift"),
        L("}", "write"),
        L(`T[position] = valeur;        // écriture`, "write"),
        L(`console.log("Lignes :", T);   // ${res}`, "done"),
      ],
    };
  },
  counters: ["iterations", "assignments", "reads"],
  inputHint: "dimensions, valeurs, position et valeur",
};

/* ------------------------------------------------------------------ */
/* 39. Supprimer une valeur d'une matrice                              */
/* ------------------------------------------------------------------ */

interface SupprimerMatriceInput extends MatriceBase {
  position: number;
}

export const supprimerDansUneMatrice: Scenario<SupprimerMatriceInput> = {
  id: "supprimer-dans-une-matrice",
  lesson: 39,
  title: "Supprimer une valeur d'une matrice",
  category: "matrices",
  objective:
    "Toujours en vision à plat : on décale vers la gauche toutes les cases qui suivent la position, puis la matrice perd une case. Les lignes sont recalculées à la fin.",
  fields: [
    lignesField,
    colonnesField,
    matrixField,
    {
      key: "position",
      label: "Position à supprimer (0 = première case, vision à plat)",
      kind: "text",
      placeholder: "3",
      help: "De 0 à lignes × colonnes - 1.",
    },
  ],
  defaults: {
    lignes: "3",
    colonnes: "3",
    valeurs: "4, 7, 2, 9, 1, 6, 3, 8, 5",
    position: "3",
  },
  validate(raw) {
    const base = parseMatrixBase(raw);
    if (!base.ok) return base;
    const total = base.value.rows * base.value.cols;
    const position = parseNumber(raw.position ?? "", {
      label: "la position de suppression",
      integers: true,
      min: 0,
      max: total - 1,
    });
    if (!position.ok) return position;
    return { ok: true, value: { ...base.value, position: position.value } };
  },
  generate(input) {
    const r = recorder<MatrixFrame>("matrix");
    const { cols, values, position } = input;
    const flat0 = values.flat();
    const n = flat0.length;
    const T = [...flat0];

    const cell = (p: number): [number, number] => [
      Math.floor(p / cols),
      p % cols,
    ];
    const label = (p: number): string =>
      `(${Math.floor(p / cols)}, ${p % cols})`;
    const auxDe = (k: number) => [
      { name: "position", value: String(position) },
      { name: "k", value: String(k) },
    ];

    r.push(
      "start",
      `Objectif : supprimer la case ${label(position)} contenant ${flat0[position]} (${n} cases en vision à plat). On décale vers la gauche les cases qui la suivent.`,
      matrixContent(values, {
        aux: [{ name: "position", value: String(position) }],
      }),
    );

    r.push(
      "init-k",
      `k ← ${position} : on part de la position pour décaler de gauche à droite.`,
      matrixContent(values, { aux: auxDe(position) }),
    );
    r.bump("assignments");

    for (let k = position; k <= n - 2; k++) {
      const decale = T[k + 1];
      T[k] = T[k + 1];
      r.push(
        "shift",
        `Décalage : la case ${label(k)} reçoit ${decale} venu de la case ${label(k + 1)}.`,
        matrixContent(pack(T, cols), {
          compared: [cell(k), cell(k + 1)],
          aux: auxDe(k),
        }),
      );
      r.bump("iterations");
      r.bump("assignments");
      r.bump("reads");
    }

    const finales = T.slice(0, n - 1);
    const lignesFinales = pack(finales, cols);
    r.push(
      "shrink",
      `La dernière case (copie obsolète) est retirée : il reste ${finales.length} cases réparties en ${lignesFinales.length} ligne(s).`,
      matrixContent(lignesFinales, { aux: auxDe(n - 2) }),
    );

    r.push(
      "done",
      `Suppression terminée : la case ${label(position)} ne contient plus ${flat0[position]} mais ${finales[position]}.`,
      matrixContent(lignesFinales, { aux: auxDe(n - 2), status: "done" }),
    );
    lignesFinales.forEach((row, i) => r.print(`Ligne ${i} : ${rowLine([row])}`));

    return r.frames;
  },
  code(input) {
    const { values, position } = input;
    const flat = values.flat();
    const arr = flat.join(", ");
    const n = flat.length;
    const fin = flat.filter((_, i) => i !== position);
    const res = pack(fin, values[0].length)
      .map((row) => `[${row.join(", ")}]`)
      .join(" ");
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${arr}]   # vision à plat de la matrice`, "start"),
        L(`position ← ${position}`, "start"),
        L(`k ← ${position}`, "init-k"),
        L(`tant que k ≤ ${n - 2} faire`, "init-k"),
        L("  T[k] ← T[k+1]        # décalage vers la gauche", "shift"),
        L("  k ← k + 1", "shift"),
        L("fin tant que", "shrink"),
        L("retirer la dernière case", "shrink"),
        L(`ecrire(T)            # lignes : ${res}`, "done"),
        L("Fin", "done"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${arr}};   // vision à plat`, "start"),
        L(`    int n = ${n};`),
        L(`    int position = ${position};`, "start"),
        L(`    for (int k = position; k <= n - 2; k++) {   // décalage`, "init-k"),
        L("        T[k] = T[k + 1];              // on tire vers la gauche", "shift"),
        L("    }", "shrink"),
        L("    n = n - 1;                       // la matrice perd une case", "shrink"),
        L(`    printf("Lignes : ${res}\\n");`, "done"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${arr}]     # vision à plat de la matrice`, "start"),
        L(`position = ${position}`, "start"),
        L(`k = ${position}`, "init-k"),
        L(`while k <= ${n - 2}:`, "init-k"),
        L("    T[k] = T[k + 1]      # décalage vers la gauche", "shift"),
        L("    k = k + 1", "shift"),
        L("T.pop()                # la matrice perd une case", "shrink"),
        L(`print("Lignes :", T)     # ${res}`, "done"),
      ],
      Java: javaMain([
        L(`int[] T = {${arr}};   // vision à plat`, "start"),
        L(`int n = ${n};`, "start"),
        L(`int position = ${position};`, "start"),
        L(`for (int k = position; k <= n - 2; k++) {   // décalage`, "init-k"),
        L("    T[k] = T[k + 1];              // on tire vers la gauche", "shift"),
        L("}", "shrink"),
        L("n = n - 1;                       // la matrice perd une case", "shrink"),
        L(`System.out.println("Lignes : ${res}");`, "done"),
      ]),
      TypeScript: [
        L(`const T: number[] = [${arr}];   // vision à plat`, "start"),
        L(`const position: number = ${position};`, "start"),
        L(`let k: number = ${position};`, "init-k"),
        L(`while (k <= ${n - 2}) {`, "init-k"),
        L("  T[k] = T[k + 1];          // décalage vers la gauche", "shift"),
        L("  k = k + 1;", "shift"),
        L("}", "shrink"),
        L("T.pop();                   // la matrice perd une case", "shrink"),
        L(`console.log("Lignes :", T);   // ${res}`, "done"),
      ],
      JavaScript: [
        L(`const T = [${arr}];   // vision à plat`, "start"),
        L(`const position = ${position};`, "start"),
        L(`let k = ${position};`, "init-k"),
        L(`while (k <= ${n - 2}) {`, "init-k"),
        L("  T[k] = T[k + 1];          // décalage vers la gauche", "shift"),
        L("  k = k + 1;", "shift"),
        L("}", "shrink"),
        L("T.pop();                   // la matrice perd une case", "shrink"),
        L(`console.log("Lignes :", T);   // ${res}`, "done"),
      ],
    };
  },
  counters: ["iterations", "assignments", "reads"],
  inputHint: "dimensions, valeurs et position",
};
