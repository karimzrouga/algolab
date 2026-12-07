import { parseNumber, parseNumberList } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type { CellsFrame } from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type Scenario } from "./types";

const cellsBase = (values: number[]): FrameContent<CellsFrame> => ({
  values: [...values],
  display: "cells",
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

const arrayField = {
  key: "valeurs",
  label: "Valeurs du tableau (séparées par des virgules)",
  kind: "text" as const,
  placeholder: "8, 3, 6, 1, 5",
  help: "2 à 12 nombres entiers.",
};

const parseArray = (raw: string) =>
  parseNumberList(raw, {
    label: "les valeurs du tableau",
    integers: true,
    min: -99,
    max: 999,
    minCount: 2,
    maxCount: 12,
  });

const fmtList = (v: number[]) => `[${v.join(", ")}]`;

/* ------------------------------------------------------------------ */
/* 27. Insérer un élément dans un tableau                              */
/* ------------------------------------------------------------------ */

interface InsererInput {
  values: number[];
  position: number;
  valeur: number;
}

export const insererUnElement: Scenario<InsererInput> = {
  id: "inserer-dans-un-tableau",
  lesson: 27,
  title: "Insérer un élément dans un tableau",
  category: "tableaux",
  objective:
    "Insérer une valeur à une position donnée, c'est d'abord décaler vers la droite tous les éléments à partir de cette position, puis écrire la nouvelle valeur. Le tableau grandit d'une case.",
  fields: [
    arrayField,
    {
      key: "position",
      label: "Position d'insertion (0 = avant la première case)",
      kind: "text",
      placeholder: "2",
      help: "De 0 à la longueur du tableau.",
    },
    {
      key: "valeur",
      label: "Valeur à insérer",
      kind: "text",
      placeholder: "99",
      help: "Entier inséré dans le tableau.",
    },
  ],
  defaults: { valeurs: "8, 3, 6, 1, 5", position: "2", valeur: "99" },
  validate(raw) {
    const list = parseArray(raw.valeurs ?? "");
    if (!list.ok) return list;
    const position = parseNumber(raw.position ?? "", {
      label: "la position d'insertion",
      integers: true,
      min: 0,
      max: list.value.length,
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
      value: { values: list.value, position: position.value, valeur: valeur.value },
    };
  },
  generate(input) {
    const r = recorder<CellsFrame>("cells");
    const { values: orig, position, valeur } = input;
    const n = orig.length;

    const auxDe = (k: number) => [
      { name: "position", value: String(position) },
      { name: "valeur", value: String(valeur) },
      { name: "k", value: String(k) },
    ];

    r.push(
      "start",
      `Objectif : insérer la valeur ${valeur} à la position ${position} du tableau ${fmtList(orig)}. Il faut décaler vers la droite les éléments à partir de cette position.`,
      { ...cellsBase(orig), aux: [{ name: "position", value: String(position) }, { name: "valeur", value: String(valeur) }] },
    );

    const T = [...orig, orig[n - 1]];
    r.push(
      "grow",
      `Le tableau grandit d'une case : la dernière case reçoit provisoirement la copie de ${orig[n - 1]} pour démarrer le décalage depuis la fin.`,
      { ...cellsBase(T), aux: auxDe(n - 1) },
    );

    r.push(
      "init-k",
      `k ← ${n - 1} : on part de la dernière case pour décaler de droite à gauche.`,
      { ...cellsBase(T), aux: auxDe(n - 1) },
    );
    r.bump("assignments");

    for (let k = n - 1; k >= position; k--) {
      const decale = T[k];
      T[k + 1] = T[k];
      r.push(
        "shift",
        `Décalage : T[${k + 1}] ← T[${k}] : la valeur ${decale} avance d'une case vers la droite.`,
        { ...cellsBase(T), compared: [k, k + 1], aux: auxDe(k) },
      );
      r.bump("iterations");
      r.bump("assignments");
      r.bump("reads");
    }

    const remplace = T[position];
    T[position] = valeur;
    r.push(
      "write",
      `Écriture : T[${position}] ← ${valeur}. La case qui contenait ${remplace} a été décalée plus loin à droite.`,
      { ...cellsBase(T), active: position, aux: auxDe(position) },
    );
    r.bump("assignments");

    r.push(
      "done",
      `Insertion terminée : le tableau compte maintenant ${n + 1} cases : ${fmtList(T)}.`,
      { ...cellsBase(T), status: "done", aux: auxDe(position) },
    );
    r.print(`Tableau final : ${fmtList(T)}`);

    return r.frames;
  },
  code(input) {
    const { values, position, valeur } = input;
    const arr = values.join(", ");
    const n = values.length;
    const final = [...values];
    final.splice(position, 0, valeur);
    const res = final.join(", ");
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${arr}]`, "start"),
        L(`position ← ${position}`, "start"),
        L(`valeur ← ${valeur}`, "start"),
        L(`T ← [${arr}, ${values[n - 1]}]   # case préparée en fin`, "grow"),
        L(`k ← ${n - 1}`, "init-k"),
        L(`tant que k ≥ ${position} faire`, "init-k"),
        L("  T[k+1] ← T[k]        # décalage vers la droite", "shift"),
        L("  k ← k - 1", "shift"),
        L("fin tant que", "write"),
        L(`T[${position}] ← ${valeur}     # écriture de la nouvelle valeur`, "write"),
        L(`ecrire(T)             # [${res}]`, "done"),
        L("Fin", "done"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${arr}, ${values[n - 1]}};   // case préparée en fin`, "grow"),
        L(`    int n = ${n + 1};`),
        L(`    int position = ${position};`, "start"),
        L(`    int valeur = ${valeur};`, "start"),
        L(`    for (int k = ${n - 1}; k >= position; k--) {   // décalage`, "init-k"),
        L("        T[k + 1] = T[k];              // on pousse vers la droite", "shift"),
        L("    }", "write"),
        L("    T[position] = valeur;              // écriture de la nouvelle valeur", "write"),
        L(`    printf("Tableau final : [${res}]\\n");`, "done"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${arr}]`, "grow"),
        L(`position = ${position}`, "start"),
        L(`valeur = ${valeur}`, "start"),
        L(`T.append(T[-1])         # case préparée en fin`, "grow"),
        L(`k = ${n - 1}`, "init-k"),
        L(`while k >= ${position}:`, "init-k"),
        L("    T[k + 1] = T[k]      # décalage vers la droite", "shift"),
        L("    k = k - 1", "shift"),
        L(`T[position] = valeur    # écriture de la nouvelle valeur`, "write"),
        L(`print("Tableau final :", T)   # [${res}]`, "done"),
      ],
      Java: javaMain([
        L(`int[] T = {${arr}, ${values[n - 1]}};   // case préparée en fin`, "grow"),
        L(`int position = ${position};`, "start"),
        L(`int valeur = ${valeur};`, "start"),
        L(`for (int k = ${n - 1}; k >= position; k--) {   // décalage`, "init-k"),
        L("    T[k + 1] = T[k];              // on pousse vers la droite", "shift"),
        L("}", "write"),
        L("T[position] = valeur;              // écriture de la nouvelle valeur", "write"),
        L(`System.out.println("Tableau final : [${res}]");`, "done"),
      ]),
      TypeScript: [
        L(`const T: number[] = [${arr}];`, "grow"),
        L(`const position: number = ${position};`, "start"),
        L(`const valeur: number = ${valeur};`, "start"),
        L(`T.push(T[T.length - 1]);     // case préparée en fin`, "grow"),
        L(`let k: number = ${n - 1};`, "init-k"),
        L(`while (k >= position) {`, "init-k"),
        L("  T[k + 1] = T[k];          // décalage vers la droite", "shift"),
        L("  k = k - 1;", "shift"),
        L("}", "write"),
        L(`T[position] = valeur;        // écriture de la nouvelle valeur`, "write"),
        L(`console.log("Tableau final :", T);   // [${res}]`, "done"),
      ],
      JavaScript: [
        L(`const T = [${arr}];`, "grow"),
        L(`const position = ${position};`, "start"),
        L(`const valeur = ${valeur};`, "start"),
        L(`T.push(T[T.length - 1]);     // case préparée en fin`, "grow"),
        L(`let k = ${n - 1};`, "init-k"),
        L(`while (k >= position) {`, "init-k"),
        L("  T[k + 1] = T[k];          // décalage vers la droite", "shift"),
        L("  k = k - 1;", "shift"),
        L("}", "write"),
        L(`T[position] = valeur;        // écriture de la nouvelle valeur`, "write"),
        L(`console.log("Tableau final :", T);   // [${res}]`, "done"),
      ],
    };
  },
  counters: ["iterations", "assignments", "reads"],
  inputHint: "valeurs, position et valeur",
};

/* ------------------------------------------------------------------ */
/* 28. Supprimer un élément d'un tableau                                */
/* ------------------------------------------------------------------ */

interface SupprimerInput {
  values: number[];
  position: number;
}

export const supprimerUnElement: Scenario<SupprimerInput> = {
  id: "supprimer-dans-un-tableau",
  lesson: 28,
  title: "Supprimer un élément d'un tableau",
  category: "tableaux",
  objective:
    "Supprimer une valeur à une position donnée, c'est décaler vers la gauche tous les éléments qui la suivent, puis retirer la dernière case. Le tableau perd une case.",
  fields: [
    arrayField,
    {
      key: "position",
      label: "Position de l'élément à supprimer (0 = première case)",
      kind: "text",
      placeholder: "1",
      help: "De 0 à longueur - 1.",
    },
  ],
  defaults: { valeurs: "8, 3, 6, 1, 5", position: "1" },
  validate(raw) {
    const list = parseArray(raw.valeurs ?? "");
    if (!list.ok) return list;
    const position = parseNumber(raw.position ?? "", {
      label: "la position de suppression",
      integers: true,
      min: 0,
      max: list.value.length - 1,
    });
    if (!position.ok) return position;
    return { ok: true, value: { values: list.value, position: position.value } };
  },
  generate(input) {
    const r = recorder<CellsFrame>("cells");
    const { values: orig, position } = input;
    const n = orig.length;
    const T = [...orig];

    const auxDe = (k: number) => [
      { name: "position", value: String(position) },
      { name: "k", value: String(k) },
    ];

    r.push(
      "start",
      `Objectif : supprimer l'élément ${orig[position]} à la position ${position} du tableau ${fmtList(orig)}. On décale vers la gauche les éléments qui le suivent.`,
      { ...cellsBase(T), aux: [{ name: "position", value: String(position) }] },
    );

    r.push(
      "init-k",
      `k ← ${position} : on part de la position pour décaler de gauche à droite.`,
      { ...cellsBase(T), aux: auxDe(position) },
    );
    r.bump("assignments");

    for (let k = position; k <= n - 2; k++) {
      const decale = T[k + 1];
      T[k] = T[k + 1];
      r.push(
        "shift",
        `Décalage : T[${k}] ← T[${k + 1}] : la valeur ${decale} avance d'une case vers la gauche.`,
        { ...cellsBase(T), compared: [k, k + 1], aux: auxDe(k) },
      );
      r.bump("iterations");
      r.bump("assignments");
      r.bump("reads");
    }

    const final = T.slice(0, n - 1);
    r.push(
      "shrink",
      `La dernière case contenant ${T[n - 1]} (copie obsolète) est retirée : le tableau compte maintenant ${n - 1} cases.`,
      { ...cellsBase(final), aux: auxDe(n - 2) },
    );

    r.push(
      "done",
      `Suppression terminée : ${fmtList(final)}. Les éléments ${fmtList(final.slice(position))} ont tous été décalés d'une case vers la gauche.`,
      { ...cellsBase(final), status: "done", aux: auxDe(n - 2) },
    );
    r.print(`Tableau final : ${fmtList(final)}`);

    return r.frames;
  },
  code(input) {
    const { values, position } = input;
    const arr = values.join(", ");
    const n = values.length;
    const final = values.filter((_, i) => i !== position);
    const res = final.join(", ");
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${arr}]`, "start"),
        L(`position ← ${position}`, "start"),
        L(`k ← ${position}`, "init-k"),
        L(`tant que k ≤ ${n - 2} faire`, "init-k"),
        L("  T[k] ← T[k+1]        # décalage vers la gauche", "shift"),
        L("  k ← k + 1", "shift"),
        L("fin tant que", "shrink"),
        L(`retirer la dernière case      # le tableau a maintenant ${n - 1} cases`, "shrink"),
        L(`ecrire(T)             # [${res}]`, "done"),
        L("Fin", "done"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${arr}};`, "start"),
        L(`    int n = ${n};`),
        L(`    int position = ${position};`, "start"),
        L(`    for (int k = position; k <= n - 2; k++) {   // décalage gauche`, "init-k"),
        L("        T[k] = T[k + 1];              // on tire vers la gauche", "shift"),
        L("    }", "shrink"),
        L("    n = n - 1;                       // le tableau perd une case", "shrink"),
        L(`    printf("Tableau final : [${res}]\\n");`, "done"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${arr}]`, "start"),
        L(`position = ${position}`, "start"),
        L(`k = ${position}`, "init-k"),
        L(`while k <= ${n - 2}:`, "init-k"),
        L("    T[k] = T[k + 1]      # décalage vers la gauche", "shift"),
        L("    k = k + 1", "shift"),
        L("T.pop()                # retirer la dernière case", "shrink"),
        L(`print("Tableau final :", T)   # [${res}]`, "done"),
      ],
      Java: javaMain([
        L(`int[] T = {${arr}};`, "start"),
        L(`int n = ${n};`, "start"),
        L(`int position = ${position};`, "start"),
        L(`for (int k = position; k <= n - 2; k++) {   // décalage gauche`, "init-k"),
        L("    T[k] = T[k + 1];              // on tire vers la gauche", "shift"),
        L("}", "shrink"),
        L("n = n - 1;                       // le tableau perd une case", "shrink"),
        L(`System.out.println("Tableau final : [${res}]");`, "done"),
      ]),
      TypeScript: [
        L(`const T: number[] = [${arr}];`, "start"),
        L(`const position: number = ${position};`, "start"),
        L(`let k: number = ${position};`, "init-k"),
        L(`while (k <= ${n - 2}) {`, "init-k"),
        L("  T[k] = T[k + 1];          // décalage vers la gauche", "shift"),
        L("  k = k + 1;", "shift"),
        L("}", "shrink"),
        L("T.pop();                   // retirer la dernière case", "shrink"),
        L(`console.log("Tableau final :", T);   // [${res}]`, "done"),
      ],
      JavaScript: [
        L(`const T = [${arr}];`, "start"),
        L(`const position = ${position};`, "start"),
        L(`let k = ${position};`, "init-k"),
        L(`while (k <= ${n - 2}) {`, "init-k"),
        L("  T[k] = T[k + 1];          // décalage vers la gauche", "shift"),
        L("  k = k + 1;", "shift"),
        L("}", "shrink"),
        L("T.pop();                   // retirer la dernière case", "shrink"),
        L(`console.log("Tableau final :", T);   // [${res}]`, "done"),
      ],
    };
  },
  counters: ["iterations", "assignments", "reads"],
  inputHint: "valeurs et position",
};
