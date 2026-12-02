import { parseNumber } from "@/lib/simulation/inputs";
import { recorder } from "@/lib/simulation/record";
import type {
  ExprToken,
  VarCard,
  VariablesFrame,
} from "@/lib/simulation/types";
import { L, type Scenario } from "./types";

const fmt = (n: number): string => String(n);

const card = (name: string, value: number | null): VarCard => ({
  name,
  type: "entier",
  value,
  initialized: value !== null,
});

const opTok = (text: string): ExprToken => ({ text, role: "operator" });

const val = (text: string, value: number, state?: ExprToken["state"]): ExprToken => ({
  text,
  role: "operand",
  value: fmt(value),
  state,
});

/** jeton symbolique (nom, signature…) sans valeur numérique */
const sym = (text: string, state?: ExprToken["state"]): ExprToken => ({
  text,
  role: "operand",
  state,
});

const parseN = (
  raw: Record<string, string>,
  opts: { min: number; max: number; label: string },
) => {
  const n = parseNumber(raw.n ?? "", {
    label: opts.label,
    integers: true,
    min: opts.min,
    max: opts.max,
  });
  if (!n.ok) return n;
  return { ok: true as const, value: { n: n.value } };
};

const fieldN = (label: string, placeholder: string, help: string) => ({
  key: "n",
  label,
  kind: "text" as const,
  placeholder,
  help,
});

/* ------------------------------------------------------------------ */
/* 14. Définir une fonction                                            */
/* ------------------------------------------------------------------ */

interface DefinitionFoncInput {
  n: number;
}

export const definitionFonction: Scenario<DefinitionFoncInput> = {
  id: "definition-fonction",
  lesson: 14,
  title: "Définir une fonction",
  category: "fonctions",
  objective:
    "Une fonction est un bloc nommé qui calcule et renvoie une valeur : sa déclaration précise le type de retour, et l'instruction retourner transmet le résultat à l'appelant.",
  fields: [
    fieldN("Entier à élever au carré (n)", "5", "carre(n) renvoie n × n."),
  ],
  defaults: { n: "5" },
  validate(raw) {
    return parseN(raw, { min: -99, max: 99, label: "la valeur de n" });
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { n } = input;
    const carre = n * n;

    r.push(
      "start",
      `Objectif : définir la fonction carre(n) qui renvoie n × n, puis récupérer sa valeur pour n = ${n}.`,
      { vars: [card("n", null), card("resultat", null)], change: null, expr: null },
    );

    r.push(
      "declare",
      "Déclaration : fonction carre(n) : entier — le type après le double-point est la valeur renvoyée.",
      {
        vars: [card("n", null), card("resultat", null)],
        change: null,
        expr: {
          tokens: [
            sym("carre"),
            opTok("("),
            sym("n"),
            opTok(")"),
            opTok(":"),
            sym("entier"),
          ],
          sub: "fonction carre(n) : entier",
          note: "Signature avec type de retour.",
        },
      },
    );

    r.push(
      "param",
      "Paramètre : n reçoit la valeur à traiter, fournie par l'appel.",
      {
        vars: [card("n", null), card("resultat", null)],
        change: null,
        expr: {
          tokens: [sym("n")],
          sub: "paramètre : n",
          note: "Valeur fournie par l'appel.",
        },
      },
    );

    r.push(
      "body",
      "Corps : la fonction calcule n × n avant de renvoyer le résultat.",
      {
        vars: [card("n", null), card("resultat", null)],
        change: null,
        expr: {
          tokens: [sym("n"), opTok("×"), sym("n")],
          sub: "n × n",
          note: "Calcul réalisé dans le corps.",
        },
      },
    );

    r.push(
      "return",
      "Retour : retourner n × n arrête la fonction et transmet la valeur à l'appelant.",
      {
        vars: [card("n", null), card("resultat", null)],
        change: null,
        expr: {
          tokens: [sym("retourner"), opTok(":"), sym("n × n")],
          sub: "retourner n × n",
          note: "Une fonction renvoie toujours une valeur.",
        },
      },
    );

    r.push(
      "call",
      `Appel : resultat ← carre(n) avec n ← ${n}. On entre dans la fonction.`,
      {
        vars: [card("n", n), card("resultat", null)],
        change: { name: "n", from: "∅", to: fmt(n) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "exec",
      `Calcul et retour : ${n} × ${n} = ${carre}, la valeur est renvoyée puis stockée dans resultat.`,
      {
        vars: [card("n", n), card("resultat", carre)],
        change: { name: "resultat", from: "∅", to: fmt(carre) },
        expr: {
          tokens: [val("n", n, "done"), opTok("×"), val("n", n, "done")],
          sub: `${n} × ${n} = ${carre}`,
          note: "Valeur retournée à l'appelant.",
        },
      },
    );
    r.bump("assignments");
    r.bump("reads");

    r.push(
      "end",
      `Fin : la variable resultat contient ${carre} et peut être réutilisée dans la suite du programme.`,
      { vars: [card("n", n), card("resultat", carre)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { n } = input;
    const carre = n * n;
    return {
      Pseudocode: [
        L("Début", "start"),
        L("fonction carre(n) : entier      # déclaration", "declare", "param"),
        L("  retourner n × n                # corps + retour", "body", "return"),
        L("fin fonction", "return"),
        L(`résultat ← carre(${n})           # appel → ${carre}`, "call", "exec"),
        L(`ecrire(résultat)               # = ${carre}`, "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int carre(int n) {               // déclaration", "declare", "param"),
        L("    return n * n;                 // corps + retour", "body", "return"),
        L("}"),
        L("int main(void) {"),
        L(`    int n = ${n};`, "call"),
        L(`    int resultat = carre(n);      // appel → ${carre}`, "call", "exec"),
        L(`    printf("%d\\n", resultat);     // = ${carre}`, "end"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L("def carre(n):                   # déclaration", "declare", "param"),
        L("    return n * n                 # corps + retour", "body", "return"),
        L(`n = ${n}`, "call"),
        L(`resultat = carre(n)              # appel → ${carre}`, "call", "exec"),
        L(`print(resultat)                  # = ${carre}`, "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static int carre(int n) {               // déclaration", "declare", "param"),
        L("        return n * n;                        // corps + retour", "body", "return"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        int n = ${n};`, "call"),
        L(`        int resultat = carre(n);              // appel → ${carre}`, "call", "exec"),
        L(`        System.out.println(resultat);         // = ${carre}`, "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("function carre(n: number): number {          // déclaration", "declare", "param"),
        L("  return n * n;                              // corps + retour", "body", "return"),
        L("}"),
        L(`const n: number = ${n};`, "call"),
        L(`const resultat: number = carre(n);           // appel → ${carre}`, "call", "exec"),
        L(`console.log(resultat);                       // = ${carre}`, "end"),
      ],
      JavaScript: [
        L("function carre(n) {                          // déclaration", "declare", "param"),
        L("  return n * n;                              // corps + retour", "body", "return"),
        L("}"),
        L(`const n = ${n};`, "call"),
        L(`const resultat = carre(n);                   // appel → ${carre}`, "call", "exec"),
        L(`console.log(resultat);                       // = ${carre}`, "end"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "la valeur de n",
};

/* ------------------------------------------------------------------ */
/* 15. Appeler une fonction et utiliser son résultat                   */
/* ------------------------------------------------------------------ */

interface AppelFoncInput {
  n: number;
}

export const appelFonction: Scenario<AppelFoncInput> = {
  id: "appel-fonction",
  lesson: 15,
  title: "Appeler une fonction et utiliser son résultat",
  category: "fonctions",
  objective:
    "À l'appel, la fonction s'exécute puis renvoie sa valeur : on la stocke dans une variable et on peut l'afficher ou la réutiliser dans la suite du programme.",
  fields: [
    fieldN("Entier à élever au carré (n)", "5", "Le résultat sera stocké puis affiché."),
  ],
  defaults: { n: "5" },
  validate(raw) {
    return parseN(raw, { min: -99, max: 99, label: "la valeur de n" });
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { n } = input;
    const carre = n * n;

    r.push(
      "start",
      `Objectif : récupérer le carré de n (n = ${n}) dans la variable resultat, puis afficher ce résultat.`,
      { vars: [card("n", null), card("resultat", null)], change: null, expr: null },
    );

    r.push(
      "declare",
      "Rappel de la définition : fonction carre(n) : entier — elle renvoie n × n.",
      {
        vars: [card("n", null), card("resultat", null)],
        change: null,
        expr: {
          tokens: [sym("carre"), opTok("("), sym("n"), opTok(")")],
          sub: "fonction carre(n) : entier",
          note: "Définie une fois, appelée ici.",
        },
      },
    );

    r.push(
      "init-n",
      `Initialisation : n ← ${n}.`,
      {
        vars: [card("n", n), card("resultat", null)],
        change: { name: "n", from: "∅", to: fmt(n) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "call",
      `Appel : resultat ← carre(${n}). On entre dans la fonction avec n = ${n}.`,
      {
        vars: [card("n", n), card("resultat", null)],
        change: null,
        expr: {
          tokens: [sym("carre"), opTok("("), val("n", n, "active"), opTok(")")],
          sub: `carre(${n})`,
          note: "La fonction va calculer et renvoyer.",
        },
      },
    );

    r.push(
      "exec",
      `Retour : ${n} × ${n} = ${carre} → la valeur est stockée dans resultat.`,
      {
        vars: [card("n", n), card("resultat", carre)],
        change: { name: "resultat", from: "∅", to: fmt(carre) },
        expr: {
          tokens: [val("n", n, "done"), opTok("×"), val("n", n, "done")],
          sub: `${n} × ${n} = ${carre}`,
          note: "Valeur retournée et stockée.",
        },
      },
    );
    r.bump("assignments");
    r.bump("reads");

    r.push(
      "use",
      `Utilisation : ecrire(resultat) → ${carre}. La valeur retournée est réutilisable.`,
      {
        vars: [card("n", n), card("resultat", carre)],
        change: null,
        expr: {
          tokens: [sym("resultat"), opTok("="), val("résultat", carre, "done")],
          sub: `resultat = ${carre}`,
          note: "Disponible pour la suite du programme.",
        },
      },
    );
    r.print(String(carre));
    r.bump("reads");

    r.push(
      "end",
      `Fin : le programme principal continue avec resultat = ${carre}, contrairement à une procédure qui n'aurait rien renvoyé.`,
      { vars: [card("n", n), card("resultat", carre)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { n } = input;
    const carre = n * n;
    return {
      Pseudocode: [
        L("Début", "start"),
        L("fonction carre(n) : entier      # déclaration", "declare"),
        L("  retourner n × n", "declare"),
        L("fin fonction", "declare"),
        L(`n ← ${n}`, "init-n"),
        L(`résultat ← carre(n)             # appel → ${carre}`, "call", "exec"),
        L(`ecrire(résultat)              # utilise la valeur → ${carre}`, "use"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int carre(int n) {               // déclaration", "declare"),
        L("    return n * n;", "declare"),
        L("}"),
        L("int main(void) {"),
        L(`    int n = ${n};`, "init-n"),
        L(`    int resultat = carre(n);      // appel → ${carre}`, "call", "exec"),
        L(`    printf("%d\\n", resultat);     // utilise la valeur → ${carre}`, "use"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("def carre(n):                   # déclaration", "declare"),
        L("    return n * n", "declare"),
        L(`n = ${n}`, "init-n"),
        L(`resultat = carre(n)              # appel → ${carre}`, "call", "exec"),
        L(`print(resultat)                  # utilise la valeur → ${carre}`, "use"),
      ],
      Java: [
        L("public class Main {"),
        L("    static int carre(int n) {               // déclaration", "declare"),
        L("        return n * n;", "declare"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        int n = ${n};`, "init-n"),
        L(`        int resultat = carre(n);              // appel → ${carre}`, "call", "exec"),
        L(`        System.out.println(resultat);         // utilise la valeur → ${carre}`, "use"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("function carre(n: number): number {          // déclaration", "declare"),
        L("  return n * n;", "declare"),
        L("}"),
        L(`const n: number = ${n};`, "init-n"),
        L(`const resultat: number = carre(n);           // appel → ${carre}`, "call", "exec"),
        L(`console.log(resultat);                       // utilise la valeur → ${carre}`, "use"),
      ],
      JavaScript: [
        L("function carre(n) {                          // déclaration", "declare"),
        L("  return n * n;", "declare"),
        L("}"),
        L(`const n = ${n};`, "init-n"),
        L(`const resultat = carre(n);                   // appel → ${carre}`, "call", "exec"),
        L(`console.log(resultat);                       // utilise la valeur → ${carre}`, "use"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "la valeur de n",
};

/* ------------------------------------------------------------------ */
/* 16. Différencier procédure et fonction                              */
/* ------------------------------------------------------------------ */

interface ComparaisonInput {
  n: number;
}

export const procedureVsFonction: Scenario<ComparaisonInput> = {
  id: "procedure-vs-fonction",
  lesson: 16,
  title: "Différencier procédure et fonction",
  category: "fonctions",
  objective:
    "Même calcul, deux rôles : la procédure afficherDouble(n) produit un affichage sans rien renvoyer, tandis que carre(n) renvoie une valeur stockée dans resultat. On exécute les deux pour comparer.",
  fields: [
    fieldN("Entier de test (n)", "5", "La procédure affiche 2 × n, la fonction renvoie n × n."),
  ],
  defaults: { n: "5" },
  validate(raw) {
    return parseN(raw, { min: 1, max: 99, label: "la valeur de n" });
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { n } = input;
    const double = 2 * n;
    const carre = n * n;

    r.push(
      "start",
      `Objectif : exécuter une procédure puis une fonction avec n = ${n} pour comparer leurs effets.`,
      { vars: [card("n", null), card("resultat", null)], change: null, expr: null },
    );

    r.push(
      "proc-declare",
      "Côté procédure : procedure afficherDouble(n) — un bloc d'action qui n'a rien à renvoyer.",
      {
        vars: [card("n", null), card("resultat", null)],
        change: null,
        expr: {
          tokens: [sym("procedure"), opTok(":"), sym("afficherDouble(n)")],
          sub: "procedure afficherDouble(n)",
          note: "Effet de bord uniquement.",
        },
      },
    );

    r.push(
      "proc-call",
      `Appel procédure : afficherDouble(${n}) → n ← ${n}.`,
      {
        vars: [card("n", n), card("resultat", null)],
        change: { name: "n", from: "∅", to: fmt(n) },
        expr: null,
      },
    );
    r.bump("assignments");

    r.push(
      "proc-exec",
      `Corps exécuté : la procédure affiche ${double}. L'appelant, lui, ne reçoit aucune valeur.`,
      {
        vars: [card("n", n), card("resultat", null)],
        change: null,
        expr: {
          tokens: [val("2", 2, "done"), opTok("×"), val("n", n, "done")],
          sub: `affiche ${double}`,
          note: "Effet de bord : sortie seulement.",
        },
      },
    );
    r.print(String(double));
    r.bump("reads");

    r.push(
      "fn-declare",
      "Côté fonction : fonction carre(n) : entier — un bloc calcul qui promet une valeur de retour.",
      {
        vars: [card("n", n), card("resultat", null)],
        change: null,
        expr: {
          tokens: [sym("fonction"), opTok(":"), sym("carre(n) : entier")],
          sub: "fonction carre(n) : entier",
          note: "Valeur de retour obligatoire.",
        },
      },
    );

    r.push(
      "fn-call",
      `Appel fonction : resultat ← carre(${n}).`,
      {
        vars: [card("n", n), card("resultat", null)],
        change: null,
        expr: {
          tokens: [sym("resultat"), opTok("←"), sym("carre"), opTok("("), val("n", n, "active"), opTok(")")],
          sub: `carre(${n})`,
          note: "La fonction va renvoyer une valeur.",
        },
      },
    );

    r.push(
      "fn-exec",
      `Retour : ${n} × ${n} = ${carre} → la valeur est stockée dans resultat.`,
      {
        vars: [card("n", n), card("resultat", carre)],
        change: { name: "resultat", from: "∅", to: fmt(carre) },
        expr: {
          tokens: [val("n", n, "done"), opTok("×"), val("n", n, "done")],
          sub: `${n} × ${n} = ${carre}`,
          note: "Valeur retournée et stockée.",
        },
      },
    );
    r.bump("assignments");
    r.bump("reads");

    r.push(
      "compare",
      `Comparaison : procédure → ${double} affiché (aucune valeur récupérable) · fonction → ${carre} stocké dans resultat (réutilisable).`,
      {
        vars: [card("n", n), card("resultat", carre)],
        change: null,
        expr: {
          tokens: [val("procédure", double), opTok("vs"), val("fonction", carre)],
          sub: `affiche ${double} · stocke ${carre}`,
          note: "Effet de bord contre valeur de retour.",
        },
      },
    );

    r.push(
      "end",
      `Fin : on retient — une procédure FAIT quelque chose (affichage ${double}), une fonction RENVOIE quelque chose (valeur ${carre}).`,
      { vars: [card("n", n), card("resultat", carre)], change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { n } = input;
    const double = 2 * n;
    const carre = n * n;
    return {
      Pseudocode: [
        L("Début", "start"),
        L("procédure afficherDouble(n)      # effet de bord", "proc-declare"),
        L("  ecrire(2 × n)                # → affiche", "proc-exec"),
        L("fin procédure", "proc-declare"),
        L("fonction carre(n) : entier       # valeur de retour", "fn-declare"),
        L("  retourner n × n                # → renvoie", "fn-exec"),
        L("fin fonction", "fn-declare"),
        L(`afficherDouble(${n})             # appel procédure → ${double}`, "proc-call", "proc-exec"),
        L(`résultat ← carre(${n})           # appel fonction → ${carre}`, "fn-call", "fn-exec"),
        L(`ecrire(résultat)               # ${carre} stocké`, "compare"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("void afficherDouble(int n) {     // procédure : effet de bord", "proc-declare"),
        L(`    printf("%d\\n", 2 * n);        // → affiche ${double}`, "proc-exec"),
        L("}"),
        L("int carre(int n) {               // fonction : valeur de retour", "fn-declare"),
        L("    return n * n;                 // → renvoie", "fn-exec"),
        L("}"),
        L("int main(void) {"),
        L(`    afficherDouble(${n});         // appel procédure`, "proc-call", "proc-exec"),
        L(`    int resultat = carre(${n});    // appel fonction → ${carre}`, "fn-call", "fn-exec"),
        L(`    printf("%d\\n", resultat);     // ${carre} stocké`, "compare"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("def afficherDouble(n):           # procédure : effet de bord", "proc-declare"),
        L(`    print(2 * n)                 # → affiche ${double}`, "proc-exec"),
        L("def carre(n):                    # fonction : valeur de retour", "fn-declare"),
        L("    return n * n                 # → renvoie", "fn-exec"),
        L(`afficherDouble(${n})             # appel procédure`, "proc-call", "proc-exec"),
        L(`resultat = carre(${n})           # appel fonction → ${carre}`, "fn-call", "fn-exec"),
        L(`print(resultat)                  # ${carre} stocké`, "compare"),
      ],
      Java: [
        L("public class Main {"),
        L("    static void afficherDouble(int n) {   // procédure : effet de bord", "proc-declare"),
        L(`        System.out.println(2 * n);        // → affiche ${double}`, "proc-exec"),
        L("    }"),
        L("    static int carre(int n) {            // fonction : valeur de retour", "fn-declare"),
        L("        return n * n;                     // → renvoie", "fn-exec"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        afficherDouble(${n});             // appel procédure`, "proc-call", "proc-exec"),
        L(`        int resultat = carre(${n});        // appel fonction → ${carre}`, "fn-call", "fn-exec"),
        L(`        System.out.println(resultat);     // ${carre} stocké`, "compare"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("function afficherDouble(n: number): void {   // procédure : effet de bord", "proc-declare"),
        L(`  console.log(2 * n);                       // → affiche ${double}`, "proc-exec"),
        L("}"),
        L("function carre(n: number): number {         // fonction : valeur de retour", "fn-declare"),
        L("  return n * n;                             // → renvoie", "fn-exec"),
        L("}"),
        L(`afficherDouble(${n});                       // appel procédure`, "proc-call", "proc-exec"),
        L(`const resultat: number = carre(${n});        // appel fonction → ${carre}`, "fn-call", "fn-exec"),
        L(`console.log(resultat);                      // ${carre} stocké`, "compare"),
      ],
      JavaScript: [
        L("function afficherDouble(n) {               // procédure : effet de bord", "proc-declare"),
        L(`  console.log(2 * n);                       // → affiche ${double}`, "proc-exec"),
        L("}"),
        L("function carre(n) {                        // fonction : valeur de retour", "fn-declare"),
        L("  return n * n;                             // → renvoie", "fn-exec"),
        L("}"),
        L(`afficherDouble(${n});                       // appel procédure`, "proc-call", "proc-exec"),
        L(`const resultat = carre(${n});                // appel fonction → ${carre}`, "fn-call", "fn-exec"),
        L(`console.log(resultat);                      // ${carre} stocké`, "compare"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "la valeur de n",
};
