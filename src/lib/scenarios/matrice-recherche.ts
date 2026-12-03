import { parseNumber, parseNumberList } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type { AuxVar, MatrixFrame } from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type ParseResult, type Scenario } from "./types";

/* ------------------------------------------------------------------ */
/* Données communes aux deux scénarios                                 */
/* ------------------------------------------------------------------ */

interface MatriceBaseInput {
  rows: number;
  cols: number;
  values: number[][];
  cible: number;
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

const matrixField = (placeholder: string) => ({
  key: "valeurs",
  label: "Valeurs de la matrice (remplissage ligne par ligne)",
  kind: "text" as const,
  placeholder,
  help: "Le nombre de valeurs doit être exactement lignes × colonnes.",
});

const cibleField = (placeholder: string) => ({
  key: "cible",
  label: "Valeur recherchée",
  kind: "text" as const,
  placeholder,
  help: "La valeur à trouver dans la matrice.",
});

/** Lit dimensions, valeurs et cible, puis construit la matrice ligne par ligne. */
const parseMatriceInput = (
  raw: Record<string, string>,
): ParseResult<MatriceBaseInput> => {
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

  const cible = parseNumber(raw.cible ?? "", {
    label: "la valeur recherchée",
    integers: true,
    min: -999,
    max: 999,
  });
  if (!cible.ok) return cible;

  const values: number[][] = [];
  for (let i = 0; i < rows.value; i++) {
    values.push(list.value.slice(i * cols.value, (i + 1) * cols.value));
  }
  return {
    ok: true,
    value: { rows: rows.value, cols: cols.value, values, cible: cible.value },
  };
};

/* ------------------------------------------------------------------ */
/* 37. Recherche séquentielle dans une matrice                         */
/* ------------------------------------------------------------------ */

export const rechercheSequentielleMatrice: Scenario<MatriceBaseInput> = {
  id: "recherche-sequentielle-matrice",
  lesson: 37,
  title: "Recherche séquentielle dans une matrice",
  category: "matrices",
  objective:
    "On examine les cellules une par une, ligne par ligne, comme s'il s'agissait d'un tableau à plat : chaque valeur est comparée à la cible jusqu'à la trouver ou atteindre la fin de la matrice. Aucun tri n'est nécessaire.",
  fields: [
    lignesField,
    colonnesField,
    matrixField("5, 12, 7, 3, 9, 1, 6, 2, 11, 8, 4, 10"),
    cibleField("6"),
  ],
  defaults: {
    lignes: "3",
    colonnes: "4",
    valeurs: "5, 12, 7, 3, 9, 1, 6, 2, 11, 8, 4, 10",
    cible: "6",
  },
  validate(raw) {
    return parseMatriceInput(raw);
  },
  generate(input) {
    const r = recorder<MatrixFrame>("matrix");
    const { rows, cols, values, cible } = input;

    const base = (): FrameContent<MatrixFrame> => ({
      rows,
      cols,
      values,
      active: null,
      visited: [],
      aux: [],
      status: "run",
    });

    const auxDe = (
      i: number | null,
      j: number | null,
      trouve: boolean,
    ): AuxVar[] => {
      const a: AuxVar[] = [{ name: "cible", value: String(cible) }];
      if (i !== null) a.push({ name: "i", value: String(i) });
      if (j !== null) a.push({ name: "j", value: String(j) });
      a.push({ name: "trouvé", value: trouve ? "vrai" : "faux" });
      return a;
    };

    const visited: string[] = [];
    let trouve = false;

    r.push(
      "start",
      `Objectif : trouver la valeur ${cible} en examinant les cellules une par une, ligne par ligne. Aucun tri n'est nécessaire.`,
      { ...base(), aux: [{ name: "cible", value: String(cible) }] },
    );

    for (let i = 0; i < rows && !trouve; i++) {
      for (let j = 0; j < cols && !trouve; j++) {
        const v = values[i][j];
        visited.push(`${i},${j}`);
        r.push("scan", `On examine M[${i}][${j}] = ${v} : ${v} = ${cible} ?`, {
          ...base(),
          active: [i, j],
          visited: [...visited],
          aux: auxDe(i, j, false),
        });

        const egal = v === cible;
        r.push(
          "compare",
          egal
            ? `Comparaison : M[${i}][${j}] = ${v} et cible = ${cible} → égaux !`
            : `Comparaison : M[${i}][${j}] = ${v} et cible = ${cible} → différents, on continue.`,
          {
            ...base(),
            active: [i, j],
            visited: [...visited],
            aux: auxDe(i, j, false),
          },
        );
        r.bump("iterations");
        r.bump("comparisons");
        r.bump("reads");

        if (egal) {
          trouve = true;
          r.print(`Valeur trouvée en (${i}, ${j})`);
          r.push(
            "found",
            `Valeur trouvée en (${i}, ${j}) : trouvé ← vrai, la recherche s'arrête.`,
            {
              ...base(),
              active: [i, j],
              visited: [...visited],
              status: "found",
              aux: auxDe(i, j, true),
            },
          );
        }
      }
    }

    if (!trouve) {
      r.print("Valeur introuvable");
      r.push(
        "notfound",
        `Les ${rows * cols} cellules ont été examinées sans résultat : ${cible} n'est pas dans la matrice.`,
        {
          ...base(),
          visited: [...visited],
          status: "notfound",
          aux: auxDe(null, null, false),
        },
      );
    }

    return r.frames;
  },
  code(input) {
    const { rows, cols, values, cible } = input;
    const grid = values.map((row) => `{${row.join(", ")}}`).join(", ");
    const jsGrid = values.map((row) => `[${row.join(", ")}]`).join(", ");
    const flat = values.flat().join(", ");

    return {
      Pseudocode: [
        L("Début", "start"),
        L(`M ← matrice ${rows} × ${cols} : [${flat}]`, "start"),
        L(`cible ← ${cible}`, "start"),
        L("trouvé ← faux", "start"),
        L("i ← 0", "start"),
        L(`tant que i < ${rows} et trouvé = faux faire`, "scan"),
        L("  j ← 0", "scan"),
        L(`  tant que j < ${cols} et trouvé = faux faire`, "scan"),
        L("    examiner M[i][j]   # la cellule (i, j)", "scan"),
        L(`    si M[i][j] = ${cible} alors`, "compare"),
        L("      trouvé ← vrai", "found"),
        L("      ecrire((i, j))   # position de la valeur", "found"),
        L("    fin si", "compare"),
        L("    j ← j + 1", "scan"),
        L("  fin tant que", "scan"),
        L("  i ← i + 1", "scan"),
        L("fin tant que", "scan"),
        L(`si trouvé = faux alors ecrire("Valeur introuvable")`, "notfound"),
        L("Fin", "notfound"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#include <stdbool.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int M[${rows}][${cols}] = {${grid}};`, "start"),
        L(`    int cible = ${cible};`, "start"),
        L("    bool trouve = false;", "start"),
        L("    int i, j;"),
        L(`    for (i = 0; i < ${rows} && !trouve; i++) {   // ligne i`, "scan"),
        L(`        for (j = 0; j < ${cols} && !trouve; j++) {   // colonne j`, "scan"),
        L("            int v = M[i][j];                  // la cellule (i, j)", "scan"),
        L("            if (v == cible) {                  // valeur trouvée ?", "compare"),
        L("                trouve = true;               // recherche réussie", "found"),
        L('                printf("Valeur trouvée en (%d, %d)\\n", i, j);', "found"),
        L("            }", "compare"),
        L("        }", "scan"),
        L("    }", "scan"),
        L('    if (!trouve) printf("Valeur introuvable\\n");   // valeur absente', "notfound"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`M = [${values.map((row) => `[${row.join(", ")}]`).join(", ")}]`, "start"),
        L(`cible = ${cible}`, "start"),
        L("trouve = False", "start"),
        L("i = 0", "start"),
        L(`while i < ${rows} and not trouve:`, "scan"),
        L("    j = 0", "scan"),
        L(`    while j < ${cols} and not trouve:`, "scan"),
        L("        v = M[i][j]                    # la cellule (i, j)", "scan"),
        L("        if v == cible:                  # valeur trouvée ?", "compare"),
        L("            trouve = True              # recherche réussie", "found"),
        L('            print(f"Valeur trouvée en ({i}, {j})")', "found"),
        L("        j = j + 1", "scan"),
        L("    i = i + 1", "scan"),
        L("if not trouve:", "notfound"),
        L('    print("Valeur introuvable")        # valeur absente', "notfound"),
      ],
      Java: javaMain([
        L(`int[][] M = {${grid}};`, "start"),
        L(`int cible = ${cible};`, "start"),
        L("boolean trouve = false;", "start"),
        L(`for (int i = 0; i < ${rows} && !trouve; i++) {   // ligne i`, "scan"),
        L(`    for (int j = 0; j < ${cols} && !trouve; j++) {   // colonne j`, "scan"),
        L("        int v = M[i][j];                  // la cellule (i, j)", "scan"),
        L("        if (v == cible) {                  // valeur trouvée ?", "compare"),
        L("            trouve = true;               // recherche réussie", "found"),
        L('            System.out.println("Valeur trouvée en (" + i + ", " + j + ")");', "found"),
        L("        }", "compare"),
        L("    }", "scan"),
        L("}", "scan"),
        L('if (!trouve) System.out.println("Valeur introuvable");   // valeur absente', "notfound"),
      ]),
      TypeScript: [
        L(`const M: number[][] = [${jsGrid}];`, "start"),
        L(`const cible: number = ${cible};`, "start"),
        L("let trouve: boolean = false;", "start"),
        L("let i: number = 0;", "start"),
        L(`while (i < ${rows} && !trouve) {           // ligne i`, "scan"),
        L("  let j: number = 0;", "scan"),
        L(`  while (j < ${cols} && !trouve) {         // colonne j`, "scan"),
        L("    const v: number = M[i][j];             // la cellule (i, j)", "scan"),
        L("    if (v === cible) {                     // valeur trouvée ?", "compare"),
        L("      trouve = true;                      // recherche réussie", "found"),
        L("      console.log(`Valeur trouvée en (${i}, ${j})`);", "found"),
        L("    }", "compare"),
        L("    j = j + 1;", "scan"),
        L("  }", "scan"),
        L("  i = i + 1;", "scan"),
        L("}", "scan"),
        L('if (!trouve) console.log("Valeur introuvable");   // valeur absente', "notfound"),
      ],
      JavaScript: [
        L(`const M = [${jsGrid}];`, "start"),
        L(`const cible = ${cible};`, "start"),
        L("let trouve = false;", "start"),
        L("let i = 0;", "start"),
        L(`while (i < ${rows} && !trouve) {           // ligne i`, "scan"),
        L("  let j = 0;", "scan"),
        L(`  while (j < ${cols} && !trouve) {         // colonne j`, "scan"),
        L("    const v = M[i][j];                    // la cellule (i, j)", "scan"),
        L("    if (v === cible) {                     // valeur trouvée ?", "compare"),
        L("      trouve = true;                      // recherche réussie", "found"),
        L("      console.log(`Valeur trouvée en (${i}, ${j})`);", "found"),
        L("    }", "compare"),
        L("    j = j + 1;", "scan"),
        L("  }", "scan"),
        L("  i = i + 1;", "scan"),
        L("}", "scan"),
        L('if (!trouve) console.log("Valeur introuvable");   // valeur absente', "notfound"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "reads"],
  inputHint: "dimensions, valeurs et cible",
};

/* ------------------------------------------------------------------ */
/* 38. Recherche dichotomique dans une matrice                         */
/* ------------------------------------------------------------------ */

export const rechercheDichotomiqueMatrice: Scenario<MatriceBaseInput> = {
  id: "recherche-dichotomique-matrice",
  lesson: 38,
  title: "Recherche dichotomique dans une matrice",
  category: "matrices",
  objective:
    "Chaque ligne de la matrice est triée en ordre croissant. On applique la dichotomie (gauche, milieu, droite) sur les colonnes de la ligne 1 ; si la valeur n'est pas dans cette ligne, on passe à la ligne suivante.",
  fields: [
    lignesField,
    colonnesField,
    matrixField("1, 4, 7, 9, 12, 3, 6, 8, 11, 15, 10, 13, 14, 18, 21"),
    cibleField("11"),
  ],
  defaults: {
    lignes: "3",
    colonnes: "5",
    valeurs: "1, 4, 7, 9, 12, 3, 6, 8, 11, 15, 10, 13, 14, 18, 21",
    cible: "11",
  },
  validate(raw) {
    const parsed = parseMatriceInput(raw);
    if (!parsed.ok) return parsed;

    const { values } = parsed.value;
    for (let i = 0; i < values.length; i++) {
      const ligne = values[i];
      for (let k = 1; k < ligne.length; k++) {
        if (ligne[k] <= ligne[k - 1]) {
          return {
            ok: false,
            errors: [
              `La ligne ${i + 1} n'est pas triée en ordre croissant : elle contient ${ligne.join(", ")} — la valeur ${ligne[k]} (colonne ${k + 1}) n'est pas plus grande que ${ligne[k - 1]}. La recherche dichotomique exige des lignes triées.`,
            ],
          };
        }
      }
    }
    return parsed;
  },
  generate(input) {
    const r = recorder<MatrixFrame>("matrix");
    const { rows, cols, values, cible } = input;

    const base = (): FrameContent<MatrixFrame> => ({
      rows,
      cols,
      values,
      active: null,
      visited: [],
      aux: [],
      status: "run",
    });

    const auxDe = (
      ligne: number | null,
      g: number | null,
      d: number | null,
      m: number | null,
      trouve: boolean,
    ): AuxVar[] => {
      const a: AuxVar[] = [{ name: "cible", value: String(cible) }];
      if (ligne !== null) a.push({ name: "ligne", value: String(ligne) });
      if (g !== null) a.push({ name: "gauche", value: String(g) });
      if (d !== null) a.push({ name: "droite", value: String(d) });
      a.push({ name: "milieu", value: m === null ? "—" : String(m) });
      a.push({ name: "trouvé", value: trouve ? "vrai" : "faux" });
      return a;
    };

    const visited: string[] = [];
    let trouve = false;

    r.push(
      "start",
      `Objectif : trouver ${cible} dans une matrice dont chaque ligne est triée en ordre croissant. On dichotomise dans une ligne, puis on passe à la suivante.`,
      { ...base(), aux: [{ name: "cible", value: String(cible) }] },
    );

    for (let i = 0; i < rows && !trouve; i++) {
      let gauche = 0;
      let droite = cols - 1;

      r.push(
        "row",
        `Ligne ${i} : on applique la dichotomie sur ses colonnes (gauche ← 0, droite ← ${cols - 1}).`,
        {
          ...base(),
          active: [i, 0],
          visited: [...visited],
          aux: auxDe(i, gauche, droite, null, false),
        },
      );

      while (gauche <= droite && !trouve) {
        r.push(
          "cond",
          `Condition : gauche (${gauche}) ≤ droite (${droite}) ? ${
            gauche <= droite
              ? "Oui, il reste des candidats dans la ligne."
              : "Non, la ligne est épuisée."
          }`,
          {
            ...base(),
            active: [i, 0],
            visited: [...visited],
            aux: auxDe(i, gauche, droite, null, false),
          },
        );

        const milieu = Math.floor((gauche + droite) / 2);
        if (!visited.includes(`${i},${milieu}`)) visited.push(`${i},${milieu}`);
        r.push(
          "mid",
          `milieu ← (${gauche} + ${droite}) / 2 = ${milieu}. On examine M[${i}][${milieu}].`,
          {
            ...base(),
            active: [i, milieu],
            visited: [...visited],
            aux: auxDe(i, gauche, droite, milieu, false),
          },
        );

        const v = values[i][milieu];
        const egal = v === cible;
        r.push(
          "compare",
          egal
            ? `Comparaison : M[${i}][${milieu}] = ${v} et cible = ${cible} → égaux !`
            : v < cible
              ? `Comparaison : M[${i}][${milieu}] = ${v} < cible = ${cible} : la valeur cherchée est plus à droite.`
              : `Comparaison : M[${i}][${milieu}] = ${v} > cible = ${cible} : la valeur cherchée est plus à gauche.`,
          {
            ...base(),
            active: [i, milieu],
            visited: [...visited],
            aux: auxDe(i, gauche, droite, milieu, false),
          },
        );
        r.bump("iterations");
        r.bump("comparisons");
        r.bump("reads");

        if (egal) {
          trouve = true;
          r.print(`Valeur trouvée en (${i}, ${milieu})`);
          r.push(
            "found",
            `Valeur trouvée en (${i}, ${milieu}) : trouvé ← vrai, la recherche s'arrête.`,
            {
              ...base(),
              active: [i, milieu],
              visited: [...visited],
              status: "found",
              aux: auxDe(i, gauche, droite, milieu, true),
            },
          );
        } else if (v < cible) {
          gauche = milieu + 1;
          r.push(
            "right",
            `M[${i}][${milieu}] = ${v} < ${cible} : gauche ← milieu + 1 = ${gauche}.`,
            {
              ...base(),
              active: [i, milieu],
              visited: [...visited],
              aux: auxDe(i, gauche, droite, milieu, false),
            },
          );
          r.bump("assignments");
        } else {
          droite = milieu - 1;
          r.push(
            "left",
            `M[${i}][${milieu}] = ${v} > ${cible} : droite ← milieu - 1 = ${droite}.`,
            {
              ...base(),
              active: [i, milieu],
              visited: [...visited],
              aux: auxDe(i, gauche, droite, milieu, false),
            },
          );
          r.bump("assignments");
        }
      }

      if (!trouve) {
        r.push(
          "row-miss",
          `Valeur absente de la ligne ${i}, on continue avec la ligne suivante.`,
          {
            ...base(),
            visited: [...visited],
            aux: auxDe(i, gauche, droite, null, false),
          },
        );
      }
    }

    if (!trouve) {
      r.print("Valeur introuvable");
      r.push(
        "notfound",
        `Toutes les lignes ont été parcourues : ${cible} n'est pas dans la matrice.`,
        {
          ...base(),
          visited: [...visited],
          status: "notfound",
          aux: auxDe(null, null, null, null, false),
        },
      );
    }

    return r.frames;
  },
  code(input) {
    const { rows, cols, values, cible } = input;
    const grid = values.map((row) => `{${row.join(", ")}}`).join(", ");
    const jsGrid = values.map((row) => `[${row.join(", ")}]`).join(", ");
    const flat = values.flat().join(", ");
    const dernier = cols - 1;

    return {
      Pseudocode: [
        L("Début", "start"),
        L(`M ← matrice ${rows} × ${cols} : [${flat}]   # chaque ligne est triée`, "start"),
        L(`cible ← ${cible}`, "start"),
        L("trouvé ← faux", "start"),
        L(`pour i de 0 à ${rows - 1} faire`, "row"),
        L("  gauche ← 0", "row"),
        L(`  droite ← ${dernier}`, "row"),
        L("  tant que gauche ≤ droite et trouvé = faux faire", "cond"),
        L("    milieu ← (gauche + droite) / 2", "mid"),
        L(`    si M[i][milieu] = ${cible} alors`, "compare"),
        L("      trouvé ← vrai", "found"),
        L("      ecrire((i, milieu))   # position de la valeur", "found"),
        L(`    sinon si M[i][milieu] < ${cible} alors`, "compare"),
        L("      gauche ← milieu + 1   # moitié gauche éliminée", "right"),
        L("    sinon", "compare"),
        L("      droite ← milieu - 1   # moitié droite éliminée", "left"),
        L("    fin si", "compare"),
        L("  fin tant que", "cond"),
        L("  # ligne i : valeur absente, on passe à la ligne suivante", "row-miss"),
        L("fin pour", "row"),
        L(`si trouvé = faux alors ecrire("Valeur introuvable")`, "notfound"),
        L("Fin", "notfound"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#include <stdbool.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int M[${rows}][${cols}] = {${grid}};   // chaque ligne est triée`, "start"),
        L(`    int cible = ${cible};`, "start"),
        L("    bool trouve = false;", "start"),
        L("    int i, gauche, droite, milieu;"),
        L(`    for (i = 0; i < ${rows} && !trouve; i++) {   // ligne i`, "row"),
        L("        gauche = 0;                    // début de la ligne", "row"),
        L(`        droite = ${dernier};                     // fin de la ligne`, "row"),
        L("        while (gauche <= droite && !trouve) {   // dichotomie", "cond"),
        L("            milieu = (gauche + droite) / 2;   // colonne du milieu", "mid"),
        L("            if (M[i][milieu] == cible) {       // bonne valeur ?", "compare"),
        L("                trouve = true;               // recherche réussie", "found"),
        L('                printf("Valeur trouvée en (%d, %d)\\n", i, milieu);', "found"),
        L("            } else if (M[i][milieu] < cible) {", "compare"),
        L("                gauche = milieu + 1;         // moitié gauche éliminée", "right"),
        L("            } else {", "compare"),
        L("                droite = milieu - 1;         // moitié droite éliminée", "left"),
        L("            }", "compare"),
        L("        }", "cond"),
        L("        // ligne i : valeur absente, on passe à la ligne suivante", "row-miss"),
        L("    }", "row"),
        L('    if (!trouve) printf("Valeur introuvable\\n");   // valeur absente', "notfound"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`M = [${values.map((row) => `[${row.join(", ")}]`).join(", ")}]   # chaque ligne est triée`, "start"),
        L(`cible = ${cible}`, "start"),
        L("trouve = False", "start"),
        L(`for i in range(${rows}):                    # ligne i`, "row"),
        L("    gauche = 0                        # début de la ligne", "row"),
        L(`    droite = ${dernier}                        # fin de la ligne`, "row"),
        L("    while gauche <= droite and not trouve:   # dichotomie", "cond"),
        L("        milieu = (gauche + droite) // 2   # colonne du milieu", "mid"),
        L("        if M[i][milieu] == cible:           # bonne valeur ?", "compare"),
        L("            trouve = True                # recherche réussie", "found"),
        L('            print(f"Valeur trouvée en ({i}, {milieu})")', "found"),
        L("        elif M[i][milieu] < cible:", "compare"),
        L("            gauche = milieu + 1          # moitié gauche éliminée", "right"),
        L("        else:", "compare"),
        L("            droite = milieu - 1          # moitié droite éliminée", "left"),
        L("    # ligne i : valeur absente, on passe à la ligne suivante", "row-miss"),
        L("if not trouve:", "notfound"),
        L('    print("Valeur introuvable")          # valeur absente', "notfound"),
      ],
      Java: javaMain([
        L(`int[][] M = {${grid}};   // chaque ligne est triée`, "start"),
        L(`int cible = ${cible};`, "start"),
        L("boolean trouve = false;", "start"),
        L(`for (int i = 0; i < ${rows} && !trouve; i++) {   // ligne i`, "row"),
        L("    int gauche = 0;                    // début de la ligne", "row"),
        L(`    int droite = ${dernier};                     // fin de la ligne`, "row"),
        L("    while (gauche <= droite && !trouve) {   // dichotomie", "cond"),
        L("        int milieu = (gauche + droite) / 2;   // colonne du milieu", "mid"),
        L("        if (M[i][milieu] == cible) {           // bonne valeur ?", "compare"),
        L("            trouve = true;                // recherche réussie", "found"),
        L('            System.out.println("Valeur trouvée en (" + i + ", " + milieu + ")");', "found"),
        L("        } else if (M[i][milieu] < cible) {", "compare"),
        L("            gauche = milieu + 1;          // moitié gauche éliminée", "right"),
        L("        } else {", "compare"),
        L("            droite = milieu - 1;          // moitié droite éliminée", "left"),
        L("        }", "compare"),
        L("    }", "cond"),
        L("    // ligne i : valeur absente, on passe à la ligne suivante", "row-miss"),
        L("}", "row"),
        L('if (!trouve) System.out.println("Valeur introuvable");   // valeur absente', "notfound"),
      ]),
      TypeScript: [
        L(`const M: number[][] = [${jsGrid}];   // chaque ligne est triée`, "start"),
        L(`const cible: number = ${cible};`, "start"),
        L("let trouve: boolean = false;", "start"),
        L(`for (let i: number = 0; i < ${rows} && !trouve; i++) {   // ligne i`, "row"),
        L("  let gauche: number = 0;              // début de la ligne", "row"),
        L(`  let droite: number = ${dernier};              // fin de la ligne`, "row"),
        L("  while (gauche <= droite && !trouve) {   // dichotomie", "cond"),
        L("    const milieu: number = Math.floor((gauche + droite) / 2);   // colonne du milieu", "mid"),
        L("    if (M[i][milieu] === cible) {           // bonne valeur ?", "compare"),
        L("      trouve = true;                      // recherche réussie", "found"),
        L("      console.log(`Valeur trouvée en (${i}, ${milieu})`);", "found"),
        L("    } else if (M[i][milieu] < cible) {", "compare"),
        L("      gauche = milieu + 1;                // moitié gauche éliminée", "right"),
        L("    } else {", "compare"),
        L("      droite = milieu - 1;                // moitié droite éliminée", "left"),
        L("    }", "compare"),
        L("  }", "cond"),
        L("  // ligne i : valeur absente, on passe à la ligne suivante", "row-miss"),
        L("}", "row"),
        L('if (!trouve) console.log("Valeur introuvable");   // valeur absente', "notfound"),
      ],
      JavaScript: [
        L(`const M = [${jsGrid}];   // chaque ligne est triée`, "start"),
        L(`const cible = ${cible};`, "start"),
        L("let trouve = false;", "start"),
        L(`for (let i = 0; i < ${rows} && !trouve; i++) {   // ligne i`, "row"),
        L("  let gauche = 0;              // début de la ligne", "row"),
        L(`  let droite = ${dernier};              // fin de la ligne`, "row"),
        L("  while (gauche <= droite && !trouve) {   // dichotomie", "cond"),
        L("    const milieu = Math.floor((gauche + droite) / 2);   // colonne du milieu", "mid"),
        L("    if (M[i][milieu] === cible) {           // bonne valeur ?", "compare"),
        L("      trouve = true;                      // recherche réussie", "found"),
        L("      console.log(`Valeur trouvée en (${i}, ${milieu})`);", "found"),
        L("    } else if (M[i][milieu] < cible) {", "compare"),
        L("      gauche = milieu + 1;                // moitié gauche éliminée", "right"),
        L("    } else {", "compare"),
        L("      droite = milieu - 1;                // moitié droite éliminée", "left"),
        L("    }", "compare"),
        L("  }", "cond"),
        L("  // ligne i : valeur absente, on passe à la ligne suivante", "row-miss"),
        L("}", "row"),
        L('if (!trouve) console.log("Valeur introuvable");   // valeur absente', "notfound"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "assignments", "reads"],
  inputHint: "lignes triées et cible",
};
