import { parseNumberList, parseText } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type {
  AuxVar,
  QueueFrame,
  StackFrame,
} from "@/lib/simulation/types";
import { L, type Scenario } from "./types";

const pair = (name: string, value: string | number): AuxVar => ({
  name,
  value: String(value),
});

/* ------------------------------------------------------------------ Pile */

interface StackState {
  cells: (number | string | null)[];
  top: number;
  active: number | null;
  change: StackFrame["change"];
  status: StackFrame["status"];
  aux: AuxVar[];
}

const newStack = (cap: number): StackState => ({
  cells: Array<number | string | null>(cap).fill(null),
  top: -1,
  active: null,
  change: null,
  status: "run",
  aux: [],
});

const snapStack = (st: StackState): FrameContent<StackFrame> => ({
  cells: [...st.cells],
  top: st.top,
  active: st.active,
  change: st.change ? { ...st.change } : null,
  status: st.status,
  aux: st.aux.map((a) => ({ ...a })),
});

/* ------------------------------------------------------------------ File */

interface QueueState {
  cells: (number | string | null)[];
  head: number;
  tail: number;
  active: number | null;
  change: QueueFrame["change"];
  status: QueueFrame["status"];
  aux: AuxVar[];
}

const newQueue = (cap: number): QueueState => ({
  cells: Array<number | string | null>(cap).fill(null),
  head: 0,
  tail: -1,
  active: null,
  change: null,
  status: "run",
  aux: [],
});

const snapQueue = (st: QueueState): FrameContent<QueueFrame> => ({
  cells: [...st.cells],
  head: st.head,
  tail: st.tail,
  active: st.active,
  change: st.change ? { ...st.change } : null,
  status: st.status,
  aux: st.aux.map((a) => ({ ...a })),
});

/* ------------------------------------------------ 47. Empiler et dépiler */

export const empilerEtDepiler: Scenario<{ valeurs: number[] }> = {
  id: "empiler-et-depiler",
  lesson: 47,
  title: "Empiler et dépiler une pile",
  category: "piles",
  objective:
    "Empiler des valeurs dans une pile puis les dépiler : la dernière valeur empilée sort la première (LIFO).",
  fields: [
    {
      key: "valeurs",
      label: "Valeurs à empiler",
      kind: "text",
      placeholder: "7, 4, 9",
      help: "2 à 8 entiers, empilés dans l'ordre puis vidés.",
    },
  ],
  defaults: { valeurs: "7, 4, 9" },
  validate(raw) {
    const valeurs = parseNumberList(raw.valeurs, {
      label: "les valeurs",
      integers: true,
      minCount: 2,
      maxCount: 8,
    });
    if (!valeurs.ok) return { ok: false, errors: valeurs.errors };
    return { ok: true, value: { valeurs: valeurs.value } };
  },
  generate(input) {
    const r = recorder<StackFrame>("stack");
    const { valeurs } = input;
    const n = valeurs.length;
    const st = newStack(n);

    r.push(
      "start",
      `Pile vide : sommet ← -1. On va empiler les ${n} valeurs, puis les dépiler toutes.`,
      snapStack(st),
    );

    for (let i = 0; i < n; i++) {
      const v = valeurs[i];
      st.top = i;
      st.cells[i] = v;
      st.active = i;
      st.change = { index: i, op: "empiler", value: String(v) };
      st.aux = [
        pair("sommet", i),
        pair("valeur", v),
        pair("taille", i + 1),
      ];
      r.push("push", `Empiler ${v} : sommet ← ${i}.`, snapStack(st));
      r.bump("assignments");
    }

    st.change = null;
    st.active = null;
    st.aux = [pair("sommet", n - 1), pair("taille", n)];
    r.push(
      "contenu",
      `Sommet = ${n - 1} : la pile est pleine. On la vide maintenant — le dernier empilé (${valeurs[n - 1]}) sortira en premier (LIFO).`,
      snapStack(st),
    );

    while (st.top >= 0) {
      const idx = st.top;
      const v = st.cells[idx];
      st.change = { index: idx, op: "dépiler", value: String(v) };
      st.cells[idx] = null;
      st.top = idx - 1;
      st.active = st.top >= 0 ? st.top : null;
      st.aux = [
        pair("sommet", st.top),
        pair("retiré", String(v)),
        pair("taille", st.top + 1),
      ];
      r.print(`retiré = ${v}`);
      r.push(
        "pop",
        `Dépiler ${v} : sommet ← ${st.top}.`,
        snapStack(st),
      );
      r.bump("reads");
    }

    st.status = "done";
    st.active = null;
    st.aux = [pair("sommet", -1), pair("taille", 0)];
    r.push(
      "end",
      "Sommet = -1 : la pile est vide. Dépiler à nouveau serait une erreur (débordement de pile).",
      snapStack(st),
    );
    return r.frames;
  },
  code(input) {
    const { valeurs } = input;
    const list = valeurs.join(", ");
    return {
      Pseudocode: [
        L("Début"),
        L(`T ← [${list}]`),
        L(`pile ← tableau d'entiers de taille ${valeurs.length}`),
        L("sommet ← -1", "start"),
        L(`pour i de 0 à ${valeurs.length - 1} faire`, "push"),
        L("  sommet ← sommet + 1", "push"),
        L("  pile[sommet] ← T[i]", "push"),
        L("fin pour", "push"),
        L("tant que sommet >= 0 faire", "contenu", "pop", "end"),
        L('  ecrire("retiré = " + pile[sommet])', "pop"),
        L("  sommet ← sommet - 1", "pop"),
        L("fin tant que", "pop"),
        L("Fin"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${list}};`),
        L(`    int n = ${valeurs.length};`),
        L(`    int pile[${valeurs.length}];`),
        L("    int sommet = -1;", "start"),
        L("    for (int i = 0; i < n; i++) {", "push"),
        L("        sommet = sommet + 1;", "push"),
        L("        pile[sommet] = T[i];", "push"),
        L("    }", "push"),
        L('    while (sommet >= 0) {', "contenu", "pop", "end"),
        L('        printf("retiré = %d\\n", pile[sommet]);', "pop"),
        L("        sommet = sommet - 1;", "pop"),
        L("    }", "pop"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${list}]`),
        L(`n = ${valeurs.length}`),
        L(`pile = [None] * n`),
        L("sommet = -1", "start"),
        L("for i in range(n):", "push"),
        L("    sommet = sommet + 1", "push"),
        L("    pile[sommet] = T[i]", "push"),
        L("while sommet >= 0:", "contenu", "pop", "end"),
        L("    print('retiré =', pile[sommet])", "pop"),
        L("    sommet = sommet - 1", "pop"),
      ],
      Java: [
        L("public class Main {"),
        L("    public static void main(String[] args) {"),
        L(`        int[] T = {${list}};`),
        L(`        int n = ${valeurs.length};`),
        L(`        int[] pile = new int[n];`),
        L("        int sommet = -1;", "start"),
        L("        for (int i = 0; i < n; i++) {", "push"),
        L("            sommet = sommet + 1;", "push"),
        L("            pile[sommet] = T[i];", "push"),
        L("        }", "push"),
        L('        while (sommet >= 0) {', "contenu", "pop", "end"),
        L('            System.out.println("retiré = " + pile[sommet]);', "pop"),
        L("            sommet = sommet - 1;", "pop"),
        L("        }", "pop"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L(`const T = [${list}];`),
        L(`const n = ${valeurs.length};`),
        L("const pile: (number | null)[] = Array(n).fill(null);"),
        L("let sommet = -1;", "start"),
        L("for (let i = 0; i < n; i++) {", "push"),
        L("  sommet = sommet + 1;", "push"),
        L("  pile[sommet] = T[i];", "push"),
        L("}", "push"),
        L("while (sommet >= 0) {", "contenu", "pop", "end"),
        L("  console.log(`retiré = ${pile[sommet]}`);", "pop"),
        L("  sommet = sommet - 1;", "pop"),
        L("}", "pop"),
      ],
      JavaScript: [
        L(`const T = [${list}];`),
        L(`const n = ${valeurs.length};`),
        L("const pile = Array(n).fill(null);"),
        L("let sommet = -1;", "start"),
        L("for (let i = 0; i < n; i++) {", "push"),
        L("  sommet = sommet + 1;", "push"),
        L("  pile[sommet] = T[i];", "push"),
        L("}", "push"),
        L("while (sommet >= 0) {", "contenu", "pop", "end"),
        L("  console.log(`retiré = ${pile[sommet]}`);", "pop"),
        L("  sommet = sommet - 1;", "pop"),
        L("}", "pop"),
      ],
    };
  },
  counters: ["iterations", "assignments", "reads"],
  inputHint: "Valeurs",
};

/* ------------------------------------------------ 48. Enfiler et défiler */

export const enfilerEtDefiler: Scenario<{ valeurs: number[] }> = {
  id: "enfiler-et-defiler",
  lesson: 48,
  title: "Enfiler et défiler une file",
  category: "piles",
  objective:
    "Enfiler des valeurs dans une file puis les défiler : la première valeur enfilée sort la première (FIFO).",
  fields: [
    {
      key: "valeurs",
      label: "Valeurs à enfiler",
      kind: "text",
      placeholder: "7, 4, 9",
      help: "2 à 8 entiers, enfilés dans l'ordre puis vidés.",
    },
  ],
  defaults: { valeurs: "7, 4, 9" },
  validate(raw) {
    const valeurs = parseNumberList(raw.valeurs, {
      label: "les valeurs",
      integers: true,
      minCount: 2,
      maxCount: 8,
    });
    if (!valeurs.ok) return { ok: false, errors: valeurs.errors };
    return { ok: true, value: { valeurs: valeurs.value } };
  },
  generate(input) {
    const r = recorder<QueueFrame>("queue");
    const { valeurs } = input;
    const n = valeurs.length;
    const st = newQueue(n);

    r.push(
      "start",
      `File vide : tête ← 0, queue ← -1. On va enfiler les ${n} valeurs puis les défiler toutes.`,
      snapQueue(st),
    );

    for (let i = 0; i < n; i++) {
      const v = valeurs[i];
      st.tail = i;
      st.cells[i] = v;
      st.active = i;
      st.change = { index: i, op: "enfiler", value: String(v) };
      st.aux = [pair("tête", 0), pair("queue", i), pair("taille", i + 1)];
      r.push("enfiler", `Enfiler ${v} : queue ← ${i}.`, snapQueue(st));
      r.bump("assignments");
    }

    st.change = null;
    st.active = null;
    st.aux = [pair("tête", 0), pair("queue", n - 1), pair("taille", n)];
    r.push(
      "contenu",
      `File complète : ${n} valeurs, de la tête (0) à la queue (${n - 1}). On la vide — la première enfilée (${valeurs[0]}) sortira en premier (FIFO).`,
      snapQueue(st),
    );

    while (st.head <= st.tail) {
      const idx = st.head;
      const v = st.cells[idx];
      st.change = { index: idx, op: "défiler", value: String(v) };
      st.head = idx + 1;
      st.active = st.head <= st.tail ? st.head : null;
      st.aux = [
        pair("tête", st.head),
        pair("queue", st.tail),
        pair("retiré", String(v)),
      ];
      r.print(`retiré = ${v}`);
      r.push("defiler", `Défiler ${v} : tête ← ${st.head}.`, snapQueue(st));
      r.bump("reads");
    }

    st.status = "done";
    st.active = null;
    st.aux = [
      pair("tête", n),
      pair("queue", n - 1),
      pair("taille", 0),
    ];
    r.push(
      "end",
      `tête (${n}) > queue (${n - 1}) : la file est vide. Défiler à nouveau serait une erreur (débordement de file).`,
      snapQueue(st),
    );
    return r.frames;
  },
  code(input) {
    const { valeurs } = input;
    const list = valeurs.join(", ");
    return {
      Pseudocode: [
        L("Début"),
        L(`T ← [${list}]`),
        L(`file ← tableau de taille ${valeurs.length}`),
        L("tête ← 0", "start"),
        L("queue ← -1", "start"),
        L(`pour i de 0 à ${valeurs.length - 1} faire`, "enfiler"),
        L("  queue ← queue + 1", "enfiler"),
        L("  file[queue] ← T[i]", "enfiler"),
        L("fin pour", "enfiler"),
        L("tant que tête <= queue faire", "contenu", "defiler", "end"),
        L('  ecrire("retiré = " + file[tête])', "defiler"),
        L("  tête ← tête + 1", "defiler"),
        L("fin tant que", "defiler"),
        L("Fin"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int T[] = {${list}};`),
        L(`    int n = ${valeurs.length};`),
        L(`    int file[${valeurs.length}];`),
        L("    int tete = 0;", "start"),
        L("    int queue = -1;", "start"),
        L("    for (int i = 0; i < n; i++) {", "enfiler"),
        L("        queue = queue + 1;", "enfiler"),
        L("        file[queue] = T[i];", "enfiler"),
        L("    }", "enfiler"),
        L("    while (tete <= queue) {", "contenu", "defiler", "end"),
        L('        printf("retiré = %d\\n", file[tete]);', "defiler"),
        L("        tete = tete + 1;", "defiler"),
        L("    }", "defiler"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`T = [${list}]`),
        L(`n = ${valeurs.length}`),
        L(`file = [None] * n`),
        L("tete = 0", "start"),
        L("queue = -1", "start"),
        L("for i in range(n):", "enfiler"),
        L("    queue = queue + 1", "enfiler"),
        L("    file[queue] = T[i]", "enfiler"),
        L("while tete <= queue:", "contenu", "defiler", "end"),
        L("    print('retiré =', file[tete])", "defiler"),
        L("    tete = tete + 1", "defiler"),
      ],
      Java: [
        L("public class Main {"),
        L("    public static void main(String[] args) {"),
        L(`        int[] T = {${list}};`),
        L(`        int n = ${valeurs.length};`),
        L(`        int[] file = new int[n];`),
        L("        int tete = 0;", "start"),
        L("        int queue = -1;", "start"),
        L("        for (int i = 0; i < n; i++) {", "enfiler"),
        L("            queue = queue + 1;", "enfiler"),
        L("            file[queue] = T[i];", "enfiler"),
        L("        }", "enfiler"),
        L("        while (tete <= queue) {", "contenu", "defiler", "end"),
        L('            System.out.println("retiré = " + file[tete]);', "defiler"),
        L("            tete = tete + 1;", "defiler"),
        L("        }", "defiler"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L(`const T = [${list}];`),
        L(`const n = ${valeurs.length};`),
        L("const file: (number | null)[] = Array(n).fill(null);"),
        L("let tete = 0;", "start"),
        L("let queue = -1;", "start"),
        L("for (let i = 0; i < n; i++) {", "enfiler"),
        L("  queue = queue + 1;", "enfiler"),
        L("  file[queue] = T[i];", "enfiler"),
        L("}", "enfiler"),
        L("while (tete <= queue) {", "contenu", "defiler", "end"),
        L("  console.log(`retiré = ${file[tete]}`);", "defiler"),
        L("  tete = tete + 1;", "defiler"),
        L("}", "defiler"),
      ],
      JavaScript: [
        L(`const T = [${list}];`),
        L(`const n = ${valeurs.length};`),
        L("const file = Array(n).fill(null);"),
        L("let tete = 0;", "start"),
        L("let queue = -1;", "start"),
        L("for (let i = 0; i < n; i++) {", "enfiler"),
        L("  queue = queue + 1;", "enfiler"),
        L("  file[queue] = T[i];", "enfiler"),
        L("}", "enfiler"),
        L("while (tete <= queue) {", "contenu", "defiler", "end"),
        L("  console.log(`retiré = ${file[tete]}`);", "defiler"),
        L("  tete = tete + 1;", "defiler"),
        L("}", "defiler"),
      ],
    };
  },
  counters: ["iterations", "assignments", "reads"],
  inputHint: "Valeurs",
};

/* -------------------------------------- 49. Inverser une chaîne (pile) */

export const inverserAvecUnePile: Scenario<{ texte: string }> = {
  id: "inverser-une-chaine-avec-une-pile",
  lesson: 49,
  title: "Inverser une chaîne avec une pile",
  category: "piles",
  objective:
    "Utiliser une pile pour inverser une chaîne : les caractères empilés ressortent dans l'ordre inverse (LIFO).",
  fields: [
    {
      key: "texte",
      label: "Chaîne à inverser",
      kind: "text",
      placeholder: "algorithme",
      help: "De 2 à 24 caractères.",
    },
  ],
  defaults: { texte: "algorithme" },
  validate(raw) {
    const texte = parseText(raw.texte, {
      label: "la chaîne",
      min: 2,
      max: 24,
    });
    if (!texte.ok) return { ok: false, errors: texte.errors };
    return { ok: true, value: { texte: texte.value } };
  },
  generate(input) {
    const r = recorder<StackFrame>("stack");
    const chars = [...input.texte];
    const n = chars.length;
    const st = newStack(n);

    r.push(
      "start",
      `Pile vide (sommet ← -1) : on va empiler les ${n} caractères de « ${input.texte} », puis les dépiler pour construire l'inverse.`,
      snapStack(st),
    );

    for (let i = 0; i < n; i++) {
      const c = chars[i];
      st.top = i;
      st.cells[i] = c;
      st.active = i;
      st.change = { index: i, op: "empiler", value: c };
      st.aux = [
        pair("sommet", i),
        pair("caractère", c),
        pair("sortie", ""),
      ];
      r.push("push", `Empiler « ${c} » : sommet ← ${i}.`, snapStack(st));
      r.bump("assignments");
    }

    st.change = null;
    let sortie = "";
    while (st.top >= 0) {
      const idx = st.top;
      const c = String(st.cells[idx]);
      st.change = { index: idx, op: "dépiler", value: c };
      st.cells[idx] = null;
      st.top = idx - 1;
      st.active = st.top >= 0 ? st.top : null;
      sortie = sortie + c;
      st.aux = [
        pair("sommet", st.top),
        pair("caractère", c),
        pair("sortie", `« ${sortie} »`),
      ];
      r.print(`sortie = ${sortie}`);
      r.push(
        "pop",
        `Dépiler « ${c} » : on l'ajoute à la sortie → « ${sortie} ».`,
        snapStack(st),
      );
      r.bump("reads");
    }

    st.status = "done";
    st.active = null;
    st.aux = [
      pair("sommet", -1),
      pair("sortie", `« ${sortie} »`),
      pair("longueur", n),
    ];
    r.print(`inverse = ${sortie}`);
    r.push(
      "end",
      `Pile vide : la chaîne inversée est « ${sortie} » — le dernier caractère empilé est sorti en premier.`,
      snapStack(st),
    );
    return r.frames;
  },
  code(input) {
    const texte = input.texte;
    const n = [...texte].length;
    return {
      Pseudocode: [
        L("Début"),
        L(`ch ← "${texte}"`),
        L(`n ← ${n}`),
        L("pile ← tableau de caractère de taille n"),
        L("sommet ← -1", "start"),
        L("sortie ← \"\""),
        L("pour i de 0 à n-1 faire", "push"),
        L("  sommet ← sommet + 1", "push"),
        L("  pile[sommet] ← ch[i]", "push"),
        L("fin pour", "push"),
        L("tant que sommet >= 0 faire", "pop"),
        L("  sortie ← sortie + pile[sommet]", "pop"),
        L("  sommet ← sommet - 1", "pop"),
        L('  ecrire("sortie = " + sortie)', "pop"),
        L("fin tant que", "pop"),
        L('ecrire("inverse = " + sortie)', "end"),
        L("Fin"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#include <string.h>"),
        L(""),
        L("int main(void) {"),
        L(`    char ch[] = "${texte}";`),
        L(`    int n = ${n};`),
        L(`    char pile[${n}];`),
        L("    int sommet = -1;", "start"),
        L('    char sortie[64] = "";'),
        L("    for (int i = 0; i < n; i++) {", "push"),
        L("        sommet = sommet + 1;", "push"),
        L("        pile[sommet] = ch[i];", "push"),
        L("    }", "push"),
        L("    while (sommet >= 0) {", "pop"),
        L("        strcat(sortie, (char[]){pile[sommet], 0});", "pop"),
        L("        sommet = sommet - 1;", "pop"),
        L('        printf("sortie = %s\\n", sortie);', "pop"),
        L("    }", "pop"),
        L('    printf("inverse = %s\\n", sortie);', "end"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`ch = "${texte}"`),
        L(`n = ${n}`),
        L("pile = [None] * n"),
        L("sommet = -1", "start"),
        L("sortie = ''"),
        L("for i in range(n):", "push"),
        L("    sommet = sommet + 1", "push"),
        L("    pile[sommet] = ch[i]", "push"),
        L("while sommet >= 0:", "pop"),
        L("    sortie = sortie + pile[sommet]", "pop"),
        L("    sommet = sommet - 1", "pop"),
        L("    print('sortie =', sortie)", "pop"),
        L("print('inverse =', sortie)", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    public static void main(String[] args) {"),
        L(`        String ch = "${texte}";`),
        L(`        int n = ${n};`),
        L(`        char[] pile = new char[n];`),
        L("        int sommet = -1;", "start"),
        L('        StringBuilder sortie = new StringBuilder();'),
        L("        for (int i = 0; i < n; i++) {", "push"),
        L("            sommet = sommet + 1;", "push"),
        L("            pile[sommet] = ch.charAt(i);", "push"),
        L("        }", "push"),
        L("        while (sommet >= 0) {", "pop"),
        L("            sortie.append(pile[sommet]);", "pop"),
        L("            sommet = sommet - 1;", "pop"),
        L('            System.out.println("sortie = " + sortie);', "pop"),
        L("        }", "pop"),
        L('        System.out.println("inverse = " + sortie);', "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L(`const ch = "${texte}";`),
        L(`const n = ${n};`),
        L("const pile: (string | null)[] = Array(n).fill(null);"),
        L("let sommet = -1;", "start"),
        L('let sortie = "";'),
        L("for (let i = 0; i < n; i++) {", "push"),
        L("  sommet = sommet + 1;", "push"),
        L("  pile[sommet] = ch[i];", "push"),
        L("}", "push"),
        L("while (sommet >= 0) {", "pop"),
        L("  sortie += pile[sommet];", "pop"),
        L("  sommet = sommet - 1;", "pop"),
        L("  console.log(`sortie = ${sortie}`);", "pop"),
        L("}", "pop"),
        L("console.log(`inverse = ${sortie}`);", "end"),
      ],
      JavaScript: [
        L(`const ch = "${texte}";`),
        L(`const n = ${n};`),
        L("const pile = Array(n).fill(null);"),
        L("let sommet = -1;", "start"),
        L('let sortie = "";'),
        L("for (let i = 0; i < n; i++) {", "push"),
        L("  sommet = sommet + 1;", "push"),
        L("  pile[sommet] = ch[i];", "push"),
        L("}", "push"),
        L("while (sommet >= 0) {", "pop"),
        L("  sortie += pile[sommet];", "pop"),
        L("  sommet = sommet - 1;", "pop"),
        L("  console.log(`sortie = ${sortie}`);", "pop"),
        L("}", "pop"),
        L("console.log(`inverse = ${sortie}`);", "end"),
      ],
    };
  },
  counters: ["iterations", "assignments", "reads"],
  inputHint: "Texte",
};
