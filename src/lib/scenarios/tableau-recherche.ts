import { parseNumber, parseNumberList } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type { CellsFrame } from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type Scenario } from "./types";

const base = (values: number[]): FrameContent<CellsFrame> => ({
  values,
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
});

const valeursField = {
  key: "valeurs",
  label: "Valeurs du tableau (séparées par des virgules)",
  kind: "text" as const,
  placeholder: "2, 5, 8, 12, 16, 23",
  help: "2 à 12 nombres entiers.",
};

const cibleField = {
  key: "cible",
  label: "Valeur recherchée",
  kind: "text" as const,
  placeholder: "12",
  help: "La valeur à trouver dans le tableau.",
};

/* ------------------------------------------------------------------ */
/* 34. Recherche séquentielle dans un tableau                          */
/* ------------------------------------------------------------------ */

interface SeqTableauInput {
  values: number[];
  cible: number;
}

export const rechercheSequentielleTableau: Scenario<SeqTableauInput> = {
  id: "recherche-sequentielle-tableau",
  lesson: 34,
  title: "Recherche séquentielle dans un tableau",
  category: "tableaux",
  objective:
    "Pour savoir si une valeur est présente dans un tableau, on examine ses cases une par une, de la case 0 à la dernière. Le tableau n'a pas besoin d'être trié : on s'arrête dès que la valeur est trouvée.",
  fields: [valeursField, cibleField],
  defaults: { valeurs: "8, 3, 6, 1, 5, 9", cible: "6" },
  validate(raw) {
    const list = parseNumberList(raw.valeurs ?? "", {
      label: "les valeurs du tableau",
      integers: true,
      min: -99,
      max: 999,
      minCount: 2,
      maxCount: 12,
    });
    if (!list.ok) return list;
    const cible = parseNumber(raw.cible ?? "", {
      label: "la valeur recherchée",
      integers: true,
      min: -999,
      max: 999,
    });
    if (!cible.ok) return cible;
    return { ok: true, value: { values: list.value, cible: cible.value } };
  },
  generate(input) {
    const r = recorder<CellsFrame>("cells");
    const { values, cible } = input;
    const n = values.length;

    const auxDe = (i: number, trouve: boolean) => [
      { name: "i", value: String(i) },
      { name: "trouvé", value: trouve ? "vrai" : "faux" },
    ];

    r.push(
      "start",
      `Objectif : dire si ${cible} figure dans le tableau, en examinant ses ${n} cases une par une.`,
      { ...base(values), target: cible, aux: [] },
    );

    r.push(
      "init-i",
      "i ← 0 : on commence par la case située tout à gauche.",
      { ...base(values), target: cible, aux: auxDe(0, false) },
    );
    r.bump("assignments");

    r.push(
      "init-found",
      "trouvé ← faux : ce drapeau mémorise si la recherche a réussi.",
      { ...base(values), target: cible, aux: auxDe(0, false) },
    );
    r.bump("assignments");

    const visited: number[] = [];
    let trouve = false;
    let i = 0;
    let stop = false;

    while (!stop) {
      if (i < n && !trouve) {
        r.push(
          "cond",
          `Condition : i (${i}) < longueur (${n}) et trouvé = faux ? Oui : on examine la case ${i}.`,
          {
            ...base(values),
            target: cible,
            visited: [...visited],
            aux: auxDe(i, false),
          },
        );
        r.bump("iterations");

        const trouveIci = values[i] === cible;
        r.push(
          "compare",
          trouveIci
            ? `Lecture de T[${i}] = ${values[i]} : c'est ${cible}, la valeur cherchée !`
            : `Lecture de T[${i}] = ${values[i]} : ce n'est pas ${cible}, on passe à la case suivante.`,
          {
            ...base(values),
            target: cible,
            active: i,
            visited: [...visited],
            aux: auxDe(i, false),
          },
        );
        r.bump("comparisons");
        r.bump("reads");

        if (trouveIci) {
          trouve = true;
          visited.push(i);
          r.push(
            "found",
            `Valeur trouvée à l'indice ${i} : trouvé ← vrai et on affiche ${i}.`,
            {
              ...base(values),
              target: cible,
              active: i,
              visited: [...visited],
              found: i,
              status: "found",
              aux: auxDe(i, true),
            },
          );
          r.bump("assignments");
          r.bump("reads");
          r.print(`indice = ${i}`);
          stop = true;
        } else {
          i += 1;
          r.push(
            "increment",
            `Case suivante : i ← ${i}.`,
            {
              ...base(values),
              target: cible,
              visited: [...visited],
              aux: auxDe(i, false),
            },
          );
          r.bump("assignments");
        }
      } else {
        r.push(
          "loop-end",
          trouve
            ? "Sortie de boucle : trouvé = vrai, la recherche peut s'arrêter."
            : `Sortie de boucle : i (${i}) atteint la longueur (${n}), toutes les cases ont été examinées.`,
          {
            ...base(values),
            target: cible,
            visited: [...visited],
            found: trouve ? visited[visited.length - 1] : null,
            status: trouve ? "found" : "run",
            aux: auxDe(i, trouve),
          },
        );
        stop = true;
      }
    }

    if (!trouve) {
      r.push(
        "notfound",
        `Aucune case ne contient ${cible} : on affiche -1 pour dire « introuvable ».`,
        {
          ...base(values),
          target: cible,
          visited: [...visited],
          status: "notfound",
          aux: auxDe(n, false),
        },
      );
      r.bump("reads");
      r.print("indice = -1");
    }

    const derniere = r.frames[r.frames.length - 1];
    r.push(
      "end",
      trouve
        ? `Recherche terminée : ${cible} trouvé à l'indice ${derniere.found} après ${visited.length} case(s) examinée(s).`
        : `Recherche terminée : ${cible} absent du tableau (${visited.length} case(s) examinée(s)).`,
      {
        ...base(values),
        target: cible,
        visited: [...visited],
        found: trouve ? derniere.found : null,
        status: trouve ? "found" : "notfound",
        aux: auxDe(n, trouve),
      },
    );
    r.frames[r.frames.length - 1].anchor = trouve ? "found" : "notfound";

    return r.frames;
  },
  code(input) {
    const { values, cible } = input;
    const arr = values.join(", ");
    const n = values.length;
    const idx = values.indexOf(cible);
    const indice = idx >= 0 ? idx : -1;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${arr}]`, "start"),
        L(`cible ← ${cible}`, "start"),
        L("i ← 0", "init-i"),
        L("trouvé ← faux", "init-found"),
        L(`tant que i < ${n} et trouvé = faux faire`, "cond", "loop-end"),
        L(`  si T[i] = ${cible} alors`, "compare"),
        L("    trouvé ← vrai", "found"),
        L("    ecrire(i)     # indice de la valeur", "found"),
        L("  sinon", "compare"),
        L("    i ← i + 1", "increment"),
        L("  fin si", "compare"),
        L("fin tant que", "loop-end"),
        L(`si trouvé = faux alors ecrire(-1)   # ${indice === -1 ? "absent" : `trouvé en ${indice}`}`, "notfound", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#include <stdbool.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${arr}};`, "start"),
        L(`    int n = ${n};`, "start"),
        L(`    int cible = ${cible};`, "start"),
        L("    int i = 0;                     // indice de départ", "init-i"),
        L("    bool trouve = false;           // drapeau de recherche", "init-found"),
        L("    while (i < n && !trouve) {     // tant qu'on n'a pas trouvé", "cond", "loop-end"),
        L("        if (T[i] == cible) {       // la case contient-elle la cible ?", "compare"),
        L("            trouve = true;        // recherche réussie", "found"),
        L('            printf("%d\\n", i);     // indice de la valeur', "found"),
        L("        } else {", "compare"),
        L("            i = i + 1;            // case suivante", "increment"),
        L("        }", "compare"),
        L("    }", "loop-end"),
        L(`    if (!trouve) printf("%d\\n", -1);  // ${indice === -1 ? "valeur absente" : `trouvé en ${indice}`}`, "notfound", "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${arr}]`, "start"),
        L(`cible = ${cible}`, "start"),
        L("i = 0                        # indice de départ", "init-i"),
        L("trouve = False               # drapeau de recherche", "init-found"),
        L(`while i < ${n} and not trouve:  # tant qu'on n'a pas trouvé`, "cond", "loop-end"),
        L(`    if T[i] == ${cible}:        # la case contient-elle la cible ?`, "compare"),
        L("        trouve = True        # recherche réussie", "found"),
        L("        print(i)             # indice de la valeur", "found"),
        L("    else:", "compare"),
        L("        i = i + 1           # case suivante", "increment"),
        L("if not trouve:", "notfound"),
        L(`    print(-1)                # ${indice === -1 ? "valeur absente" : `trouvé en ${indice}`}`, "notfound", "end"),
      ],
      Java: javaMain([
        L(`int[] T = {${arr}};`, "start"),
        L("int n = T.length;", "start"),
        L(`int cible = ${cible};`, "start"),
        L("int i = 0;                     // indice de départ", "init-i"),
        L("boolean trouve = false;        // drapeau de recherche", "init-found"),
        L("while (i < n && !trouve) {     // tant qu'on n'a pas trouvé", "cond", "loop-end"),
        L("    if (T[i] == cible) {       // la case contient-elle la cible ?", "compare"),
        L("        trouve = true;        // recherche réussie", "found"),
        L("        System.out.println(i); // indice de la valeur", "found"),
        L("    } else {", "compare"),
        L("        i = i + 1;            // case suivante", "increment"),
        L("    }", "compare"),
        L("}", "loop-end"),
        L(`if (!trouve) System.out.println(-1);  // ${indice === -1 ? "valeur absente" : `trouvé en ${indice}`}`, "notfound", "end"),
      ]),
      TypeScript: [
        L(`const T: number[] = [${arr}];`, "start"),
        L("const n: number = T.length;", "start"),
        L(`const cible: number = ${cible};`, "start"),
        L("let i: number = 0;                     // indice de départ", "init-i"),
        L("let trouve: boolean = false;           // drapeau de recherche", "init-found"),
        L("while (i < n && !trouve) {     // tant qu'on n'a pas trouvé", "cond", "loop-end"),
        L("  if (T[i] === cible) {       // la case contient-elle la cible ?", "compare"),
        L("    trouve = true;        // recherche réussie", "found"),
        L("    console.log(i);             // indice de la valeur", "found"),
        L("  } else {", "compare"),
        L("    i = i + 1;            // case suivante", "increment"),
        L("  }", "compare"),
        L("}", "loop-end"),
        L(`if (!trouve) console.log(-1);  // ${indice === -1 ? "valeur absente" : `trouvé en ${indice}`}`, "notfound", "end"),
      ],
      JavaScript: [
        L(`const T = [${arr}];`, "start"),
        L("const n = T.length;", "start"),
        L(`const cible = ${cible};`, "start"),
        L("let i = 0;                     // indice de départ", "init-i"),
        L("let trouve = false;           // drapeau de recherche", "init-found"),
        L("while (i < n && !trouve) {     // tant qu'on n'a pas trouvé", "cond", "loop-end"),
        L("  if (T[i] === cible) {       // la case contient-elle la cible ?", "compare"),
        L("    trouve = true;        // recherche réussie", "found"),
        L("    console.log(i);             // indice de la valeur", "found"),
        L("  } else {", "compare"),
        L("    i = i + 1;            // case suivante", "increment"),
        L("  }", "compare"),
        L("}", "loop-end"),
        L(`if (!trouve) console.log(-1);  // ${indice === -1 ? "valeur absente" : `trouvé en ${indice}`}`, "notfound", "end"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "reads", "assignments"],
  inputHint: "tableau et valeur cherchée",
};

/* ------------------------------------------------------------------ */
/* 35. Recherche dichotomique dans un tableau                          */
/* ------------------------------------------------------------------ */

interface DichoTableauInput {
  values: number[];
  cible: number;
}

export const rechercheDichotomiqueTableau: Scenario<DichoTableauInput> = {
  id: "recherche-dichotomique-tableau",
  lesson: 35,
  title: "Recherche dichotomique dans un tableau",
  category: "tableaux",
  objective:
    "Dans un tableau trié, on peut éliminer la moitié des candidats à chaque étape : la recherche dichotomique compare la valeur cherchée à la case du milieu puis ne garde que la moitié utile. Elle est très rapide (O(log n)).",
  fields: [valeursField, cibleField],
  defaults: { valeurs: "2, 5, 8, 12, 16, 23, 31", cible: "16" },
  validate(raw) {
    const list = parseNumberList(raw.valeurs ?? "", {
      label: "les valeurs du tableau",
      integers: true,
      min: -99,
      max: 999,
      minCount: 3,
      maxCount: 12,
    });
    if (!list.ok) return list;
    for (let k = 1; k < list.value.length; k++) {
      if (list.value[k] < list.value[k - 1]) {
        return {
          ok: false,
          errors: [
            `La recherche dichotomique exige un tableau trié en ordre croissant. Votre tableau vaut ${list.value.join(", ")} : la valeur ${list.value[k]} (position ${k + 1}) est plus petite que ${list.value[k - 1]}. Triez les valeurs (leçon « Trier un tableau ») ou utilisez la recherche séquentielle.`,
          ],
        };
      }
    }
    const cible = parseNumber(raw.cible ?? "", {
      label: "la valeur recherchée",
      integers: true,
      min: -999,
      max: 999,
    });
    if (!cible.ok) return cible;
    return { ok: true, value: { values: list.value, cible: cible.value } };
  },
  generate(input) {
    const r = recorder<CellsFrame>("cells");
    const { values, cible } = input;
    const n = values.length;
    const visited: number[] = [];
    const discarded: number[] = [];

    const auxDe = (g: number, d: number, m: number | null, trouve: boolean) => [
      { name: "gauche", value: String(g) },
      { name: "droite", value: String(d) },
      { name: "milieu", value: m === null ? "—" : String(m) },
      { name: "trouvé", value: trouve ? "vrai" : "faux" },
    ];

    const bounds = (g: number, d: number, m: number | null) => ({
      left: g,
      mid: m,
      right: d,
    });

    r.push(
      "start",
      `Objectif : trouver ${cible} dans un tableau trié en éliminant la moitié des candidats à chaque étape.`,
      { ...base(values), target: cible, aux: [] },
    );

    r.push(
      "init-left",
      "gauche ← 0 : limite gauche de la zone de recherche (inclus).",
      { ...base(values), target: cible, bounds: bounds(0, n - 1, null), aux: auxDe(0, n - 1, null, false) },
    );
    r.bump("assignments");

    r.push(
      "init-right",
      `droite ← ${n - 1} : limite droite de la zone de recherche (inclus).`,
      { ...base(values), target: cible, bounds: bounds(0, n - 1, null), aux: auxDe(0, n - 1, null, false) },
    );
    r.bump("assignments");

    r.push(
      "init-found",
      "trouvé ← faux : drapeau de recherche.",
      { ...base(values), target: cible, bounds: bounds(0, n - 1, null), aux: auxDe(0, n - 1, null, false) },
    );
    r.bump("assignments");

    let gauche = 0;
    let droite = n - 1;
    let trouve = false;
    let m: number | null = null;

    while (gauche <= droite && !trouve) {
      r.push(
        "cond",
        `Condition : gauche (${gauche}) ≤ droite (${droite}) et trouvé = faux ? Oui : la zone compte ${droite - gauche + 1} candidat(s).`,
        {
          ...base(values),
          target: cible,
          visited: [...visited],
          discarded: [...discarded],
          bounds: bounds(gauche, droite, null),
          aux: auxDe(gauche, droite, null, false),
        },
      );
      r.bump("iterations");

      m = Math.floor((gauche + droite) / 2);
      r.push(
        "mid",
        `milieu ← (${gauche} + ${droite}) / 2 = ${m}. On examine la case ${m}.`,
        {
          ...base(values),
          target: cible,
          active: m,
          visited: [...visited, m],
          discarded: [...discarded],
          bounds: bounds(gauche, droite, m),
          aux: auxDe(gauche, droite, m, false),
        },
      );
      r.bump("assignments");
      if (!visited.includes(m)) visited.push(m);

      r.push(
        "compare",
        `Comparaison : T[${m}] = ${values[m]} et cible = ${cible}. ${
          values[m] === cible
            ? "C'est la bonne valeur !"
            : cible < values[m]
              ? `${cible} < ${values[m]} : la cible est dans la moitié gauche.`
              : `${cible} > ${values[m]} : la cible est dans la moitié droite.`
        }`,
        {
          ...base(values),
          target: cible,
          active: m,
          visited: [...visited],
          discarded: [...discarded],
          bounds: bounds(gauche, droite, m),
          aux: auxDe(gauche, droite, m, false),
        },
      );
      r.bump("comparisons");
      r.bump("reads");

      if (values[m] === cible) {
        trouve = true;
        r.push(
          "found",
          `Valeur trouvée à l'indice ${m} : trouvé ← vrai, on affiche ${m}.`,
          {
            ...base(values),
            target: cible,
            active: m,
            visited: [...visited],
            discarded: [...discarded],
            bounds: bounds(gauche, droite, m),
            found: m,
            status: "found",
            aux: auxDe(gauche, droite, m, true),
          },
        );
        r.bump("assignments");
        r.bump("reads");
        r.print(`indice = ${m}`);
      } else if (cible < values[m]) {
        for (let k = m; k <= droite; k++) {
          if (!discarded.includes(k)) discarded.push(k);
        }
        droite = m - 1;
        r.push(
          "narrow-left",
          `On rejette la moitié droite : droite ← milieu - 1 = ${droite}. Il reste ${droite - gauche + 1} candidat(s).`,
          {
            ...base(values),
            target: cible,
            visited: [...visited],
            discarded: [...discarded],
            bounds: bounds(gauche, droite, null),
            aux: auxDe(gauche, droite, m, false),
          },
        );
        r.bump("assignments");
      } else {
        for (let k = gauche; k <= m; k++) {
          if (!discarded.includes(k)) discarded.push(k);
        }
        gauche = m + 1;
        r.push(
          "narrow-right",
          `On rejette la moitié gauche : gauche ← milieu + 1 = ${gauche}. Il reste ${droite - gauche + 1} candidat(s).`,
          {
            ...base(values),
            target: cible,
            visited: [...visited],
            discarded: [...discarded],
            bounds: bounds(gauche, droite, null),
            aux: auxDe(gauche, droite, m, false),
          },
        );
        r.bump("assignments");
      }
    }

    if (trouve) {
      r.push(
        "loop-end",
        "Sortie de boucle : trouvé = vrai, la recherche est terminée.",
        {
          ...base(values),
          target: cible,
          visited: [...visited],
          discarded: [...discarded],
          bounds: bounds(gauche, droite, m),
          found: r.frames[r.frames.length - 1].found,
          status: "found",
          aux: auxDe(gauche, droite, m, true),
        },
      );
    } else {
      r.push(
        "loop-end",
        `gauche (${gauche}) > droite (${droite}) : il n'y a plus de candidat.`,
        {
          ...base(values),
          target: cible,
          visited: [...visited],
          discarded: Array.from({ length: n }, (_, k) => k),
          bounds: null,
          status: "run",
          aux: auxDe(gauche, droite, null, false),
        },
      );

      r.push(
        "notfound",
        `Aucun candidat ne correspond à ${cible} : on affiche -1 (valeur absente).`,
        {
          ...base(values),
          target: cible,
          visited: [...visited],
          discarded: Array.from({ length: n }, (_, k) => k),
          status: "notfound",
          aux: auxDe(gauche, droite, null, false),
        },
      );
      r.bump("reads");
      r.print("indice = -1");
    }

    const dernier = r.frames[r.frames.length - 1];
    r.push(
      "end",
      trouve
        ? `Terminé : ${cible} trouvé à l'indice ${dernier.found} en ${dernier.counters.iterations} passage(s) — la moitié des candidats était éliminée à chaque étape.`
        : `Terminé : ${cible} absent du tableau — ${n} valeurs éliminées par moitié en ${dernier.counters.iterations} passage(s).`,
      {
        ...base(values),
        target: cible,
        visited: [...visited],
        discarded: [...dernier.discarded],
        bounds: null,
        found: dernier.found,
        status: dernier.status === "found" ? "found" : "notfound",
        aux: dernier.aux,
      },
    );
    r.frames[r.frames.length - 1].anchor = trouve ? "found" : "notfound";

    return r.frames;
  },
  code(input) {
    const { values, cible } = input;
    const arr = values.join(", ");
    const n = values.length;
    const idx = values.indexOf(cible);
    const indice = idx >= 0 ? idx : -1;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${arr}]   # doit être trié`, "start"),
        L(`cible ← ${cible}`, "start"),
        L("gauche ← 0", "init-left"),
        L(`droite ← ${n - 1}`, "init-right"),
        L("trouvé ← faux", "init-found"),
        L("tant que gauche ≤ droite et trouvé = faux faire", "cond", "loop-end"),
        L("  milieu ← (gauche + droite) / 2", "mid"),
        L(`  si T[milieu] = ${cible} alors`, "compare"),
        L("    trouvé ← vrai", "found"),
        L("    ecrire(milieu)", "found"),
        L(`  sinon si ${cible} < T[milieu] alors`, "compare"),
        L("    droite ← milieu - 1    # moitié droite éliminée", "narrow-left"),
        L("  sinon", "compare"),
        L("    gauche ← milieu + 1    # moitié gauche éliminée", "narrow-right"),
        L("  fin si", "compare"),
        L("fin tant que", "loop-end"),
        L(`si trouvé = faux alors ecrire(-1)   # ${indice === -1 ? "absent" : `trouvé en ${indice}`}`, "notfound", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#include <stdbool.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${arr}};   // doit être trié`, "start"),
        L(`    int n = ${n};`, "start"),
        L(`    int cible = ${cible};`, "start"),
        L("    int gauche = 0;              // limite gauche (inclus)", "init-left"),
        L(`    int droite = ${n - 1};        // limite droite (inclus)`, "init-right"),
        L("    bool trouve = false;         // drapeau de recherche", "init-found"),
        L("    while (gauche <= droite && !trouve) {", "cond", "loop-end"),
        L("        int milieu = (gauche + droite) / 2;   // case du milieu", "mid"),
        L("        if (T[milieu] == cible) {  // bonne valeur ?", "compare"),
        L("            trouve = true;", "found"),
        L('            printf("%d\\n", milieu);', "found"),
        L("        } else if (cible < T[milieu]) {", "compare"),
        L("            droite = milieu - 1;  // moitié droite éliminée", "narrow-left"),
        L("        } else {", "compare"),
        L("            gauche = milieu + 1;  // moitié gauche éliminée", "narrow-right"),
        L("        }", "compare"),
        L("    }", "loop-end"),
        L(`    if (!trouve) printf("%d\\n", -1);   // ${indice === -1 ? "valeur absente" : `trouvé en ${indice}`}`, "notfound", "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${arr}]   # doit être trié`, "start"),
        L(`cible = ${cible}`, "start"),
        L("gauche = 0                   # limite gauche (inclus)", "init-left"),
        L(`droite = ${n - 1}             # limite droite (inclus)`, "init-right"),
        L("trouve = False               # drapeau de recherche", "init-found"),
        L("while gauche <= droite and not trouve:", "cond", "loop-end"),
        L("    milieu = (gauche + droite) // 2   # case du milieu", "mid"),
        L(`    if T[milieu] == ${cible}:     # bonne valeur ?`, "compare"),
        L("        trouve = True", "found"),
        L("        print(milieu)", "found"),
        L(`    elif ${cible} < T[milieu]:`, "compare"),
        L("        droite = milieu - 1   # moitié droite éliminée", "narrow-left"),
        L("    else:", "compare"),
        L("        gauche = milieu + 1   # moitié gauche éliminée", "narrow-right"),
        L("if not trouve:", "notfound"),
        L(`    print(-1)                 # ${indice === -1 ? "valeur absente" : `trouvé en ${indice}`}`, "notfound", "end"),
      ],
      Java: javaMain([
        L(`int[] T = {${arr}};   // doit être trié`, "start"),
        L("int n = T.length;", "start"),
        L(`int cible = ${cible};`, "start"),
        L("int gauche = 0;              // limite gauche (inclus)", "init-left"),
        L(`int droite = ${n - 1};        // limite droite (inclus)`, "init-right"),
        L("boolean trouve = false;       // drapeau de recherche", "init-found"),
        L("while (gauche <= droite && !trouve) {", "cond", "loop-end"),
        L("    int milieu = (gauche + droite) / 2;   // case du milieu", "mid"),
        L("    if (T[milieu] == cible) {  // bonne valeur ?", "compare"),
        L("        trouve = true;", "found"),
        L("        System.out.println(milieu);", "found"),
        L("    } else if (cible < T[milieu]) {", "compare"),
        L("        droite = milieu - 1;  // moitié droite éliminée", "narrow-left"),
        L("    } else {", "compare"),
        L("        gauche = milieu + 1;  // moitié gauche éliminée", "narrow-right"),
        L("    }", "compare"),
        L("}", "loop-end"),
        L(`if (!trouve) System.out.println(-1);   // ${indice === -1 ? "valeur absente" : `trouvé en ${indice}`}`, "notfound", "end"),
      ]),
      TypeScript: [
        L(`const T: number[] = [${arr}];   // doit être trié`, "start"),
        L("const n: number = T.length;", "start"),
        L(`const cible: number = ${cible};`, "start"),
        L("let gauche: number = 0;              // limite gauche (inclus)", "init-left"),
        L(`let droite: number = ${n - 1};        // limite droite (inclus)`, "init-right"),
        L("let trouve: boolean = false;         // drapeau de recherche", "init-found"),
        L("while (gauche <= droite && !trouve) {", "cond", "loop-end"),
        L("  const milieu: number = Math.floor((gauche + droite) / 2);   // case du milieu", "mid"),
        L("  if (T[milieu] === cible) {  // bonne valeur ?", "compare"),
        L("    trouve = true;", "found"),
        L("    console.log(milieu);", "found"),
        L("  } else if (cible < T[milieu]) {", "compare"),
        L("    droite = milieu - 1;  // moitié droite éliminée", "narrow-left"),
        L("  } else {", "compare"),
        L("    gauche = milieu + 1;  // moitié gauche éliminée", "narrow-right"),
        L("  }", "compare"),
        L("}", "loop-end"),
        L(`if (!trouve) console.log(-1);   // ${indice === -1 ? "valeur absente" : `trouvé en ${indice}`}`, "notfound", "end"),
      ],
      JavaScript: [
        L(`const T = [${arr}];   // doit être trié`, "start"),
        L("const n = T.length;", "start"),
        L(`const cible = ${cible};`, "start"),
        L("let gauche = 0;              // limite gauche (inclus)", "init-left"),
        L(`let droite = ${n - 1};        // limite droite (inclus)`, "init-right"),
        L("let trouve = false;         // drapeau de recherche", "init-found"),
        L("while (gauche <= droite && !trouve) {", "cond", "loop-end"),
        L("  const milieu = Math.floor((gauche + droite) / 2);   // case du milieu", "mid"),
        L("  if (T[milieu] === cible) {  // bonne valeur ?", "compare"),
        L("    trouve = true;", "found"),
        L("    console.log(milieu);", "found"),
        L("  } else if (cible < T[milieu]) {", "compare"),
        L("    droite = milieu - 1;  // moitié droite éliminée", "narrow-left"),
        L("  } else {", "compare"),
        L("    gauche = milieu + 1;  // moitié gauche éliminée", "narrow-right"),
        L("  }", "compare"),
        L("}", "loop-end"),
        L(`if (!trouve) console.log(-1);   // ${indice === -1 ? "valeur absente" : `trouvé en ${indice}`}`, "notfound", "end"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "reads", "assignments"],
  inputHint: "tableau trié et valeur cherchée",
};
