import { parseText } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type { StringFrame } from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type Scenario } from "./types";

interface ChaineInput {
  chaine: string;
  cible: string;
}

export const manipulerUneChaine: Scenario<ChaineInput> = {
  id: "manipuler-une-chaine",
  lesson: 45,
  title: "Manipuler une chaîne",
  category: "chaines",
  objective:
    "Une chaîne est une suite de caractères indexés à partir de 0. On peut en mesurer la longueur, la parcourir, comparer chaque caractère à une cible, concaténer du texte et inverser l'ordre des caractères.",
  fields: [
    {
      key: "chaine",
      label: "Chaîne de caractères",
      kind: "text",
      placeholder: "bonjour",
      help: "1 à 24 caractères.",
    },
    {
      key: "caractere",
      label: "Caractère recherché",
      kind: "text",
      placeholder: "o",
      help: "Un seul caractère (ex. : o, a, 7).",
    },
  ],
  defaults: { chaine: "bonjour", caractere: "o" },
  validate(raw) {
    const chaine = parseText(raw.chaine ?? "", {
      label: "la chaîne de caractères",
      min: 1,
      max: 24,
    });
    if (!chaine.ok) return chaine;
    const brut = (raw.caractere ?? "").trim();
    if (!brut) {
      return { ok: false, errors: ["Saisissez le caractère recherché (un seul caractère)."] };
    }
    if (brut.length > 1) {
      return {
        ok: false,
        errors: [
          `Le champ caractère doit contenir un seul caractère (vous avez saisi « ${brut} »).`,
        ],
      };
    }
    return { ok: true, value: { chaine: chaine.value, cible: brut } };
  },
  generate(input) {
    const r = recorder<StringFrame>("string");
    const { chaine, cible } = input;
    const chars = Array.from(chaine);
    const n = chars.length;

    const base = (
      index: number | null,
      visited: number[],
      aux: { name: string; value: string | null }[],
      results: { label: string; value: string }[] = [],
    ): FrameContent<StringFrame> => ({
      chars,
      index,
      visited,
      aux,
      results,
      status: "run",
    });

    r.push(
      "assign",
      `La chaîne « ${chaine} » est une suite de ${n} caractères indexés de 0 à ${n - 1}.`,
      base(null, [], [{ name: "chaine", value: `« ${chaine} »` }]),
    );

    r.push(
      "length",
      `longueur ← longueurDe(chaine) : il y a ${n} caractères.`,
      base(
        null,
        [],
        [
          { name: "chaine", value: `« ${chaine} »` },
          { name: "longueur", value: String(n) },
        ],
      ),
    );
    r.bump("assignments");

    r.push(
      "print-length",
      `On affiche la longueur : ${n}.`,
      base(
        null,
        [],
        [
          { name: "chaine", value: `« ${chaine} »` },
          { name: "longueur", value: String(n) },
        ],
      ),
    );
    r.bump("reads");
    r.print(`longueur = ${n}`);

    r.push(
      "loop",
      `Début de la boucle : on va examiner chaque caractère de gauche à droite (i ← 0).`,
      base(
        null,
        [],
        [
          { name: "longueur", value: String(n) },
          { name: "i", value: "0" },
        ],
      ),
    );

    const visited: number[] = [];
    for (let i = 0; i < n; i++) {
      const auxBase = [
        { name: "longueur", value: String(n) },
        { name: "i", value: String(i) },
        { name: "caractere", value: chars[i] },
      ];

      r.push(
        "index",
        `caractere ← chaine[${i}] : le caractère d'indice ${i} est « ${chars[i]} ».`,
        base(i, [...visited], auxBase),
      );
      r.bump("iterations");
      r.bump("reads");

      const match = chars[i] === cible;
      r.push(
        "compare",
        match
          ? `Comparaison : caractere (« ${chars[i]} ») = cible (« ${cible} ») ? Oui !`
          : `Comparaison : caractere (« ${chars[i]} ») = cible (« ${cible} ») ? Non, on continue.`,
        base(i, [...visited], auxBase),
      );
      r.bump("comparisons");

      if (match) {
        visited.push(i);
        r.push(
          "found",
          `Correspondance trouvée à l'indice ${i} : on affiche ${i}.`,
          base(i, [...visited], auxBase),
        );
        r.bump("reads");
        r.print(`i = ${i}`);
      }
    }

    r.push(
      "loop-end",
      `i (${n}) atteint la longueur : le parcours des caractères est terminé.`,
      base(
        null,
        [...visited],
        [
          { name: "longueur", value: String(n) },
          { name: "i", value: String(n) },
        ],
      ),
    );

    const phrase = `${chaine}!`;
    r.push(
      "concat",
      `Concaténation : phrase ← chaine + "!" donne « ${phrase} » (${n} + 1 caractères).`,
      base(
        null,
        [...visited],
        [
          { name: "longueur", value: String(n) },
          { name: "phrase", value: `« ${phrase} »` },
        ],
        [{ label: "phrase", value: phrase }],
      ),
    );
    r.bump("assignments");

    r.push(
      "print-concat",
      `On affiche la phrase concaténée : « ${phrase} ».`,
      base(
        null,
        [...visited],
        [
          { name: "longueur", value: String(n) },
          { name: "phrase", value: `« ${phrase} »` },
        ],
        [{ label: "phrase", value: phrase }],
      ),
    );
    r.bump("reads");
    r.print(`phrase = ${phrase}`);

    const inverse = [...chars].reverse().join("");
    r.push(
      "reverse",
      `Inversion : on lit la chaîne de la fin vers le début → « ${inverse} ».`,
      base(
        null,
        [...visited],
        [
          { name: "longueur", value: String(n) },
          { name: "inverse", value: `« ${inverse} »` },
        ],
        [
          { label: "phrase", value: phrase },
          { label: "inverse", value: inverse },
        ],
      ),
    );
    r.bump("assignments");

    r.push(
      "print-reverse",
      `On affiche la chaîne inversée : « ${inverse} ».`,
      base(
        null,
        [...visited],
        [
          { name: "longueur", value: String(n) },
          { name: "inverse", value: `« ${inverse} »` },
        ],
        [
          { label: "phrase", value: phrase },
          { label: "inverse", value: inverse },
        ],
      ),
      );
    r.bump("reads");
    r.print(`inverse = ${inverse}`);

    r.push(
      "end",
      `Fin : parcours (${n} caractères), ${visited.filter((v) => chars[v] === cible).length} occurrence(s) de « ${cible} », concaténation et inversion effectuées.`,
      base(
        null,
        [...visited],
        [
          { name: "longueur", value: String(n) },
          { name: "inverse", value: `« ${inverse} »` },
        ],
        [
          { label: "phrase", value: phrase },
          { label: "inverse", value: inverse },
        ],
      ),
      );
    const last = r.frames[r.frames.length - 1];
    // l'ancre de fin reprend la dernière ligne exécutée
    last.anchor = "print-reverse";

    return r.frames;
  },
  code(input) {
    const { chaine, cible } = input;
    const inverse = Array.from(chaine).reverse().join("");
    const pyQuote = chaine.includes('"') ? "'" : '"';
    const cQuote = cible === "'" ? "\\'" : cible;

    return {
      Pseudocode: [
        L("Début", "start"),
        L(`chaine ← "${chaine}"`, "assign"),
        L("longueur ← longueurDe(chaine)", "length"),
        L("ecrire(longueur)", "print-length"),
        L("pour i de 0 à longueur-1 faire", "loop", "loop-end"),
        L("  caractere ← chaine[i]", "index"),
        L(`  si caractere = "${cible}" alors`, "compare"),
        L("    ecrire(i)        # occurrence trouvée", "found"),
        L("  fin si", "compare"),
        L("fin pour", "loop-end"),
        L(`phrase ← chaine + "!"   # ${chaine}!`, "concat"),
        L("ecrire(phrase)", "print-concat"),
        L(`inverse ← inverser(chaine)   # ${inverse}`, "reverse"),
        L("ecrire(inverse)", "print-reverse", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#include <string.h>"),
        L(""),
        L("int main(void) {"),
        L(`    char chaine[] = "${chaine}";`, "assign"),
        L("    int longueur = strlen(chaine);   // longueur de la chaîne", "length"),
        L('    printf("%d\\n", longueur);', "print-length"),
        L("    for (int i = 0; i < longueur; i++) {  // parcours caractère par caractère", "loop", "loop-end"),
        L("        char caractere = chaine[i];       // le caractère d'indice i", "index"),
        L(`        if (caractere == '${cQuote}') {        // comparaison avec la cible`, "compare"),
        L('            printf("%d\\n", i);           // occurrence trouvée', "found"),
        L("        }", "compare"),
        L("    }", "loop-end"),
        L("    char phrase[32];"),
        L("    strcpy(phrase, chaine);"),
        L('    strcat(phrase, "!");          // concaténation', "concat"),
        L('    printf("%s\\n", phrase);', "print-concat"),
        L(`    // inversion : on lit de la fin vers le début → ${inverse}`, "reverse"),
        L(`    printf("%s\\n", "${inverse}");`, "print-reverse"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`chaine = ${pyQuote}${chaine}${pyQuote}`, "assign"),
        L("longueur = len(chaine)          # longueur de la chaîne", "length"),
        L("print(longueur)", "print-length"),
        L("for i in range(longueur):       # parcours caractère par caractère", "loop", "loop-end"),
        L("    caractere = chaine[i]       # le caractère d'indice i", "index"),
        L(`    if caractere == ${pyQuote}${cible}${pyQuote}:      # comparaison`, "compare"),
        L("        print(i)                # occurrence trouvée", "found"),
        L(`phrase = chaine + "!"           # concaténation → ${chaine}!`, "concat"),
        L("print(phrase)", "print-concat"),
        L(`inverse = chaine[::-1]          # inversion → ${inverse}`, "reverse"),
        L("print(inverse)", "print-reverse", "end"),
      ],
      Java: javaMain([
        L(`String chaine = "${chaine}";`, "assign"),
        L("int longueur = chaine.length();   // longueur de la chaîne", "length"),
        L("System.out.println(longueur);", "print-length"),
        L("for (int i = 0; i < longueur; i++) {  // parcours caractère par caractère", "loop", "loop-end"),
        L("    char caractere = chaine.charAt(i);       // le caractère d'indice i", "index"),
        L(`    if (caractere == '${cQuote}') {        // comparaison avec la cible`, "compare"),
        L("        System.out.println(i);           // occurrence trouvée", "found"),
        L("    }", "compare"),
        L("}", "loop-end"),
        L(`String phrase = chaine + "!";   // concaténation → ${chaine}!`, "concat"),
        L("System.out.println(phrase);", "print-concat"),
        L(`// inversion : on lit de la fin vers le début → ${inverse}`, "reverse"),
        L("System.out.println(new StringBuilder(chaine).reverse().toString());", "print-reverse", "end"),
      ]),
      TypeScript: [
        L(`const chaine: string = ${pyQuote}${chaine}${pyQuote};`, "assign"),
        L("let longueur: number = chaine.length;   // longueur de la chaîne", "length"),
        L("console.log(longueur);", "print-length"),
        L("for (let i: number = 0; i < longueur; i++) {  // parcours caractère par caractère", "loop", "loop-end"),
        L("  const caractere: string = chaine[i];       // le caractère d'indice i", "index"),
        L(`  if (caractere === ${pyQuote}${cible}${pyQuote}) {      // comparaison`, "compare"),
        L("    console.log(i);                // occurrence trouvée", "found"),
        L("  }", "compare"),
        L("}", "loop-end"),
        L(`let phrase: string = chaine + "!";           // concaténation → ${chaine}!`, "concat"),
        L("console.log(phrase);", "print-concat"),
        L(`const inverse: string = [...chaine].reverse().join("");   // inversion → ${inverse}`, "reverse"),
        L("console.log(inverse);", "print-reverse", "end"),
      ],
      JavaScript: [
        L(`const chaine = ${pyQuote}${chaine}${pyQuote};`, "assign"),
        L("let longueur = chaine.length;   // longueur de la chaîne", "length"),
        L("console.log(longueur);", "print-length"),
        L("for (let i = 0; i < longueur; i++) {  // parcours caractère par caractère", "loop", "loop-end"),
        L("  const caractere = chaine[i];       // le caractère d'indice i", "index"),
        L(`  if (caractere === ${pyQuote}${cible}${pyQuote}) {      // comparaison`, "compare"),
        L("    console.log(i);            // occurrence trouvée", "found"),
        L("  }", "compare"),
        L("}", "loop-end"),
        L(`let phrase = chaine + "!";           // concaténation → ${chaine}!`, "concat"),
        L("console.log(phrase);", "print-concat"),
        L(`const inverse = [...chaine].reverse().join("");   // inversion → ${inverse}`, "reverse"),
        L("console.log(inverse);", "print-reverse", "end"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "reads", "assignments"],
  inputHint: "chaîne et caractère",
  };

/* ------------------------------------------------------------------ */
/* 46. Concaténer deux chaînes                                         */
/* ------------------------------------------------------------------ */

interface ConcatInput {
  chaine1: string;
  chaine2: string;
}

/** Chaîne littérale échappée pour les langages et le pseudocode. */
const q = (s: string): string =>
  `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

export const concatenerDeuxChaines: Scenario<ConcatInput> = {
  id: "concatener-deux-chaines",
  lesson: 46,
  title: "Concaténer deux chaînes",
  category: "chaines",
  objective:
    "La concaténation réunit deux chaînes pour en former une nouvelle : on recopie les caractères de la première chaîne, puis on ajoute un à un ceux de la seconde. La longueur du résultat est la somme des deux longueurs.",
  fields: [
    {
      key: "chaine1",
      label: "Première chaîne",
      kind: "text",
      placeholder: "algo",
      help: "1 à 12 caractères.",
    },
    {
      key: "chaine2",
      label: "Deuxième chaîne",
      kind: "text",
      placeholder: "lab",
      help: "1 à 12 caractères.",
    },
  ],
  defaults: { chaine1: "algo", chaine2: "lab" },
  validate(raw) {
    const c1 = parseText(raw.chaine1 ?? "", {
      label: "la première chaîne",
      min: 1,
      max: 12,
    });
    if (!c1.ok) return c1;
    const c2 = parseText(raw.chaine2 ?? "", {
      label: "la deuxième chaîne",
      min: 1,
      max: 12,
    });
    if (!c2.ok) return c2;
    return { ok: true, value: { chaine1: c1.value, chaine2: c2.value } };
  },
  generate(input) {
    const r = recorder<StringFrame>("string");
    const { chaine1, chaine2 } = input;
    const chars1 = Array.from(chaine1);
    const chars2 = Array.from(chaine2);
    const n1 = chars1.length;
    const n2 = chars2.length;
    const resultat = chaine1 + chaine2;
    const charsR = Array.from(resultat);
    const n = charsR.length;

    const base = (
      chars: string[],
      index: number | null,
      visited: number[],
      aux: { name: string; value: string | null }[],
      results: { label: string; value: string }[] = [],
      status: "run" | "done" = "run",
    ): FrameContent<StringFrame> => ({
      chars,
      index,
      visited,
      aux,
      results,
      status,
    });

    /** indices déjà écrits dans le résultat (0 .. écrits-1) */
    const written = (count: number): number[] =>
      Array.from({ length: count }, (_, k) => k);

    const ctx = [
      { name: "chaine1", value: `« ${chaine1} »` },
      { name: "chaine2", value: `« ${chaine2} »` },
    ];
    const done: { label: string; value: string }[] = [
      { label: "resultat", value: resultat },
    ];

    r.bump("assignments");
    r.push(
      "assign1",
      `chaine1 ← ${q(chaine1)} : première chaîne de ${n1} caractère(s).`,
      base(chars1, null, [], [{ name: "chaine1", value: `« ${chaine1} »` }]),
    );

    r.bump("assignments");
    r.push(
      "assign2",
      `chaine2 ← ${q(chaine2)} : deuxième chaîne de ${n2} caractère(s).`,
      base(chars1, null, [], ctx),
    );

    r.bump("assignments");
    r.push(
      "init",
      `resultat ← chaine1 : les ${n1} premiers caractères sont déjà en place. Le résultat final fera ${n1} + ${n2} = ${n} caractères.`,
      base(chars1, null, written(n1), [
        ...ctx,
        { name: "longueur1", value: String(n1) },
        { name: "longueur2", value: String(n2) },
      ]),
    );

    r.push(
      "loop",
      `Début de la boucle : on ajoute les ${n2} caractères de chaine2, un par un (i ← 0).`,
      base(chars1, null, written(n1), [...ctx, { name: "i", value: "0" }]),
    );

    for (let i = 0; i < n2; i++) {
      const built = [...chars1, ...chars2.slice(0, i + 1)];
      r.bump("iterations");
      r.bump("assignments");
      r.bump("reads");
      r.push(
        "copy",
        `resultat[${n1 + i}] ← chaine2[${i}] : on ajoute « ${chars2[i]} » → « ${built.join("")} ».`,
        base(
          built,
          n1 + i,
          written(n1 + i),
          [
            ...ctx,
            { name: "i", value: String(i) },
            { name: "caractere", value: chars2[i] },
          ],
        ),
      );
    }

    r.push(
      "loop-end",
      `i (${n2}) atteint la longueur de chaine2 : les ${n2} caractères ont été recopiés.`,
      base(charsR, null, written(n), ctx),
    );

    r.bump("assignments");
    r.push(
      "length",
      `longueur ← longueurDe(resultat) : ${n1} + ${n2} = ${n}.`,
      base(
        charsR,
        null,
        written(n),
        [
          { name: "longueur1", value: String(n1) },
          { name: "longueur2", value: String(n2) },
          { name: "longueur", value: String(n) },
        ],
        done,
      ),
    );

    r.bump("reads");
    r.print(`resultat = ${resultat}`);
    r.push(
      "print",
      `On affiche le résultat : « ${resultat} ».`,
      base(charsR, null, written(n), [{ name: "longueur", value: String(n) }], done),
    );

    r.push(
      "end",
      `Fin : « ${chaine1} » + « ${chaine2} » = « ${resultat} » (${n} caractères).`,
      base(
        charsR,
        null,
        written(n),
        [{ name: "longueur", value: String(n) }],
        done,
        "done",
      ),
    );

    return r.frames;
  },
  code(input) {
    const { chaine1, chaine2 } = input;
    const n1 = Array.from(chaine1).length;
    const n2 = Array.from(chaine2).length;
    const n = n1 + n2;
    const note = `${n1} + ${n2} = ${n}`;
    const copy = "copie un caractère";

    return {
      Pseudocode: [
        L("Début", "start"),
        L(`chaine1 ← ${q(chaine1)}`, "assign1"),
        L(`chaine2 ← ${q(chaine2)}`, "assign2"),
        L("resultat ← chaine1", "init"),
        L("pour i de 0 à longueurDe(chaine2)-1 faire", "loop"),
        L(`  resultat ← resultat + chaine2[i]   # ${copy}`, "copy"),
        L("fin pour", "loop-end"),
        L(`longueur ← longueurDe(resultat)   # ${note}`, "length"),
        L("ecrire(resultat)", "print", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#include <string.h>"),
        L(""),
        L("int main(void) {"),
        L(`    char chaine1[] = ${q(chaine1)};`, "assign1"),
        L(`    char chaine2[] = ${q(chaine2)};`, "assign2"),
        L("    char resultat[40];"),
        L("    strcpy(resultat, chaine1);", "init"),
        L("    int n = (int) strlen(chaine1);"),
        L("    for (int i = 0; i < (int) strlen(chaine2); i++) {", "loop"),
        L(`        resultat[n + i] = chaine2[i];   // ${copy}`, "copy"),
        L("    }", "loop-end"),
        L("    resultat[n + (int) strlen(chaine2)] = '\\0';"),
        L(`    int longueur = (int) strlen(resultat);   // ${note}`, "length"),
        L('    printf("%s\\n", resultat);', "print"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`chaine1 = ${q(chaine1)}`, "assign1"),
        L(`chaine2 = ${q(chaine2)}`, "assign2"),
        L("resultat = chaine1", "init"),
        L("for i in range(len(chaine2)):      # parcours de la deuxième chaîne", "loop"),
        L(`    resultat = resultat + chaine2[i]   # ${copy}`, "copy"),
        L(`longueur = len(resultat)            # ${note}`, "length"),
        L("print(resultat)", "print", "end"),
      ],
      Java: javaMain([
        L(`String chaine1 = ${q(chaine1)};`, "assign1"),
        L(`String chaine2 = ${q(chaine2)};`, "assign2"),
        L("String resultat = chaine1;", "init"),
        L("for (int i = 0; i < chaine2.length(); i++) {", "loop"),
        L(`    resultat = resultat + chaine2.charAt(i);   // ${copy}`, "copy"),
        L("}", "loop-end"),
        L(`int longueur = resultat.length();   // ${note}`, "length"),
        L("System.out.println(resultat);", "print", "end"),
      ]),
      TypeScript: [
        L(`const chaine1: string = ${q(chaine1)};`, "assign1"),
        L(`const chaine2: string = ${q(chaine2)};`, "assign2"),
        L("let resultat: string = chaine1;", "init"),
        L("for (let i: number = 0; i < chaine2.length; i++) {", "loop"),
        L(`  resultat = resultat + chaine2[i];   // ${copy}`, "copy"),
        L("}", "loop-end"),
        L(`const longueur: number = resultat.length;   // ${note}`, "length"),
        L("console.log(resultat);", "print", "end"),
      ],
      JavaScript: [
        L(`const chaine1 = ${q(chaine1)};`, "assign1"),
        L(`const chaine2 = ${q(chaine2)};`, "assign2"),
        L("let resultat = chaine1;", "init"),
        L("for (let i = 0; i < chaine2.length; i++) {", "loop"),
        L(`  resultat = resultat + chaine2[i];   // ${copy}`, "copy"),
        L("}", "loop-end"),
        L(`const longueur = resultat.length;   // ${note}`, "length"),
        L("console.log(resultat);", "print", "end"),
      ],
    };
  },
  counters: ["iterations", "assignments", "reads"],
  inputHint: "deux chaînes",
};
