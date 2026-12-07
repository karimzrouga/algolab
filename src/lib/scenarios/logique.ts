import { recorder } from "@/lib/simulation/record";
import type {
  ExprToken,
  VarCard,
  VariablesFrame,
} from "@/lib/simulation/types";
import { javaMain } from "./codegen";
import { L, type FieldDef, type Scenario } from "./types";

/** Valeur booléenne en toutes lettres (images de simulation, explications). */
const boolFr = (b: boolean): string => (b ? "VRAI" : "FAUX");
/** littéral du pseudocode et des explications */
const fr = (b: boolean): string => (b ? "vrai" : "faux");
/** littéraux des langages */
const py = (b: boolean): string => (b ? "True" : "False");
const cInt = (b: boolean): string => (b ? "1" : "0");
const js = (b: boolean): string => (b ? "true" : "false");

const card = (name: string, value: boolean | null): VarCard => ({
  name,
  type: "booléen",
  value,
  initialized: value !== null,
});

const opTok = (text: string): ExprToken => ({ text, role: "operator" });

const valTok = (
  text: string,
  value: boolean | null,
  state?: ExprToken["state"],
): ExprToken => ({
  text,
  role: "operand",
  value: value === null ? undefined : boolFr(value),
  state,
});

const parseBool = (raw: string | undefined, fallback: boolean): boolean => {
  const v = (raw ?? "").trim().toLowerCase();
  if (v === "vrai" || v === "true") return true;
  if (v === "faux" || v === "false") return false;
  return fallback;
};

const boolField = (key: string, label: string) => ({
  key,
  label,
  kind: "select" as const,
  options: [
    { value: "vrai", label: "VRAI (true)" },
    { value: "faux", label: "FAUX (false)" },
  ],
});

/* ------------------------------------------------------------------ */
/* 10. Combiner avec l'opérateur ET                                    */
/* ------------------------------------------------------------------ */

interface BinInput {
  a: boolean;
  b: boolean;
  c: boolean;
}

interface BinCfg {
  id: string;
  lesson: number;
  title: string;
  category: "logique";
  objective: string;
  /** symbole affiché dans l'image de simulation (∧ ou ∨) */
  symbol: string;
  /** mot clé français (ET ou OU) */
  keyword: string;
  /** opérateur des langages impératifs (&& ou ||) */
  codeOp: string;
  /** opérateur de Python (and ou or) */
  pyOp: string;
  /** valeur de départ de l'accumulateur : l'expression décide dès qu'elle change */
  identity: boolean;
  combine: (x: boolean, y: boolean) => boolean;
  defaults: Record<string, string>;
}

/**
 * Évalue les opérandes de gauche à droite en s'arrêtant dès que la valeur
 * de l'accumulateur diffère de la valeur neutre : c'est le court-circuit.
 * `stop` est l'indice de l'opérande qui a fixé le résultat.
 */
const evaluate = (cfg: BinCfg, values: boolean[]) => {
  let acc = cfg.identity;
  const partials: boolean[] = [];
  let stop = values.length - 1;
  for (let i = 0; i < values.length; i++) {
    acc = cfg.combine(acc, values[i]);
    partials.push(acc);
    if (acc !== cfg.identity) {
      stop = i;
      break;
    }
  }
  return { res: acc, partials, stop };
};

const makeBinary = (cfg: BinCfg): Scenario<BinInput> => ({
  id: cfg.id,
  lesson: cfg.lesson,
  title: cfg.title,
  category: cfg.category,
  objective: cfg.objective,
  fields: [
    boolField("a", "Valeur de a"),
    boolField("b", "Valeur de b"),
    boolField("c", "Valeur de c"),
  ],
  defaults: cfg.defaults,
  validate(raw) {
    return {
      ok: true,
      value: {
        a: parseBool(raw.a, true),
        b: parseBool(raw.b, false),
        c: parseBool(raw.c, true),
      },
    };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { a, b, c } = input;
    const values = [a, b, c];
    const names = ["a", "b", "c"];
    const { res, partials, stop } = evaluate(cfg, values);
    const read = [true, stop >= 1, stop >= 2];

    const exprAt = (states: (ExprToken["state"] | undefined)[]): ExprToken[] => [
      valTok("a", a, states[0]),
      opTok(cfg.symbol),
      valTok("b", b, states[1]),
      opTok(cfg.symbol),
      valTok("c", c, states[2]),
    ];
    const exprDone = exprAt(
      read.map((ok) => (ok ? "done" : undefined)),
    );

    const initCards = (
      av: boolean | null,
      bv: boolean | null,
      cv: boolean | null,
    ): VarCard[] => [card("a", av), card("b", bv), card("c", cv)];
    const doneCards = (rv: boolean | null): VarCard[] => [
      card("a", a),
      card("b", b),
      card("c", c),
      card("res", rv),
    ];

    const fullSub = `${boolFr(a)} ${cfg.symbol} ${boolFr(b)} ${cfg.symbol} ${boolFr(c)}`;
    const canDecide = (v: boolean) => (cfg.identity ? !v : v);

    r.push(
      "start",
      `Objectif : évaluer « a ${cfg.keyword} b ${cfg.keyword} c ». L'opérateur ${cfg.keyword} lit les opérandes de gauche à droite et s'arrête dès qu'il peut décider : c'est le court-circuit.`,
      { vars: initCards(null, null, null), change: null, expr: null },
    );

    r.push("init-a", `Initialisation : a ← ${fr(a)}.`, {
      vars: initCards(a, null, null),
      change: { name: "a", from: "∅", to: boolFr(a) },
      expr: null,
    });
    r.bump("assignments");

    r.push("init-b", `Initialisation : b ← ${fr(b)}.`, {
      vars: initCards(a, b, null),
      change: { name: "b", from: "∅", to: boolFr(b) },
      expr: null,
    });
    r.bump("assignments");

    r.push("init-c", `Initialisation : c ← ${fr(c)}. Les trois opérandes sont prêts.`, {
      vars: initCards(a, b, c),
      change: { name: "c", from: "∅", to: boolFr(c) },
      expr: null,
    });
    r.bump("assignments");

    for (let i = 0; i < 3 && read[i]; i++) {
      const n = names[i];
      const v = values[i];
      const states = [0, 1, 2].map((j) =>
        j < i ? "done" : j === i ? "active" : undefined,
      );
      const sub =
        i === 0
          ? `a = ${boolFr(partials[0])}`
          : `${names.slice(0, i + 1).join(` ${cfg.symbol} `)} = ${boolFr(partials[i])}`;

      let explain: string;
      if (i === 2) {
        explain = `Lecture de c : c = ${boolFr(v)} → les trois opérandes ont été lus et la valeur est fixée : ${boolFr(partials[2])}.`;
      } else if (canDecide(v)) {
        explain = `Lecture de ${n} : ${n} = ${boolFr(v)} → l'expression ${cfg.keyword} est déjà ${boolFr(partials[i])} : court-circuit, les opérandes suivants ne seront pas lus.`;
      } else {
        explain = `Lecture de ${n} : ${n} = ${boolFr(v)} → l'expression peut encore changer de valeur, on continue.`;
      }

      r.push(`read-${n}`, explain, {
        vars: initCards(a, b, c),
        change: null,
        expr: { tokens: exprAt(states), sub, note: null },
      });
      r.bump("reads");
    }

    if (stop < 2) {
      const skipped = names.slice(stop + 1);
      r.push(
        "skip",
        `Court-circuit : ${skipped.join(" et ")} ${
          skipped.length > 1 ? "ne sont pas évalués" : "n'est pas évalué"
        } — le résultat est déjà connu (${boolFr(res)}).`,
        {
          vars: initCards(a, b, c),
          change: null,
          expr: {
            tokens: exprDone,
            sub: fullSub,
            note: "Opérandes ignorés par le court-circuit.",
          },
        },
      );
    }

    r.push(
      "apply",
      `Résultat : a ${cfg.keyword} b ${cfg.keyword} c = ${boolFr(res)}. On affecte cette valeur à res.`,
      {
        vars: doneCards(res),
        change: { name: "res", from: "∅", to: boolFr(res) },
        expr: { tokens: exprDone, sub: `res = ${boolFr(res)}`, note: null },
      },
    );
    r.bump("assignments");

    r.print(`res = ${boolFr(res)}`);
    r.push("read", `Affichage : res = ${boolFr(res)}.`, {
      vars: doneCards(res),
      change: null,
      expr: { tokens: exprDone, sub: `res = ${boolFr(res)}`, note: null },
    });
    r.bump("reads");

    r.push(
      "end",
      `Fin : a = ${boolFr(a)}, b = ${boolFr(b)}, c = ${boolFr(c)} → l'expression ${
        cfg.keyword
      } vaut ${boolFr(res)}${
        stop < 2
          ? ` (court-circuit après ${names[stop]})`
          : " (les trois opérandes ont été lus)"
      }.`,
      { vars: doneCards(res), change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { a, b, c } = input;
    const comment = "court-circuit, de gauche à droite";
    const evalKeys = ["read-a", "read-b", "read-c", "skip", "apply"];

    return {
      Pseudocode: [
        L("Début", "start"),
        L(`a ← ${fr(a)}`, "init-a"),
        L(`b ← ${fr(b)}`, "init-b"),
        L(`c ← ${fr(c)}`, "init-c"),
        L(
          `res ← a ${cfg.keyword} b ${cfg.keyword} c   # ${comment}`,
          ...evalKeys,
        ),
        L("ecrire(res)", "read"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int a = ${cInt(a)};   // ${fr(a)}`, "init-a"),
        L(`    int b = ${cInt(b)};   // ${fr(b)}`, "init-b"),
        L(`    int c = ${cInt(c)};   // ${fr(c)}`, "init-c"),
        L(
          `    int res = a ${cfg.codeOp} b ${cfg.codeOp} c;   // ${comment}`,
          ...evalKeys,
        ),
        L('    printf("%s\\n", res ? "VRAI" : "FAUX");', "read"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`a = ${py(a)}`, "init-a"),
        L(`b = ${py(b)}`, "init-b"),
        L(`c = ${py(c)}`, "init-c"),
        L(
          `res = a ${cfg.pyOp} b ${cfg.pyOp} c   # ${comment}`,
          ...evalKeys,
        ),
        L('print("VRAI" if res else "FAUX")', "read"),
      ],
      Java: javaMain([
        L(`boolean a = ${js(a)};   // ${fr(a)}`, "init-a"),
        L(`boolean b = ${js(b)};   // ${fr(b)}`, "init-b"),
        L(`boolean c = ${js(c)};   // ${fr(c)}`, "init-c"),
        L(
          `boolean res = a ${cfg.codeOp} b ${cfg.codeOp} c;   // ${comment}`,
          ...evalKeys,
        ),
        L('System.out.println(res ? "VRAI" : "FAUX");', "read"),
      ]),
      TypeScript: [
        L(`let a: boolean = ${js(a)};   // ${fr(a)}`, "init-a"),
        L(`let b: boolean = ${js(b)};   // ${fr(b)}`, "init-b"),
        L(`let c: boolean = ${js(c)};   // ${fr(c)}`, "init-c"),
        L(
          `let res: boolean = a ${cfg.codeOp} b ${cfg.codeOp} c;   // ${comment}`,
          ...evalKeys,
        ),
        L('console.log(res ? "VRAI" : "FAUX");', "read"),
      ],
      JavaScript: [
        L(`let a = ${js(a)};   // ${fr(a)}`, "init-a"),
        L(`let b = ${js(b)};   // ${fr(b)}`, "init-b"),
        L(`let c = ${js(c)};   // ${fr(c)}`, "init-c"),
        L(
          `let res = a ${cfg.codeOp} b ${cfg.codeOp} c;   // ${comment}`,
          ...evalKeys,
        ),
        L('console.log(res ? "VRAI" : "FAUX");', "read"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "valeurs de a, b, c",
});

export const etLogique: Scenario<BinInput> = makeBinary({
  id: "et-logique",
  lesson: 10,
  title: "Combiner avec l'opérateur ET",
  category: "logique",
  objective:
    "L'opérateur ET (noté ∧) vaut vrai uniquement si tous ses opérandes sont vrais. Il se lit de gauche à droite et s'arrête dès qu'un opérande rend l'expression fausse : c'est le court-circuit.",
  symbol: "∧",
  keyword: "ET",
  codeOp: "&&",
  pyOp: "and",
  identity: true,
  combine: (x, y) => x && y,
  defaults: { a: "vrai", b: "faux", c: "vrai" },
});

export const ouLogique: Scenario<BinInput> = makeBinary({
  id: "ou-logique",
  lesson: 11,
  title: "Combiner avec l'opérateur OU",
  category: "logique",
  objective:
    "L'opérateur OU (noté ∨) vaut faux uniquement si tous ses opérandes sont faux. Il se lit de gauche à droite et s'arrête dès qu'un opérande rend l'expression vraie : c'est le court-circuit.",
  symbol: "∨",
  keyword: "OU",
  codeOp: "||",
  pyOp: "or",
  identity: false,
  combine: (x, y) => x || y,
  defaults: { a: "faux", b: "vrai", c: "faux" },
});

/* ------------------------------------------------------------------ */
/* 12. Inverser une valeur avec la négation                            */
/* ------------------------------------------------------------------ */

interface NotInput {
  a: boolean;
}

export const negationLogique: Scenario<NotInput> = {
  id: "negation-logique",
  lesson: 12,
  title: "Inverser une valeur avec la négation",
  category: "logique",
  objective:
    "La négation (NON, noté ¬) inverse une valeur booléenne : elle transforme vrai en faux et faux en vrai. C'est le seul opérateur logique qui ne dépend que d'un seul opérande.",
  fields: [boolField("a", "Valeur de a")],
  defaults: { a: "vrai" },
  validate(raw) {
    return { ok: true, value: { a: parseBool(raw.a, true) } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const { a } = input;
    const res = !a;

    const declared: VarCard[] = [card("a", null)];
    const inited: VarCard[] = [card("a", a)];
    const done: VarCard[] = [card("a", a), card("res", res)];
    const tokens: ExprToken[] = [opTok("¬"), valTok("a", a, "done")];

    r.push(
      "start",
      `Objectif : inverser la valeur de a avec la négation (NON, noté ¬). NON vrai vaut faux et NON faux vaut vrai.`,
      { vars: declared, change: null, expr: null },
    );

    r.push("init-a", `Initialisation : a ← ${fr(a)}.`, {
      vars: inited,
      change: { name: "a", from: "∅", to: boolFr(a) },
      expr: null,
    });
    r.bump("assignments");

    r.push(
      "read-a",
      `Lecture de a : a = ${boolFr(a)}. Un seul opérande est nécessaire : la négation ne compare rien, elle inverse.`,
      {
        vars: inited,
        change: null,
        expr: {
          tokens: [valTok("a", a, "active")],
          sub: `a = ${boolFr(a)}`,
          note: null,
        },
      },
    );
    r.bump("reads");

    r.push(
      "apply",
      `Négation : NON ${fr(a)} = ${fr(res)}. La valeur est inversée.`,
      {
        vars: done,
        change: { name: "res", from: "∅", to: boolFr(res) },
        expr: {
          tokens,
          sub: `¬a = ${boolFr(res)}`,
          note: `La négation transforme ${boolFr(a)} en ${boolFr(res)}.`,
        },
      },
    );
    r.bump("assignments");

    r.print(`res = ${boolFr(res)}`);
    r.push("read", `Affichage : res = ${boolFr(res)}.`, {
      vars: done,
      change: null,
      expr: { tokens, sub: `res = ${boolFr(res)}`, note: null },
    });
    r.bump("reads");

    r.push(
      "end",
      `Fin : a = ${boolFr(a)} et res = NON a = ${boolFr(res)}. Une double négation rend la valeur d'origine : NON NON a = ${boolFr(a)}.`,
      { vars: done, change: null, expr: null },
    );

    return r.frames;
  },
  code(input) {
    const { a } = input;
    const res = !a;
    const note = `${fr(a)} → ${fr(res)}`;

    return {
      Pseudocode: [
        L("Début", "start"),
        L(`a ← ${fr(a)}`, "init-a"),
        L(`res ← NON a   # ${note}`, "read-a", "apply"),
        L("ecrire(res)", "read"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int a = ${cInt(a)};   // ${fr(a)}`, "init-a"),
        L(`    int res = !a;   // ${note}`, "read-a", "apply"),
        L('    printf("%s\\n", res ? "VRAI" : "FAUX");', "read"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`a = ${py(a)}`, "init-a"),
        L(`res = not a   # ${note}`, "read-a", "apply"),
        L('print("VRAI" if res else "FAUX")', "read"),
      ],
      Java: javaMain([
        L(`boolean a = ${js(a)};   // ${fr(a)}`, "init-a"),
        L(`boolean res = !a;   // ${note}`, "read-a", "apply"),
        L('System.out.println(res ? "VRAI" : "FAUX");', "read"),
      ]),
      TypeScript: [
        L(`let a: boolean = ${js(a)};   // ${fr(a)}`, "init-a"),
        L(`let res: boolean = !a;   // ${note}`, "read-a", "apply"),
        L('console.log(res ? "VRAI" : "FAUX");', "read"),
      ],
      JavaScript: [
        L(`let a = ${js(a)};   // ${fr(a)}`, "init-a"),
        L(`let res = !a;   // ${note}`, "read-a", "apply"),
        L('console.log(res ? "VRAI" : "FAUX");', "read"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "valeur de a",
};

/* ------------------------------------------------------------------ */
/* 13. Combiner ET, OU et NON dans une expression                      */
/* ------------------------------------------------------------------ */

/** Les 8 combinaisons possibles de a, b et c : de faux faux faux à vrai vrai vrai. */
const ALL_CASES: { a: boolean; b: boolean; c: boolean }[] = Array.from(
  { length: 8 },
  (_, i) => ({ a: (i & 4) !== 0, b: (i & 2) !== 0, c: (i & 1) !== 0 }),
);

const caseText = (
  i: number,
  v: { a: boolean; b: boolean; c: boolean },
): string =>
  `Cas ${i + 1}/8 : a = ${boolFr(v.a)}, b = ${boolFr(v.b)}, c = ${boolFr(v.c)}`;

/** L'expression composée travaillée par la leçon : NON, ET et OU ensemble. */
const COMPOSE = "NON a ET (b OU c)";

const casField: FieldDef = {
  key: "cas",
  label: "Combinaison à évaluer",
  kind: "select",
  help: "Les 8 combinaisons de a, b et c sont simulées les unes après les autres.",
  options: [
    { value: "tous", label: "Tous les 8 cas" },
    ...ALL_CASES.map((v, i) => ({ value: String(i), label: caseText(i, v) })),
  ],
};

interface ComposeInput {
  /** indices des combinaisons à simuler : les 8, ou une seule */
  cases: number[];
}

export const expressionComposee: Scenario<ComposeInput> = {
  id: "expression-composee",
  lesson: 13,
  title: "Combiner ET, OU et NON dans une expression",
  category: "logique",
  objective:
    "Une expression composée réunit plusieurs opérateurs dans la même expression : « NON a ET (b OU c) » fait cohabiter la négation, ET et OU. On calcule d'abord ce qui est entre parenthèses, la négation NON s'applique avant ET, et les 8 combinaisons possibles de a, b et c sont simulées pour vérifier tous les cas.",
  fields: [casField],
  defaults: { cas: "tous" },
  validate(raw) {
    const v = (raw.cas ?? "tous").trim();
    if (v !== "tous") {
      const i = Number.parseInt(v, 10);
      if (Number.isInteger(i) && i >= 0 && i < ALL_CASES.length) {
        return { ok: true, value: { cases: [i] } };
      }
    }
    return { ok: true, value: { cases: ALL_CASES.map((_, i) => i) } };
  },
  generate(input) {
    const r = recorder<VariablesFrame>("variables");
    const indices = input.cases;
    const all = indices.length > 1;
    const results: boolean[] = [];

    const runCase = (i: number, v: { a: boolean; b: boolean; c: boolean }) => {
      const { a, b, c } = v;
      const notA = !a;
      const bc = b || c;
      const res = notA && bc;
      results.push(res);

      const expr = (
        sa?: ExprToken["state"],
        sb?: ExprToken["state"],
        sc?: ExprToken["state"],
      ): ExprToken[] => [
        opTok("¬"),
        valTok("a", a, sa),
        opTok("∧"),
        opTok("("),
        valTok("b", b, sb),
        opTok("∨"),
        valTok("c", c, sc),
        opTok(")"),
      ];
      const base = (): VarCard[] => [card("a", a), card("b", b), card("c", c)];
      const done = (): VarCard[] => [...base(), card("res", res)];
      const idle = { tokens: expr(), sub: COMPOSE, note: null };

      if (all) {
        r.push(
          "case",
          `${caseText(i, v)} — l'expression « ${COMPOSE} » combine NON, ET et OU.`,
          {
            vars: base(),
            change: null,
            expr: {
              tokens: expr(),
              sub: COMPOSE,
              note: "Priorité : les parenthèses d'abord, la négation NON avant ET.",
            },
          },
        );
        r.bump("assignments", 3);
      } else {
        r.push("init-a", `Initialisation : a ← ${fr(a)}.`, {
          vars: [card("a", a), card("b", null), card("c", null)],
          change: { name: "a", from: "∅", to: boolFr(a) },
          expr: idle,
        });
        r.bump("assignments");
        r.push("init-b", `Initialisation : b ← ${fr(b)}.`, {
          vars: [card("a", a), card("b", b), card("c", null)],
          change: { name: "b", from: "∅", to: boolFr(b) },
          expr: idle,
        });
        r.bump("assignments");
        r.push(
          "init-c",
          `Initialisation : c ← ${fr(c)}. Les trois opérandes sont prêtes.`,
          {
            vars: base(),
            change: { name: "c", from: "∅", to: boolFr(c) },
            expr: idle,
          },
        );
        r.bump("assignments");
      }

      r.push(
        "read-a",
        `Priorité de la négation : NON ${fr(a)} = ${fr(notA)}. Le NON s'applique à a avant tout le reste.`,
        {
          vars: base(),
          change: null,
          expr: {
            tokens: expr("active"),
            sub: `¬a = ${boolFr(notA)}`,
            note: "La négation est l'opérateur le plus prioritaire.",
          },
        },
      );
      r.bump("reads");

      if (all) {
        r.push(
          "read-bc",
          `Parenthèses : b = ${boolFr(b)} et c = ${boolFr(c)} → b OU c = ${boolFr(bc)}.`,
          {
            vars: base(),
            change: null,
            expr: {
              tokens: expr("done", "active", "active"),
              sub: `b ∨ c = ${boolFr(bc)}`,
              note: "Ce qui est entre parenthèses est calculé en premier.",
            },
          },
        );
        r.bump("reads");
      } else {
        r.push("read-b", `Lecture de b : b = ${boolFr(b)}.`, {
          vars: base(),
          change: null,
          expr: {
            tokens: expr("done", "active"),
            sub: `b = ${boolFr(b)}`,
            note: "Les parenthèses sont évaluées en premier.",
          },
        });
        r.bump("reads");
        r.push(
          "read-c",
          `Lecture de c : c = ${boolFr(c)} → b OU c = ${boolFr(bc)}.`,
          {
            vars: base(),
            change: null,
            expr: {
              tokens: expr("done", "done", "active"),
              sub: `b ∨ c = ${boolFr(bc)}`,
              note: "Ce qui est entre parenthèses est calculé en premier.",
            },
          },
        );
        r.bump("reads");
      }

      r.push(
        "apply",
        `ET : ${boolFr(notA)} ∧ ${boolFr(bc)} = ${boolFr(res)} → res ← ${boolFr(res)}.`,
        {
          vars: done(),
          change: { name: "res", from: "∅", to: boolFr(res) },
          expr: {
            tokens: expr("done", "done", "done"),
            sub: `res = ${boolFr(res)}`,
            note: `${COMPOSE} = ${boolFr(res)}.`,
          },
        },
      );
      r.bump("assignments");

      const line = all
        ? `a=${boolFr(a)} b=${boolFr(b)} c=${boolFr(c)} → res = ${boolFr(res)}`
        : `res = ${boolFr(res)}`;
      r.print(line);
      r.push("read", `Affichage : ${line}.`, {
        vars: done(),
        change: null,
        expr: {
          tokens: expr("done", "done", "done"),
          sub: `res = ${boolFr(res)}`,
          note: null,
        },
      });
      r.bump("reads");
    };

    r.push(
      "start",
      all
        ? `Objectif : évaluer « ${COMPOSE} » pour les 8 combinaisons possibles de a, b et c. Priorité : les parenthèses d'abord, la négation NON avant ET.`
        : `Objectif : évaluer « ${COMPOSE} ». Priorité : les parenthèses d'abord, la négation NON avant ET.`,
      {
        vars: [card("a", null), card("b", null), card("c", null)],
        change: null,
        expr: null,
      },
    );

    for (const i of indices) runCase(i, ALL_CASES[i]);

    const trues = results.filter(Boolean).length;
    const last = ALL_CASES[indices[indices.length - 1]];
    const lastRes = !last.a && (last.b || last.c);

    r.push(
      "end",
      all
        ? `Fin : les 8 combinaisons ont été évaluées — ${trues} donnent VRAI et ${
            results.length - trues
          } donnent FAUX.`
        : `Fin : ${caseText(indices[0], last)} → ${COMPOSE} = ${boolFr(lastRes)}.`,
      {
        vars: [
          card("a", last.a),
          card("b", last.b),
          card("c", last.c),
          card("res", lastRes),
        ],
        change: null,
        expr: null,
      },
    );

    return r.frames;
  },
  code(input) {
    const indices = input.cases;
    const all = indices.length > 1;
    const v = ALL_CASES[indices[indices.length - 1]];
    const comment = "priorité : parenthèses puis NON";
    const evalKeys = ["read-a", "read-b", "read-bc", "read-c", "apply"];

    if (all) {
      const line = `a=%s b=%s c=%s → res = %s`;
      const fr3 =
        '("VRAI" if a else "FAUX"), ("VRAI" if b else "FAUX"), ("VRAI" if c else "FAUX"), ("VRAI" if res else "FAUX")';
      return {
        Pseudocode: [
          L("Début", "start"),
          L("pour chaque (a, b, c) parmi les 8 combinaisons :", "case"),
          L(`    res ← ${COMPOSE}   # ${comment}`, ...evalKeys),
          L("    ecrire(a, b, c, res)", "read"),
          L("Fin", "end"),
        ],
        C: [
          L("#include <stdio.h>"),
          L(""),
          L("int main(void) {"),
          L("    for (int mask = 0; mask < 8; mask++) {"),
          L("        int a = (mask >> 2) & 1;"),
          L("        int b = (mask >> 1) & 1;"),
          L("        int c = mask & 1;"),
          L(`        int res = !a && (b || c);   // ${comment}`, ...evalKeys),
          L(
            '        printf("a=%s b=%s c=%s → res = %s\\n", a ? "VRAI" : "FAUX", b ? "VRAI" : "FAUX", c ? "VRAI" : "FAUX", res ? "VRAI" : "FAUX");',
            "read",
          ),
          L("    }"),
          L("    return 0;"),
          L("}"),
          L(""),
        ],
        Python: [
          L("def fr(v):"),
          L('    return "VRAI" if v else "FAUX"'),
          L(""),
          L("for mask in range(8):"),
          L("    a = bool(mask & 4)"),
          L("    b = bool(mask & 2)"),
          L("    c = bool(mask & 1)"),
          L(`    res = not a and (b or c)   # ${comment}`, ...evalKeys),
          L(`    print("${line}" % (${fr3}))`, "read"),
        ],
        Java: javaMain([
          L("for (int mask = 0; mask < 8; mask++) {"),
          L("    boolean a = (mask & 4) != 0;"),
          L("    boolean b = (mask & 2) != 0;"),
          L("    boolean c = (mask & 1) != 0;"),
          L(`    boolean res = !a && (b || c);   // ${comment}`, ...evalKeys),
          L(
            '    System.out.println("a=" + (a ? "VRAI" : "FAUX") + " b=" + (b ? "VRAI" : "FAUX") + " c=" + (c ? "VRAI" : "FAUX") + " → res = " + (res ? "VRAI" : "FAUX"));',
            "read",
          ),
          L("}"),
        ]),
        TypeScript: [
          L("for (let mask = 0; mask < 8; mask++) {"),
          L("  const a = (mask & 4) !== 0;"),
          L("  const b = (mask & 2) !== 0;"),
          L("  const c = (mask & 1) !== 0;"),
          L(`  const res = !a && (b || c);   // ${comment}`, ...evalKeys),
          L(
            '  console.log(`a=${a ? "VRAI" : "FAUX"} b=${b ? "VRAI" : "FAUX"} c=${c ? "VRAI" : "FAUX"} → res = ${res ? "VRAI" : "FAUX"}`);',
            "read",
          ),
          L("}"),
        ],
        JavaScript: [
          L("for (let mask = 0; mask < 8; mask++) {"),
          L("  const a = (mask & 4) !== 0;"),
          L("  const b = (mask & 2) !== 0;"),
          L("  const c = (mask & 1) !== 0;"),
          L(`  const res = !a && (b || c);   // ${comment}`, ...evalKeys),
          L(
            '  console.log(`a=${a ? "VRAI" : "FAUX"} b=${b ? "VRAI" : "FAUX"} c=${c ? "VRAI" : "FAUX"} → res = ${res ? "VRAI" : "FAUX"}`);',
            "read",
          ),
          L("}"),
        ],
      };
    }

    const { a, b, c } = v;
    const res = !a && (b || c);
    const note = `${fr(a)}, ${fr(b)}, ${fr(c)} → ${fr(res)}`;
    const singleKeys = ["read-a", "read-b", "read-c", "apply"];

    return {
      Pseudocode: [
        L("Début", "start"),
        L(`a ← ${fr(a)}`, "init-a"),
        L(`b ← ${fr(b)}`, "init-b"),
        L(`c ← ${fr(c)}`, "init-c"),
        L(`res ← ${COMPOSE}   # ${comment}`, ...singleKeys),
        L("ecrire(res)", "read"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("int main(void) {"),
        L(`    int a = ${cInt(a)};   // ${fr(a)}`, "init-a"),
        L(`    int b = ${cInt(b)};   // ${fr(b)}`, "init-b"),
        L(`    int c = ${cInt(c)};   // ${fr(c)}`, "init-c"),
        L(`    int res = !a && (b || c);   // ${note}`, ...singleKeys),
        L('    printf("%s\\n", res ? "VRAI" : "FAUX");', "read"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`a = ${py(a)}`, "init-a"),
        L(`b = ${py(b)}`, "init-b"),
        L(`c = ${py(c)}`, "init-c"),
        L(`res = not a and (b or c)   # ${note}`, ...singleKeys),
        L('print("VRAI" if res else "FAUX")', "read"),
      ],
      Java: javaMain([
        L(`boolean a = ${js(a)};   // ${fr(a)}`, "init-a"),
        L(`boolean b = ${js(b)};   // ${fr(b)}`, "init-b"),
        L(`boolean c = ${js(c)};   // ${fr(c)}`, "init-c"),
        L(`boolean res = !a && (b || c);   // ${note}`, ...singleKeys),
        L('System.out.println(res ? "VRAI" : "FAUX");', "read"),
      ]),
      TypeScript: [
        L(`let a: boolean = ${js(a)};   // ${fr(a)}`, "init-a"),
        L(`let b: boolean = ${js(b)};   // ${fr(b)}`, "init-b"),
        L(`let c: boolean = ${js(c)};   // ${fr(c)}`, "init-c"),
        L(`let res: boolean = !a && (b || c);   // ${note}`, ...singleKeys),
        L('console.log(res ? "VRAI" : "FAUX");', "read"),
      ],
      JavaScript: [
        L(`let a = ${js(a)};   // ${fr(a)}`, "init-a"),
        L(`let b = ${js(b)};   // ${fr(b)}`, "init-b"),
        L(`let c = ${js(c)};   // ${fr(c)}`, "init-c"),
        L(`let res = !a && (b || c);   // ${note}`, ...singleKeys),
        L('console.log(res ? "VRAI" : "FAUX");', "read"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "combinaison de a, b, c",
};
