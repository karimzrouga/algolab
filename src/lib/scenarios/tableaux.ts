import { parseNumberList } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type { CellsFrame } from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type Scenario } from "./types";

const cellsBase = (values: number[]): FrameContent<CellsFrame> => ({
  values,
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

/* ------------------------------------------------------------------ */
/* 25. Parcourir un tableau                                             */
/* ------------------------------------------------------------------ */

type ParcourirInput = number[];

export const parcourirUnTableau: Scenario<ParcourirInput> = {
  id: "parcourir-un-tableau",
  lesson: 25,
  title: "Parcourir un tableau",
  category: "tableaux",
  objective:
    "Un tableau stocke plusieurs valeurs sous un même nom. Chaque case est repérée par un indice partant de 0. Un compteur i avance case après case jusqu'à atteindre la longueur du tableau.",
  fields: [arrayField],
  defaults: { valeurs: "8, 3, 6, 1, 5" },
  validate(raw) {
    const list = parseArray(raw.valeurs ?? "");
    if (!list.ok) return list;
    return { ok: true, value: list.value };
  },
  generate(input) {
    const r = recorder<CellsFrame>("cells");
    const values = input;
    const n = values.length;
    const base = cellsBase(values);

    r.push(
      "start",
      `Le tableau T contient ${n} valeurs numérotées de 0 à ${n - 1}. Objectif : afficher chaque valeur, une par une.`,
      { ...base, aux: [] },
    );

    r.push(
      "init",
      "On crée le compteur i : il contiendra l'indice de la case à lire. i ← 0 (première case).",
      { ...base, aux: [{ name: "i", value: "0" }] },
    );
    r.bump("assignments");

    let i = 0;
    let stop = false;
    while (!stop) {
      if (i < n) {
        r.push(
          "cond",
          `Condition : i (${i}) < longueur (${n}) ? Oui : on entre dans la boucle.`,
          {
            ...base,
            visited: values.map((_, k) => k).filter((k) => k < i),
            aux: [{ name: "i", value: String(i) }],
          },
        );
        r.bump("iterations");

        r.push(
          "read",
          `Lecture de la case d'indice ${i} : T[${i}] = ${values[i]}.`,
          {
            ...base,
            active: i,
            visited: values.map((_, k) => k).filter((k) => k <= i),
            aux: [{ name: "i", value: String(i) }],
          },
        );
        r.bump("reads");
        r.print(`T[${i}] = ${values[i]}`);

        r.push(
          "incr",
          `Le compteur avance : i ← i + 1, soit ${i + 1}.`,
          {
            ...base,
            visited: values.map((_, k) => k).filter((k) => k <= i),
            aux: [{ name: "i", value: String(i + 1) }],
          },
        );
        r.bump("assignments");

        i += 1;
      } else {
        r.push(
          "cond",
          `Condition : i (${i}) < longueur (${n}) ? Non : la boucle s'arrête.`,
          {
            ...base,
            visited: values.map((_, k) => k),
            aux: [{ name: "i", value: String(i) }],
          },
        );
        stop = true;
      }
    }

    r.push(
      "end",
      `Parcours terminé : les ${n} cases ont été lues une seule fois, dans l'ordre 0 → ${n - 1}.`,
      {
        ...base,
        visited: values.map((_, k) => k),
        status: "done",
        aux: [{ name: "i", value: String(n) }],
      },
    );

    return r.frames;
  },
  code(input) {
    const values = input.join(", ");
    const n = input.length;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${values}]`, "start"),
        L("i ← 0", "init"),
        L(`tant que i < ${n} faire`, "cond"),
        L("  ecrire(T[i])   # lecture de la case i", "read"),
        L("  i ← i + 1", "incr"),
        L("fin tant que", "cond"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${values}};`),
        L(`    int n = ${n};`),
        L("    int i = 0;                  // indice de départ", "init"),
        L("    while (i < n) {             // tant que i < n", "cond"),
        L('        printf("T[%d] = %d\\n", i, T[i]);  // lecture de la case i', "read"),
        L("        i = i + 1;              // le compteur avance", "incr"),
        L("    }", "cond"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${values}]`, "start"),
        L("i = 0                        # indice de départ", "init"),
        L(`while i < ${n}:`, "cond"),
        L('    print(f"T[{i}] = {T[i]}")   # lecture de la case i', "read"),
        L("    i = i + 1                 # le compteur avance", "incr"),
      ],
      Java: javaMain([
        L(`int[] T = {${values}};`, "start"),
        L(`int n = ${n};`),
        L("int i = 0;                  // indice de départ", "init"),
        L("while (i < n) {             // tant que i < n", "cond"),
        L('    System.out.println("T[" + i + "] = " + T[i]);  // lecture de la case i', "read"),
        L("    i = i + 1;              // le compteur avance", "incr"),
        L("}", "cond"),
      ]),
      TypeScript: [
        L(`const T: number[] = [${values}];`, "start"),
        L(`const n: number = ${n};`),
        L("let i: number = 0;                  // indice de départ", "init"),
        L("while (i < n) {                     // tant que i < n", "cond"),
        L("  console.log(`T[${i}] = ${T[i]}`);   // lecture de la case i", "read"),
        L("  i = i + 1;                        // le compteur avance", "incr"),
        L("}", "cond"),
      ],
      JavaScript: [
        L(`const T = [${values}];`, "start"),
        L(`const n = ${n};`),
        L("let i = 0;                  // indice de départ", "init"),
        L("while (i < n) {             // tant que i < n", "cond"),
        L("  console.log(`T[${i}] = ${T[i]}`);   // lecture de la case i", "read"),
        L("  i = i + 1;                // le compteur avance", "incr"),
        L("}", "cond"),
      ],
    };
  },
  counters: ["iterations", "reads", "assignments"],
  inputHint: "valeurs du tableau",
};

/* ------------------------------------------------------------------ */
/* 26. Calculer une somme                                               */
/* ------------------------------------------------------------------ */

export const calculerUneSomme: Scenario<ParcourirInput> = {
  id: "calculer-une-somme",
  lesson: 26,
  title: "Calculer une somme",
  category: "tableaux",
  objective:
    "Additionner tous les éléments d'un tableau : on garde un accumulateur (somme) initialisé à 0, puis on lui ajoute chaque valeur rencontrée au fil du parcours.",
  fields: [arrayField],
  defaults: { valeurs: "8, 3, 6, 1, 5" },
  validate(raw) {
    const list = parseArray(raw.valeurs ?? "");
    if (!list.ok) return list;
    return { ok: true, value: list.value };
  },
  generate(input) {
    const r = recorder<CellsFrame>("cells");
    const values = input;
    const n = values.length;
    const base = cellsBase(values);

    r.push(
      "start",
      `Objectif : calculer la somme des ${n} valeurs du tableau T.`,
      { ...base, aux: [] },
    );

    r.push(
      "init-somme",
      "L'accumulateur somme démarre à 0 : sans cette initialisation, la première addition serait faussée.",
      { ...base, aux: [{ name: "somme", value: "0" }] },
    );
    r.bump("assignments");

    r.push(
      "init-i",
      "Le compteur i commence à 0 (première case).",
      {
        ...base,
        aux: [
          { name: "somme", value: "0" },
          { name: "i", value: "0" },
        ],
      },
    );
    r.bump("assignments");

    let somme = 0;
    let i = 0;
    let stop = false;
    while (!stop) {
      if (i < n) {
        const aux = (s: number, idx: number) => [
          { name: "somme", value: String(s) },
          { name: "i", value: String(idx) },
        ];

        r.push(
          "cond",
          `Condition : i (${i}) < longueur (${n}) ? Oui, on traite la case ${i}.`,
          {
            ...base,
            visited: values.map((_, k) => k).filter((k) => k < i),
            aux: aux(somme, i),
          },
        );
        r.bump("iterations");

        const precedent = somme;
        somme += values[i];

        r.push(
          "add",
          `somme ← somme + T[${i}] : ${precedent} + ${values[i]} = ${somme}.`,
          {
            ...base,
            active: i,
            visited: values.map((_, k) => k).filter((k) => k <= i),
            aux: aux(somme, i),
          },
        );
        r.bump("assignments");
        r.bump("reads");

        r.push(
          "incr",
          `Le compteur avance : i ← ${i + 1}.`,
          {
            ...base,
            active: i,
            visited: values.map((_, k) => k).filter((k) => k <= i),
            aux: aux(somme, i + 1),
          },
        );
        r.bump("assignments");

        i += 1;
      } else {
        r.push(
          "cond",
          `Condition : i (${i}) < longueur (${n}) ? Non : parcours terminé.`,
          {
            ...base,
            visited: values.map((_, k) => k),
            aux: [
              { name: "somme", value: String(somme) },
              { name: "i", value: String(i) },
            ],
          },
        );
        stop = true;
      }
    }

    r.push(
      "print",
      `On affiche la somme finale : ${somme}.`,
      {
        ...base,
        visited: values.map((_, k) => k),
        status: "done",
        aux: [
          { name: "somme", value: String(somme) },
          { name: "i", value: String(n) },
        ],
      },
    );
    r.bump("reads");
    r.print(`somme = ${somme}`);

    r.push(
      "end",
      `Les ${n} valeurs ont été ajoutées une par une : ${values.join(" + ")} = ${somme}.`,
      {
        ...base,
        visited: values.map((_, k) => k),
        status: "done",
        aux: [
          { name: "somme", value: String(somme) },
          { name: "i", value: String(n) },
        ],
      },
    );

    return r.frames;
  },
  code(input) {
    const values = input.join(", ");
    const n = input.length;
    const total = input.reduce((s, v) => s + v, 0);
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`T ← [${values}]`, "start"),
        L("somme ← 0", "init-somme"),
        L("i ← 0", "init-i"),
        L(`tant que i < ${n} faire`, "cond"),
        L("  somme ← somme + T[i]", "add"),
        L("  i ← i + 1", "incr"),
        L("fin tant que", "cond"),
        L(`ecrire(somme)   # ${total}`, "print"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${values}};`),
        L(`    int n = ${n};`),
        L("    int somme = 0;              // accumulateur initialisé à 0", "init-somme"),
        L("    int i = 0;                  // indice de départ", "init-i"),
        L("    while (i < n) {", "cond"),
        L("        somme = somme + T[i];  // on ajoute la case courante", "add"),
        L("        i = i + 1;             // le compteur avance", "incr"),
        L("    }", "cond"),
        L(`    printf("somme = %d\\n", somme);  // ${total}`, "print"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${values}]`, "start"),
        L("somme = 0                   # accumulateur initialisé à 0", "init-somme"),
        L("i = 0                       # indice de départ", "init-i"),
        L(`while i < ${n}:`, "cond"),
        L("    somme = somme + T[i]    # on ajoute la case courante", "add"),
        L("    i = i + 1               # le compteur avance", "incr"),
        L(`print("somme =", somme)     # ${total}`, "print"),
      ],
      Java: javaMain([
        L(`int[] T = {${values}};`, "start"),
        L(`int n = ${n};`),
        L("int somme = 0;              // accumulateur initialisé à 0", "init-somme"),
        L("int i = 0;                  // indice de départ", "init-i"),
        L("while (i < n) {", "cond"),
        L("    somme = somme + T[i];  // on ajoute la case courante", "add"),
        L("    i = i + 1;             // le compteur avance", "incr"),
        L("}", "cond"),
        L(`System.out.println("somme = " + somme);  // ${total}`, "print"),
      ]),
      TypeScript: [
        L(`const T: number[] = [${values}];`, "start"),
        L(`const n: number = ${n};`),
        L("let somme: number = 0;              // accumulateur initialisé à 0", "init-somme"),
        L("let i: number = 0;                  // indice de départ", "init-i"),
        L("while (i < n) {                     // tant que i < n", "cond"),
        L("  somme = somme + T[i];             // on ajoute la case courante", "add"),
        L("  i = i + 1;                        // le compteur avance", "incr"),
        L("}", "cond"),
        L(`console.log("somme =", somme);      // ${total}`, "print"),
      ],
      JavaScript: [
        L(`const T = [${values}];`, "start"),
        L(`const n = ${n};`),
        L("let somme = 0;              // accumulateur initialisé à 0", "init-somme"),
        L("let i = 0;                  // indice de départ", "init-i"),
        L("while (i < n) {", "cond"),
        L("  somme = somme + T[i];     // on ajoute la case courante", "add"),
        L("  i = i + 1;                // le compteur avance", "incr"),
        L("}", "cond"),
        L(`console.log("somme =", somme);  // ${total}`, "print"),
      ],
    };
  },
  counters: ["iterations", "reads", "assignments"],
  inputHint: "valeurs du tableau",
};
