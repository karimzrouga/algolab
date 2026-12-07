import { recorder, type FrameContent } from "@/lib/simulation/record";
import type {
  AuxVar,
  GraphEdge,
  GraphFrame,
} from "@/lib/simulation/types";
import { L, type Scenario } from "./types";

const pair = (name: string, value: string | number | null): AuxVar => ({
  name,
  value: value === null ? "∞" : String(value),
});

interface GraphInput {
  n: number;
  edges: GraphEdge[];
}

/** Formattage d'une arête non orientée (u < v). */
const edgeLabel = (e: GraphEdge): string =>
  e.weight === null ? `${e.u}-${e.v}` : `${e.u}-${e.v}:${e.weight}`;

const fmtQueue = (q: number[]): string => (q.length > 0 ? q.join(", ") : "∅");

const fmtDist = (d: (number | null)[] | null): string =>
  d === null
    ? "∅"
    : `[${d.map((x) => (x === null ? "∞" : String(x))).join(", ")}]`;

const fmtList = (xs: number[]): string =>
  xs.length > 0 ? xs.join(", ") : "∅";

/**
 * Analyse une liste d'arêtes « 0-1, 0-2:3 » :
 * nœuds 0..n-1 sans trou, 3 à 7 nœuds, ≤ 12 arêtes, pas de boucle,
 * pas de doublon non orienté, graphe connexe, poids 1..99 si pondéré.
 */
function parseGraph(
  raw: string,
  opts: { weighted: boolean; label: string },
): { ok: true; value: GraphInput } | { ok: false; errors: string[] } {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return {
      ok: false,
      errors: [
        `Saisissez ${opts.label}, par exemple : 0-1, 0-2, 1-2${opts.weighted ? ":4" : ""}.`,
      ],
    };
  }
  const parts = trimmed
    .split(/[\s,;]+/)
    .filter((p) => p.length > 0);
  const errors: string[] = [];
  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  const nodes = new Set<number>();

  for (let i = 0; i < parts.length; i++) {
    const token = parts[i].replace(/\s/g, "");
    const m = /^(\d+)-(\d+)(?::(\d+))?$/.exec(token);
    if (!m) {
      errors.push(
        `« ${parts[i]} » n'est pas une arête valide (position ${i + 1}) : format attendu u-v ou u-v:poids.`,
      );
      continue;
    }
    const u = Number(m[1]);
    const v = Number(m[2]);
    if (u === v) {
      errors.push(
        `L'arête « ${token} » relie le nœud ${u} à lui-même : les auto-boucles sont interdites.`,
      );
      continue;
    }
    let weight: number | null = null;
    if (m[3] !== undefined) {
      weight = Number(m[3]);
      if (!opts.weighted) {
        errors.push(
          `L'arête « ${token} » porte un poids or ce graphe n'est pas pondéré : saisissez u-v sans poids.`,
        );
        continue;
      }
      if (!Number.isInteger(weight) || weight < 1 || weight > 99) {
        errors.push(
          `Le poids de « ${token} » doit être un entier de 1 à 99 (reçu : ${m[3]}).`,
        );
        continue;
      }
    } else if (opts.weighted) {
      errors.push(
        `L'arête « ${token} » n'a pas de poids : format attendu u-v:poids (entier de 1 à 99).`,
      );
      continue;
    }
    const key = u < v ? `${u}-${v}` : `${v}-${u}`;
    if (seen.has(key)) {
      errors.push(
        `L'arête ${key} est déjà présente : le graphe est non orienté (0-1 et 1-0 sont la même arête).`,
      );
      continue;
    }
    seen.add(key);
    nodes.add(u);
    nodes.add(v);
    edges.push({ u: Math.min(u, v), v: Math.max(u, v), weight });
  }

  if (errors.length > 0) return { ok: false, errors };
  if (edges.length === 0) {
    return { ok: false, errors: ["Il faut au moins une arête."] };
  }
  if (edges.length > 12) {
    return {
      ok: false,
      errors: [`Trop d'arêtes : ${edges.length} saisies, maximum 12.`],
    };
  }

  const maxNode = Math.max(...nodes);
  const n = maxNode + 1;
  if (n < 3) {
    return {
      ok: false,
      errors: [
        `Il faut au moins 3 nœuds numérotés de 0 à ${n - 1} (vous en avez ${n}).`,
      ],
    };
  }
  if (n > 7) {
    return {
      ok: false,
      errors: [
        `Trop de nœuds : le plus grand indice est ${maxNode} (maximum 6, soit 7 nœuds).`,
      ],
    };
  }
  for (let i = 0; i < n; i++) {
    if (!nodes.has(i)) {
      return {
        ok: false,
        errors: [
          `Le nœud ${i} n'apparaît dans aucune arête : numérotez les nœuds de 0 à ${n - 1} sans trou.`,
        ],
      };
    }
  }

  // Connexité : BFS depuis 0.
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const e of edges) {
    adj[e.u].push(e.v);
    adj[e.v].push(e.u);
  }
  const reached = new Set<number>([0]);
  const stack = [0];
  while (stack.length > 0) {
    const u = stack.pop() as number;
    for (const v of adj[u]) {
      if (!reached.has(v)) {
        reached.add(v);
        stack.push(v);
      }
    }
  }
  if (reached.size !== n) {
    const missing: number[] = [];
    for (let i = 0; i < n; i++) if (!reached.has(i)) missing.push(i);
    return {
      ok: false,
      errors: [
        `Le graphe n'est pas connexe : les nœuds ${missing.join(", ")} ne sont pas reliés au nœud 0.`,
      ],
    };
  }

  return { ok: true, value: { n, edges } };
}

/** Listes d'adjacence triées par indice croissant. */
function adjacency(n: number, edges: GraphEdge[]): number[][] {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const e of edges) {
    adj[e.u].push(e.v);
    adj[e.v].push(e.u);
  }
  for (const list of adj) list.sort((a, b) => a - b);
  return adj;
}

/** Listes d'adjacence pondérées : paires [voisin, poids] triées. */
function adjacencyPoids(
  n: number,
  edges: GraphEdge[],
): [number, number][][] {
  const adj: [number, number][][] = Array.from({ length: n }, () => []);
  for (const e of edges) {
    const w = e.weight ?? 1;
    adj[e.u].push([e.v, w]);
    adj[e.v].push([e.u, w]);
  }
  for (const list of adj) list.sort((a, b) => a[0] - b[0]);
  return adj;
}

interface GraphState {
  n: number;
  edges: GraphEdge[];
  active: number | null;
  visited: number[];
  queue: number[];
  dist: (number | null)[] | null;
  marked: [number, number][];
  path: number[] | null;
  change: GraphFrame["change"];
  status: GraphFrame["status"];
  aux: AuxVar[];
}

const newGraph = (n: number): GraphState => ({
  n,
  edges: [],
  active: null,
  visited: [],
  queue: [],
  dist: null,
  marked: [],
  path: null,
  change: null,
  status: "run",
  aux: [],
});

const snapGraph = (st: GraphState): FrameContent<GraphFrame> => ({
  n: st.n,
  edges: st.edges.map((e) => ({ ...e })),
  active: st.active,
  visited: [...st.visited],
  queue: [...st.queue],
  dist: st.dist === null ? null : [...st.dist],
  marked: st.marked.map(([u, v]) => [u, v] as [number, number]),
  path: st.path === null ? null : [...st.path],
  change: st.change ? { ...st.change } : null,
  status: st.status,
  aux: st.aux.map((a) => ({ ...a })),
});

const aretesField = {
  key: "aretes",
  label: "Arêtes du graphe",
  kind: "text" as const,
  placeholder: "0-1, 0-2, 1-2, 1-3",
  help: "Format u-v (ou u-v:poids si pondéré), séparées par des virgules. 3 à 7 nœuds (0 à 6), 12 arêtes max, graphe connexe.",
};

const aretesPoidsField = {
  key: "aretes",
  label: "Arêtes pondérées du graphe",
  kind: "text" as const,
  placeholder: "0-1:4, 0-2:2, 1-2:1",
  help: "Format u-v:poids (entier de 1 à 99), séparées par des virgules. 3 à 7 nœuds (0 à 6), 12 arêtes max, graphe connexe.",
};

/* ------------------------------------------ 58. Représenter un graphe */

export const representerUnGraphe: Scenario<GraphInput> = {
  id: "representer-un-graphe",
  lesson: 60,
  title: "Représenter un graphe",
  category: "graphes",
  objective:
    "Représenter un graphe non orienté de deux façons équivalentes : la matrice d'adjacence (grille n×n avec un 1 quand une arête relie deux nœuds) et les listes d'adjacence (chaque nœud liste ses voisins).",
  fields: [aretesField],
  defaults: { aretes: "0-1, 0-2, 1-2, 1-3, 2-3, 3-4" },
  validate(raw) {
    return parseGraph(raw.aretes ?? "", {
      weighted: false,
      label: "les arêtes",
    });
  },
  generate(input) {
    const r = recorder<GraphFrame>("graph");
    const { n, edges } = input;
    const st = newGraph(n);
    st.aux = [pair("nœuds", n), pair("arêtes", 0)];
    r.push(
      "start",
      `Graphe non orienté de ${n} nœuds (0 à ${n - 1}) : aucune arête pour l'instant.`,
      snapGraph(st),
    );

    edges.forEach((e, k) => {
      st.edges.push({ ...e });
      st.marked = [[e.u, e.v]];
      st.change = { label: "arête", from: "∅", to: edgeLabel(e) };
      st.aux = [
        pair("arête", edgeLabel(e)),
        pair("arêtes", k + 1),
        pair("nœuds", n),
      ];
      r.push(
        "ajout",
        `Ajout de l'arête ${edgeLabel(e)} : les nœuds ${e.u} et ${e.v} sont reliés dans les deux sens.`,
        snapGraph(st),
      );
      r.bump("assignments");
      r.bump("iterations");
    });

    const mat: number[][] = Array.from({ length: n }, () =>
      Array<number>(n).fill(0),
    );
    for (const e of edges) {
      mat[e.u][e.v] = 1;
      mat[e.v][e.u] = 1;
    }
    const adj = adjacency(n, edges);

    for (let i = 0; i < n; i++) {
      st.change = null;
      st.marked = edges.map((e) => [e.u, e.v] as [number, number]);
      st.aux = [
        pair("ligne", i),
        pair("M[i]", mat[i].join(" ")),
        pair("arêtes", edges.length),
      ];
      r.print(`M[${i}] = ${mat[i].join(" ")}`);
      const voisinsLigne: number[] = [];
      for (let j = 0; j < n; j++) if (mat[i][j] === 1) voisinsLigne.push(j);
      r.push(
        "matrice",
        `Ligne ${i} de la matrice : ${mat[i].join(" ")} — les 1 pointent vers ${fmtList(voisinsLigne)}.`,
        snapGraph(st),
      );
      r.bump("reads");
      r.bump("iterations");
    }

    for (let i = 0; i < n; i++) {
      st.aux = [
        pair("nœud", i),
        pair("voisins", fmtList(adj[i])),
        pair("degré", adj[i].length),
      ];
      r.print(`adj[${i}] = ${fmtList(adj[i])}`);
      r.push(
        "liste",
        `Liste d'adjacence du nœud ${i} : ${adj[i].length > 0 ? adj[i].map(v => `${i}-${v}`).join(", ") : "aucun voisin"}.`,
        snapGraph(st),
      );
      r.bump("reads");
      r.bump("iterations");
    }

    st.status = "done";
    st.active = null;
    st.marked = edges.map((e) => [e.u, e.v] as [number, number]);
    st.change = null;
    st.aux = [
      pair("nœuds", n),
      pair("arêtes", edges.length),
      pair("représentations", "matrice + listes"),
    ];
    r.push(
      "end",
      `Le graphe est représenté par une matrice ${n}×${n} et ${n} listes d'adjacence : les deux descriptions sont équivalentes.`,
      snapGraph(st),
    );
    return r.frames;
  },
  code(input) {
    const { n, edges } = input;
    const edgeList = edges.map(edgeLabel).join(", ");
    const tuples = edges.map((e) => `(${e.u},${e.v})`).join(", ");
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`n ← ${n}`, "start"),
        L(`aretes ← [${edgeList}]`, "start"),
        L("pour chaque arête (u, v) faire", "ajout"),
        L("  M[u][v] ← 1", "ajout"),
        L("  M[v][u] ← 1", "ajout"),
        L("fin pour", "ajout"),
        L("pour i de 0 à n-1 faire", "matrice"),
        L("  ecrire(ligne i de M)", "matrice"),
        L("fin pour", "matrice"),
        L("pour i de 0 à n-1 faire", "liste"),
        L("  adj[i] ← voisins de i (triés)", "liste"),
        L("  ecrire(adj[i])", "liste"),
        L("fin pour", "liste"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L(`#define N ${n}`),
        L(""),
        L("int main(void) {"),
        L(`    int n = N;`, "start"),
        L("    int M[N][N] = {0};", "start"),
        L(`    int aretes[][2] = {${edges.map((e) => `{${e.u},${e.v}}`).join(", ")}};`, "start"),
        L("    for (int e = 0; e < (int)(sizeof(aretes)/sizeof(aretes[0])); e++) {", "ajout"),
        L("        int u = aretes[e][0], v = aretes[e][1];", "ajout"),
        L("        M[u][v] = 1; M[v][u] = 1;", "ajout"),
        L("    }", "ajout"),
        L("    for (int i = 0; i < n; i++) {", "matrice"),
        L('        printf("M[%d] =", i);', "matrice"),
        L("        for (int j = 0; j < n; j++) printf(\" %d\", M[i][j]);", "matrice"),
        L('        printf("\\n");', "matrice"),
        L("    }", "matrice"),
        L("    for (int i = 0; i < n; i++) {", "liste"),
        L('        printf("adj[%d] :", i);', "liste"),
        L("        for (int j = 0; j < n; j++) if (M[i][j]) printf(\" %d\", j);", "liste"),
        L('        printf("\\n");', "liste"),
        L("    }", "liste"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`n = ${n}`, "start"),
        L(`aretes = [${tuples}]`, "start"),
        L("M = [[0] * n for _ in range(n)]", "start"),
        L("adj = [[] for _ in range(n)]", "start"),
        L("for (u, v) in aretes:", "ajout"),
        L("    M[u][v] = M[v][u] = 1", "ajout"),
        L("    adj[u].append(v)", "ajout"),
        L("    adj[v].append(u)", "ajout"),
        L("for i in range(n):", "matrice"),
        L("    print(f'M[{i}] =', M[i])", "matrice"),
        L("for i in range(n):", "liste"),
        L("    adj[i].sort()", "liste"),
        L("    print(f'adj[{i}] =', adj[i])", "liste"),
        L("print('fin')", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    public static void main(String[] args) {"),
        L(`        int n = ${n};`, "start"),
        L(`        int[][] M = new int[n][n];`, "start"),
        L(`        int[][] aretes = {${edges.map((e) => `{${e.u},${e.v}}`).join(", ")}};`, "start"),
        L("        for (int[] a : aretes) {", "ajout"),
        L("            M[a[0]][a[1]] = 1; M[a[1]][a[0]] = 1;", "ajout"),
        L("        }", "ajout"),
        L("        for (int i = 0; i < n; i++) {", "matrice"),
        L('            System.out.print("M[" + i + "] =");', "matrice"),
        L("            for (int j = 0; j < n; j++) System.out.print(\" \" + M[i][j]);", "matrice"),
        L("            System.out.println();", "matrice"),
        L("        }", "matrice"),
        L("        for (int i = 0; i < n; i++) {", "liste"),
        L('            System.out.print("adj[" + i + "] :");', "liste"),
        L("            for (int j = 0; j < n; j++) if (M[i][j] == 1) System.out.print(\" \" + j);", "liste"),
        L("            System.out.println();", "liste"),
        L("        }", "liste"),
        L("    }", "end"),
        L("}"),
      ],
      TypeScript: [
        L(`const n = ${n};`, "start"),
        L(`const aretes: [number, number][] = [${tuples}];`, "start"),
        L("const M: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0));", "start"),
        L("const adj: number[][] = Array.from({ length: n }, () => [] as number[]);", "start"),
        L("for (const [u, v] of aretes) {", "ajout"),
        L("  M[u][v] = M[v][u] = 1;", "ajout"),
        L("  adj[u].push(v);", "ajout"),
        L("  adj[v].push(u);", "ajout"),
        L("}", "ajout"),
        L("for (let i = 0; i < n; i++) {", "matrice"),
        L("  console.log(`M[${i}] =`, M[i].join(' '));", "matrice"),
        L("}", "matrice"),
        L("for (let i = 0; i < n; i++) {", "liste"),
        L("  adj[i].sort((a, b) => a - b);", "liste"),
        L("  console.log(`adj[${i}] =`, adj[i].join(' '));", "liste"),
        L("}", "liste"),
        L("console.log('fin');", "end"),
      ],
      JavaScript: [
        L(`const n = ${n};`, "start"),
        L(`const aretes = [${tuples}];`, "start"),
        L("const M = Array.from({ length: n }, () => Array(n).fill(0));", "start"),
        L("const adj = Array.from({ length: n }, () => []);", "start"),
        L("for (const [u, v] of aretes) {", "ajout"),
        L("  M[u][v] = M[v][u] = 1;", "ajout"),
        L("  adj[u].push(v);", "ajout"),
        L("  adj[v].push(u);", "ajout"),
        L("}", "ajout"),
        L("for (let i = 0; i < n; i++) {", "matrice"),
        L("  console.log(`M[${i}] =`, M[i].join(' '));", "matrice"),
        L("}", "matrice"),
        L("for (let i = 0; i < n; i++) {", "liste"),
        L("  adj[i].sort((a, b) => a - b);", "liste"),
        L("  console.log(`adj[${i}] =`, adj[i].join(' '));", "liste"),
        L("}", "liste"),
        L("console.log('fin');", "end"),
      ],
    };
  },
  counters: ["iterations", "assignments", "reads"],
  inputHint: "Arêtes",
};

/* ------------------------------------- 59. Parcourir en largeur (BFS) */

export const parcourirEnLargeur: Scenario<GraphInput> = {
  id: "parcourir-en-largeur",
  lesson: 61,
  title: "Parcourir un graphe en largeur",
  category: "graphes",
  objective:
    "Explorer un graphe en largeur (BFS) depuis le nœud 0 : on défile un nœud, on le marque visité, puis on enfile tous ses voisins non visités. Les nœuds sont ainsi visités niveau par niveau.",
  fields: [aretesField],
  defaults: { aretes: "0-1, 0-2, 1-3, 1-4, 2-4, 4-5, 3-6" },
  validate(raw) {
    return parseGraph(raw.aretes ?? "", {
      weighted: false,
      label: "les arêtes",
    });
  },
  generate(input) {
    const r = recorder<GraphFrame>("graph");
    const { n, edges } = input;
    const adj = adjacency(n, edges);
    const st = newGraph(n);
    st.edges = edges.map((e) => ({ ...e }));
    const inQueue = new Set<number>();

    st.queue = [0];
    inQueue.add(0);
    st.aux = [pair("file", fmtQueue(st.queue)), pair("visités", "∅")];
    r.push(
      "start",
      `Parcours en largeur depuis le nœud 0 : on enfile la source. File = [0].`,
      snapGraph(st),
    );
    r.bump("assignments");

    while (st.queue.length > 0) {
      const u = st.queue.shift() as number;
      inQueue.delete(u);
      st.active = u;
      st.visited.push(u);
      st.aux = [
        pair("défilé", u),
        pair("file", fmtQueue(st.queue)),
        pair("visités", fmtList(st.visited)),
      ];
      r.print(`visité = ${fmtList(st.visited)}`);
      r.push(
        "sortie",
        `Défilage de ${u} : il devient visité, la file reste [${fmtQueue(st.queue)}].`,
        snapGraph(st),
      );
      r.bump("iterations");

      for (const v of adj[u]) {
        const dejaVu = st.visited.includes(v) || inQueue.has(v);
        st.aux = [
          pair("nœud", u),
          pair("voisin", v),
          pair("état", dejaVu ? "déjà connu" : "nouveau"),
          pair("file", fmtQueue(st.queue)),
        ];
        if (dejaVu) {
          r.push(
            "voisin",
            `Voisin ${v} de ${u} : déjà ${st.visited.includes(v) ? "visité" : "dans la file"} → on l'écarte.`,
            snapGraph(st),
          );
          r.bump("comparisons");
          continue;
        }
        r.push(
          "voisin",
          `Voisin ${v} de ${u} : ni visité ni dans la file → il va être enfilé.`,
          snapGraph(st),
        );
        r.bump("comparisons");

        const avant = fmtQueue(st.queue);
        st.queue.push(v);
        inQueue.add(v);
        st.marked.push([u, v]);
        st.change = { label: "file", from: avant, to: fmtQueue(st.queue) };
        st.aux = [
          pair("enfilé", v),
          pair("file", fmtQueue(st.queue)),
          pair("visités", fmtList(st.visited)),
        ];
        r.push(
          "ajout",
          `Enfilage de ${v} : la file passe de [${avant}] à [${fmtQueue(st.queue)}].`,
          snapGraph(st),
        );
        r.bump("assignments");
        st.change = null;
      }
      st.active = null;
    }

    st.status = "done";
    st.active = null;
    st.queue = [];
    st.aux = [
      pair("ordre", fmtList(st.visited)),
      pair("nœuds", st.visited.length),
      pair("arêtes d'arbre", st.marked.length),
    ];
    r.push(
      "end",
      `File vide : le parcours en largeur est terminé — ${st.visited.length} nœuds visités dans l'ordre ${fmtList(st.visited)}.`,
      snapGraph(st),
    );
    return r.frames;
  },
  code(input) {
    const { n, edges } = input;
    const adj = adjacency(n, edges);
    const adjLit = adj.map((list) => `[${list.join(", ")}]`).join(", ");
    const matrixInit = Array.from({ length: n }, (_, i) => {
      const row = Array<number>(n).fill(0);
      for (const e of edges) {
        if (e.u === i) row[e.v] = 1;
        if (e.v === i) row[e.u] = 1;
      }
      return `{${row.join(",")}}`;
    }).join(",\n            ");
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`file ← [0]`, "start"),
        L("visités ← ∅", "start"),
        L("tant que file non vide faire", "sortie"),
        L("  u ← défiler(file)", "sortie"),
        L("  visités ← visités ∪ {u}", "sortie"),
        L("  pour chaque voisin v de u faire", "voisin"),
        L("    si v ∉ visités et v ∉ file alors", "voisin"),
        L("      enfiler(v)", "ajout"),
        L("    fin si", "voisin"),
        L("  fin pour", "voisin"),
        L("fin tant que", "sortie"),
        L("ecrire(visités)", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L(`#define N ${n}`),
        L(""),
        L("int main(void) {"),
        L(`    int n = N;`, "start"),
        L("    int M[N][N] = {", "start"),
        L(`            ${matrixInit}`, "start"),
        L("        };", "start"),
        L("    int file[N], tete = 0, queue = 0;", "start"),
        L("    int visite[N] = {0}, dansFile[N] = {0};", "start"),
        L("    int ordre[N], nord = 0;", "start"),
        L("    file[queue++] = 0; dansFile[0] = 1;", "start"),
        L("    while (tete < queue) {", "sortie"),
        L("        int u = file[tete++];", "sortie"),
        L("        visite[u] = 1; dansFile[u] = 0;", "sortie"),
        L("        ordre[nord++] = u;", "sortie"),
        L("        for (int v = 0; v < n; v++) {", "voisin"),
        L("            if (M[u][v] && !visite[v] && !dansFile[v]) {", "voisin"),
        L("                file[queue++] = v; dansFile[v] = 1;", "ajout"),
        L("            }", "voisin"),
        L("        }", "voisin"),
        L("    }", "sortie"),
        L('    printf("ordre =");', "end"),
        L("    for (int i = 0; i < nord; i++) printf(\" %d\", ordre[i]);", "end"),
        L('    printf("\\n");', "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`n = ${n}`, "start"),
        L(`adj = [${adjLit}]`, "start"),
        L("file = [0]", "start"),
        L("visites = set()", "start"),
        L("dansFile = {0}", "start"),
        L("ordre = []", "start"),
        L("while file:", "sortie"),
        L("    u = file.pop(0)", "sortie"),
        L("    visites.add(u)", "sortie"),
        L("    dansFile.discard(u)", "sortie"),
        L("    ordre.append(u)", "sortie"),
        L("    for v in adj[u]:", "voisin"),
        L("        if v not in visites and v not in dansFile:", "voisin"),
        L("            file.append(v)", "ajout"),
        L("            dansFile.add(v)", "ajout"),
        L("print('ordre =', ordre)", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    public static void main(String[] args) {"),
        L(`        int n = ${n};`, "start"),
        L("        int[][] M = {", "start"),
        L(`            ${matrixInit}`, "start"),
        L("        };", "start"),
        L("        int[] file = new int[n];", "start"),
        L("        int tete = 0, queue = 0;", "start"),
        L("        boolean[] visite = new boolean[n];", "start"),
        L("        boolean[] dansFile = new boolean[n];", "start"),
        L("        int[] ordre = new int[n];", "start"),
        L("        int nord = 0;", "start"),
        L("        file[queue++] = 0; dansFile[0] = true;", "start"),
        L("        while (tete < queue) {", "sortie"),
        L("            int u = file[tete++];", "sortie"),
        L("            visite[u] = true; dansFile[u] = false;", "sortie"),
        L("            ordre[nord++] = u;", "sortie"),
        L("            for (int v = 0; v < n; v++) {", "voisin"),
        L("                if (M[u][v] == 1 && !visite[v] && !dansFile[v]) {", "voisin"),
        L("                    file[queue++] = v; dansFile[v] = true;", "ajout"),
        L("                }", "voisin"),
        L("            }", "voisin"),
        L("        }", "sortie"),
        L('            System.out.print("ordre =");', "end"),
        L("            for (int i = 0; i < nord; i++) System.out.print(\" \" + ordre[i]);", "end"),
        L("            System.out.println();", "end"),
        L("    }", "end"),
        L("}"),
      ],
      TypeScript: [
        L(`const n = ${n};`, "start"),
        L(`const adj: number[][] = [${adjLit}];`, "start"),
        L("const file: number[] = [0];", "start"),
        L("const visites = new Set<number>();", "start"),
        L("const dansFile = new Set<number>([0]);", "start"),
        L("const ordre: number[] = [];", "start"),
        L("while (file.length > 0) {", "sortie"),
        L("  const u = file.shift() as number;", "sortie"),
        L("  visites.add(u);", "sortie"),
        L("  dansFile.delete(u);", "sortie"),
        L("  ordre.push(u);", "sortie"),
        L("  for (const v of adj[u]) {", "voisin"),
        L("    if (!visites.has(v) && !dansFile.has(v)) {", "voisin"),
        L("      file.push(v);", "ajout"),
        L("      dansFile.add(v);", "ajout"),
        L("    }", "voisin"),
        L("  }", "voisin"),
        L("}", "sortie"),
        L("console.log('ordre =', ordre.join(' '));", "end"),
      ],
      JavaScript: [
        L(`const n = ${n};`, "start"),
        L(`const adj = [${adjLit}];`, "start"),
        L("const file = [0];", "start"),
        L("const visites = new Set();", "start"),
        L("const dansFile = new Set([0]);", "start"),
        L("const ordre = [];", "start"),
        L("while (file.length > 0) {", "sortie"),
        L("  const u = file.shift();", "sortie"),
        L("  visites.add(u);", "sortie"),
        L("  dansFile.delete(u);", "sortie"),
        L("  ordre.push(u);", "sortie"),
        L("  for (const v of adj[u]) {", "voisin"),
        L("    if (!visites.has(v) && !dansFile.has(v)) {", "voisin"),
        L("      file.push(v);", "ajout"),
        L("      dansFile.add(v);", "ajout"),
        L("    }", "voisin"),
        L("  }", "voisin"),
        L("}", "sortie"),
        L("console.log('ordre =', ordre.join(' '));", "end"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "assignments"],
  inputHint: "Arêtes",
};

/* ------------------------------- 60. Parcourir un graphe en profondeur */

export const parcourirEnProfondeur: Scenario<GraphInput> = {
  id: "parcourir-en-profondeur",
  lesson: 62,
  title: "Parcourir un graphe en profondeur",
  category: "graphes",
  objective:
    "Explorer un graphe en profondeur (DFS) depuis le nœud 0 : on entre dans un nœud, on le marque visité, puis on descend aussitôt dans le premier voisin encore inexploré. Quand un nœud n'a plus de voisin libre, on remonte : c'est la pile d'appels qui se dépile.",
  fields: [aretesField],
  defaults: { aretes: "0-1, 0-2, 1-3, 2-4, 2-5, 4-6" },
  validate(raw) {
    return parseGraph(raw.aretes ?? "", {
      weighted: false,
      label: "les arêtes",
    });
  },
  generate(input) {
    const r = recorder<GraphFrame>("graph");
    const { n, edges } = input;
    const adj = adjacency(n, edges);
    const st = newGraph(n);
    st.edges = edges.map((e) => ({ ...e }));
    const pile: number[] = [];
    const ordre: number[] = [];

    st.aux = [pair("pile", fmtList(pile)), pair("visités", fmtList(st.visited))];
    r.push(
      "start",
      `Parcours en profondeur depuis le nœud 0 : la pile d'appels est vide et aucun nœud n'est visité.`,
      snapGraph(st),
    );

    const dfs = (u: number, parent: number | null): void => {
      pile.push(u);
      st.active = u;
      st.visited.push(u);
      if (parent !== null) st.marked.push([parent, u]);
      st.aux = [
        pair("appel", `dfs(${u})`),
        pair("pile", fmtList(pile)),
        pair("visités", fmtList(st.visited)),
      ];
      r.push(
        "appel",
        parent === null
          ? `Appel de dfs(${u}) : la source devient visitée, la pile d'appels vaut [${fmtList(pile)}].`
          : `${parent} descend dans ${u} : ce nœud devient visité, la pile vaut [${fmtList(pile)}].`,
        snapGraph(st),
      );
      r.bump("iterations");

      for (const v of adj[u]) {
        const dejaVu = st.visited.includes(v);
        st.aux = [
          pair("nœud", u),
          pair("voisin", v),
          pair("état", dejaVu ? "déjà visité" : "à explorer"),
          pair("pile", fmtList(pile)),
        ];
        if (dejaVu) {
          r.push(
            "ignore",
            `Voisin ${v} de ${u} : déjà visité → on l'écarte.`,
            snapGraph(st),
          );
          r.bump("comparisons");
          continue;
        }
        dfs(v, u);
      }

      pile.pop();
      ordre.push(u);
      st.active = pile.length > 0 ? pile[pile.length - 1] : null;
      st.aux = [
        pair("retour", `dfs(${u})`),
        pair("pile", fmtList(pile)),
        pair("ordre", fmtList(ordre)),
      ];
      r.push(
        "retour",
        `Retour de dfs(${u}) : ${u} rejoint l'ordre [${fmtList(ordre)}] et la pile se réduit à [${fmtList(pile)}].`,
        snapGraph(st),
      );
      r.bump("assignments");
    };

    dfs(0, null);

    st.status = "done";
    st.active = null;
    st.aux = [
      pair("visités", fmtList(st.visited)),
      pair("ordre", fmtList(ordre)),
      pair("nœuds", st.visited.length),
    ];
    r.print(`ordre = ${fmtList(ordre)}`);
    r.push(
      "end",
      `Remontée terminée : ${st.visited.length} nœuds visités, ordre de retour ${fmtList(ordre)} — les feuilles sortent avant la racine.`,
      snapGraph(st),
    );
    return r.frames;
  },
  code(input) {
    const { n, edges } = input;
    const adj = adjacency(n, edges);
    const adjLit = adj.map((list) => `[${list.join(", ")}]`).join(", ");
    const rows = Array.from({ length: n }, (_, i) => {
      const row = Array<number>(n).fill(0);
      for (const e of edges) {
        if (e.u === i) row[e.v] = 1;
        if (e.v === i) row[e.u] = 1;
      }
      return `{${row.join(",")}}`;
    });
    const matrixLit = rows.join(",\n        ");
    return {
      Pseudocode: [
        L("Début", "start"),
        L("procédure dfs(u) :"),
        L("  visités ← visités ∪ {u}", "appel"),
        L("  pour chaque voisin v de u faire"),
        L("    si v ∉ visités alors", "ignore"),
        L("      dfs(v)"),
        L("    fin si"),
        L("  fin pour"),
        L("  ordre ← ordre concat [u]", "retour"),
        L("fin procédure"),
        L("visités ← ∅", "start"),
        L("ordre ← []", "start"),
        L("dfs(0)", "start"),
        L("ecrire(ordre)", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L(`#define N ${n}`),
        L(""),
        L("int n = N;", "start"),
        L("int M[N][N] = {", "start"),
        L(`        ${matrixLit}`, "start"),
        L("    };", "start"),
        L("int visite[N] = {0};", "start"),
        L("int ordre[N], nord = 0;", "start"),
        L(""),
        L("void dfs(int u) {"),
        L("    visite[u] = 1;", "appel"),
        L("    for (int v = 0; v < n; v++) {"),
        L("        if (M[u][v] && !visite[v]) {", "ignore"),
        L("            dfs(v);"),
        L("        }"),
        L("    }"),
        L("    ordre[nord++] = u;", "retour"),
        L("}"),
        L(""),
        L("int main(void) {"),
        L("    dfs(0);", "start"),
        L('    printf("ordre =");', "end"),
        L('    for (int i = 0; i < nord; i++) printf(" %d", ordre[i]);', "end"),
        L('    printf("\\n");', "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`n = ${n}`, "start"),
        L(`adj = [${adjLit}]`, "start"),
        L("visites = []", "start"),
        L("ordre = []", "start"),
        L(""),
        L("def dfs(u):"),
        L("    visites.append(u)", "appel"),
        L("    for v in adj[u]:"),
        L("        if v not in visites:", "ignore"),
        L("            dfs(v)"),
        L("    ordre.append(u)", "retour"),
        L(""),
        L("dfs(0)", "start"),
        L("print('ordre =', ordre)", "end"),
      ],
      Java: [
        L("public class Main {"),
        L(`    static int n = ${n};`, "start"),
        L("    static int[][] M = {", "start"),
        L(`        ${matrixLit}`, "start"),
        L("    };", "start"),
        L("    static boolean[] visite = new boolean[n];", "start"),
        L("    static int[] ordre = new int[n];", "start"),
        L("    static int nord = 0;", "start"),
        L(""),
        L("    static void dfs(int u) {"),
        L("        visite[u] = true;", "appel"),
        L("        for (int v = 0; v < n; v++) {"),
        L("            if (M[u][v] == 1 && !visite[v]) {", "ignore"),
        L("                dfs(v);"),
        L("            }"),
        L("        }"),
        L("        ordre[nord++] = u;", "retour"),
        L("    }"),
        L(""),
        L('    public static void main(String[] args) {'),
        L("        dfs(0);", "start"),
        L('        System.out.print("ordre =");', "end"),
        L('        for (int i = 0; i < nord; i++) System.out.print(" " + ordre[i]);', "end"),
        L("        System.out.println();", "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L(`const n = ${n};`, "start"),
        L(`const adj: number[][] = [${adjLit}];`, "start"),
        L("const visites: number[] = [];", "start"),
        L("const ordre: number[] = [];", "start"),
        L(""),
        L("function dfs(u: number): void {"),
        L("  visites.push(u);", "appel"),
        L("  for (const v of adj[u]) {"),
        L("    if (!visites.includes(v)) {", "ignore"),
        L("      dfs(v);"),
        L("    }"),
        L("  }"),
        L("  ordre.push(u);", "retour"),
        L("}"),
        L(""),
        L("dfs(0);", "start"),
        L("console.log('ordre =', ordre.join(' '));", "end"),
      ],
      JavaScript: [
        L(`const n = ${n};`, "start"),
        L(`const adj = [${adjLit}];`, "start"),
        L("const visites = [];", "start"),
        L("const ordre = [];", "start"),
        L(""),
        L("function dfs(u) {"),
        L("  visites.push(u);", "appel"),
        L("  for (const v of adj[u]) {"),
        L("    if (!visites.includes(v)) {", "ignore"),
        L("      dfs(v);"),
        L("    }"),
        L("  }"),
        L("  ordre.push(u);", "retour"),
        L("}"),
        L(""),
        L("dfs(0);", "start"),
        L("console.log('ordre =', ordre.join(' '));", "end"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "assignments"],
  inputHint: "Arêtes",
};

/* ---------------------------------------------- 61. Le plus court chemin */

export const plusCourtChemin: Scenario<GraphInput> = {
  id: "plus-court-chemin",
  lesson: 63,
  title: "Trouver le plus court chemin",
  category: "graphes",
  objective:
    "Trouver le plus court chemin du nœud 0 au nœud n-1 avec Dijkstra : on choisit toujours le sommet non traité le plus proche, puis on compare chaque arête sortante — si passer par lui raccourcit la distance d'un voisin, on met à jour sa distance et son prédécesseur.",
  fields: [aretesPoidsField],
  defaults: {
    aretes: "0-1:4, 0-2:2, 1-2:1, 1-3:5, 2-3:8, 2-4:10, 3-4:2, 3-5:6, 4-5:3",
  },
  validate(raw) {
    return parseGraph(raw.aretes ?? "", {
      weighted: true,
      label: "les arêtes pondérées",
    });
  },
  generate(input) {
    const r = recorder<GraphFrame>("graph");
    const { n, edges } = input;
    const adj = adjacencyPoids(n, edges);
    const st = newGraph(n);
    st.edges = edges.map((e) => ({ ...e }));
    const dist: (number | null)[] = Array.from({ length: n }, (_, i) =>
      i === 0 ? 0 : null,
    );
    const pred: number[] = Array.from({ length: n }, () => -1);
    const traite = new Set<number>();
    const sym = (x: number | null): string => (x === null ? "∞" : String(x));
    const dOf = (x: number): number => (dist[x] === null ? Infinity : (dist[x] as number));

    const sync = () => {
      st.dist = dist;
      st.visited = [...traite];
      st.marked = [];
      for (let i = 1; i < n; i++) {
        if (pred[i] >= 0) st.marked.push([pred[i], i]);
      }
    };

    st.aux = [pair("distances", fmtDist(dist)), pair("traités", "∅")];
    sync();
    r.push(
      "start",
      `Dijkstra depuis le nœud 0 : distance 0, tous les autres sont à ∞, aucun sommet n'est traité.`,
      snapGraph(st),
    );

    while (traite.size < n) {
      let u = -1;
      let examines = 0;
      for (let w = 0; w < n; w++) {
        if (traite.has(w)) continue;
        examines++;
        if (u === -1 || dOf(w) < dOf(u)) u = w;
      }
      if (u === -1) break;
      traite.add(u);
      st.active = u;
      st.aux = [
        pair("sommet", u),
        pair("distance", dist[u]),
        pair("traités", fmtList([...traite])),
      ];
      sync();
      r.push(
        "choix",
        `Parmi les sommets non traités, ${u} est le plus proche : distance ${sym(dist[u])} → on le traite.`,
        snapGraph(st),
      );
      r.bump("iterations");
      r.bump("comparisons", Math.max(1, examines));

      for (const [v, p] of adj[u]) {
        const nd = dOf(u) + p;
        const dejaTraite = traite.has(v);
        const sansGain = nd >= dOf(v);
        st.aux = [
          pair("nœud", u),
          pair("voisin", v),
          pair("poids", p),
          pair("nd", nd),
          pair("distance", dist[v]),
          pair("état", dejaTraite ? "déjà traité" : sansGain ? "pas de gain" : "amélioration"),
        ];
        if (dejaTraite || sansGain) {
          sync();
          r.push(
            "ignore",
            dejaTraite
              ? `Arête ${u}-${v} : ${v} est déjà traité → cette arête ne sert plus.`
              : `Arête ${u}-${v} : ${nd} ≥ ${sym(dist[v])} → le chemin actuel reste le meilleur.`,
            snapGraph(st),
          );
          r.bump("comparisons");
          continue;
        }

        const avant = dist[v];
        dist[v] = nd;
        pred[v] = u;
        st.change = { label: "distance", from: sym(avant), to: String(nd) };
        st.aux = [
          pair("nœud", u),
          pair("voisin", v),
          pair("poids", p),
          pair("nd", nd),
          pair("préd", u),
        ];
        sync();
        r.push(
          "relax",
          `Sommet ${v} : la distance passe de ${sym(avant)} à ${nd} en venant de ${u} (poids ${p}).`,
          snapGraph(st),
        );
        r.bump("comparisons");
        r.bump("assignments");
        st.change = null;
      }
      st.active = null;
    }

    const path: number[] = [];
    let x = n - 1;
    while (x !== -1) {
      path.unshift(x);
      x = pred[x];
    }
    st.status = "done";
    st.active = null;
    st.path = path;
    st.aux = [
      pair("distance", dist[n - 1]),
      pair("chemin", fmtList(path)),
      pair("traités", fmtList([...traite])),
    ];
    r.print(`distance = ${sym(dist[n - 1])}`);
    r.print(`chemin = ${path.join(" → ")}`);
    sync();
    r.push(
      "end",
      `Plus court chemin de 0 à ${n - 1} : distance ${sym(dist[n - 1])}, chemin ${path.join(" → ")}.`,
      snapGraph(st),
    );
    return r.frames;
  },
  code(input) {
    const { n, edges } = input;
    const adj = adjacencyPoids(n, edges);
    const adjLit = adj
      .map((list) => `[${list.map(([v, w]) => `(${v}, ${w})`).join(", ")}]`)
      .join(", ");
    const rows = Array.from({ length: n }, (_, i) => {
      const row = Array<number>(n).fill(0);
      for (const e of edges) {
        if (e.u === i) row[e.v] = e.weight ?? 1;
        if (e.v === i) row[e.u] = e.weight ?? 1;
      }
      return `{${row.join(",")}}`;
    });
    const matrixLit = rows.join(",\n        ");
    const distLit = `[${Array.from({ length: n }, (_, i) => (i === 0 ? "0" : "∞")).join(", ")}]`;
    const predLit = `[${Array.from({ length: n }, () => "-1").join(", ")}]`;
    return {
      Pseudocode: [
        L("Début", "start"),
        L(`dist ← ${distLit}`, "start"),
        L(`préd ← ${predLit}`, "start"),
        L("traités ← ∅", "start"),
        L(""),
        L("tant que |traités| < n faire"),
        L("  u ← -1"),
        L("  pour chaque sommet w faire"),
        L("    si w ∉ traités et (u = -1 ou dist[w] < dist[u]) alors", "choix"),
        L("      u ← w", "choix"),
        L("    fin si"),
        L("  fin pour"),
        L("  si u = -1 alors"),
        L("    sortir"),
        L("  fin si"),
        L("  traités ← traités ∪ {u}", "choix"),
        L("  pour chaque (v, p) dans adj[u] faire"),
        L("    nd ← dist[u] + p"),
        L("    si v ∈ traités ou nd ≥ dist[v] alors", "ignore"),
        L("      ne rien changer", "ignore"),
        L("    sinon", "relax"),
        L("      dist[v] ← nd", "relax"),
        L("      préd[v] ← u", "relax"),
        L("    fin si"),
        L("  fin pour"),
        L("fin tant que"),
        L(""),
        L("chemin ← []"),
        L("x ← n-1"),
        L("tant que x ≠ -1 faire"),
        L("  chemin ← [x] concat chemin"),
        L("  x ← préd[x]"),
        L("fin tant que"),
        L("ecrire(dist[n-1])", "end"),
        L("ecrire(chemin)", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L(`#define N ${n}`),
        L("#define INF 9999"),
        L(""),
        L("int n = N;", "start"),
        L("int W[N][N] = {", "start"),
        L(`        ${matrixLit}`, "start"),
        L("    };", "start"),
        L("int dist[N], pred[N];", "start"),
        L("int traite[N] = {0};", "start"),
        L(""),
        L("int main(void) {"),
        L("    for (int i = 0; i < n; i++) { dist[i] = INF; pred[i] = -1; }", "start"),
        L("    dist[0] = 0;", "start"),
        L("    for (int k = 0; k < n; k++) {"),
        L("        int u = -1;"),
        L("        for (int w = 0; w < n; w++)"),
        L("            if (!traite[w] && (u == -1 || dist[w] < dist[u])) u = w;", "choix"),
        L("        if (u == -1) break;"),
        L("        traite[u] = 1;"),
        L("        for (int v = 0; v < n; v++) {"),
        L("            if (!W[u][v]) continue;"),
        L("            int nd = dist[u] + W[u][v];"),
        L("            if (traite[v] || nd >= dist[v]) continue;", "ignore"),
        L("            dist[v] = nd; pred[v] = u;", "relax"),
        L("        }"),
        L("    }"),
        L('    printf("distance = %d\\n", dist[n - 1]);', "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`n = ${n}`, "start"),
        L(`adj = [${adjLit}]`, "start"),
        L("INF = 10 ** 9", "start"),
        L("dist = [INF] * n", "start"),
        L("pred = [-1] * n", "start"),
        L("traite = set()", "start"),
        L("dist[0] = 0", "start"),
        L(""),
        L("while len(traite) < n:"),
        L("    u = -1"),
        L("    for w in range(n):"),
        L("        if w not in traite and (u == -1 or dist[w] < dist[u]):", "choix"),
        L("            u = w"),
        L("    if u == -1:"),
        L("        break"),
        L("    traite.add(u)"),
        L("    for v, p in adj[u]:"),
        L("        nd = dist[u] + p"),
        L("        if v in traite or nd >= dist[v]:", "ignore"),
        L("            continue", "ignore"),
        L("        dist[v] = nd", "relax"),
        L("        pred[v] = u", "relax"),
        L(""),
        L("print('distance =', dist[n - 1])", "end"),
      ],
      Java: [
        L("public class Main {"),
        L(`    static int n = ${n};`, "start"),
        L("    static final int INF = 9999;", "start"),
        L("    static int[][] W = {", "start"),
        L(`        ${matrixLit}`, "start"),
        L("    };", "start"),
        L("    static int[] dist = new int[n];", "start"),
        L("    static int[] pred = new int[n];", "start"),
        L("    static boolean[] traite = new boolean[n];", "start"),
        L(""),
        L('    public static void main(String[] args) {'),
        L("        for (int i = 0; i < n; i++) { dist[i] = INF; pred[i] = -1; }", "start"),
        L("        dist[0] = 0;", "start"),
        L("        for (int k = 0; k < n; k++) {"),
        L("            int u = -1;"),
        L("            for (int w = 0; w < n; w++)"),
        L("                if (!traite[w] && (u == -1 || dist[w] < dist[u])) u = w;", "choix"),
        L("            if (u == -1) break;"),
        L("            traite[u] = true;"),
        L("            for (int v = 0; v < n; v++) {"),
        L("                if (W[u][v] == 0) continue;"),
        L("                int nd = dist[u] + W[u][v];"),
        L("                if (traite[v] || nd >= dist[v]) continue;", "ignore"),
        L("                dist[v] = nd; pred[v] = u;", "relax"),
        L("            }"),
        L("        }"),
        L('        System.out.println("distance = " + dist[n - 1]);', "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L(`const n = ${n};`, "start"),
        L(`const adj: [number, number][][] = [${adjLit}];`, "start"),
        L("const dist: number[] = new Array(n).fill(Infinity);", "start"),
        L("const pred: number[] = new Array(n).fill(-1);", "start"),
        L("const traite = new Set<number>();", "start"),
        L("dist[0] = 0;", "start"),
        L(""),
        L("while (traite.size < n) {"),
        L("  let u = -1;"),
        L("  for (let w = 0; w < n; w++) {"),
        L("    if (!traite.has(w) && (u === -1 || dist[w] < dist[u])) u = w;", "choix"),
        L("  }"),
        L("  if (u === -1) break;"),
        L("  traite.add(u);"),
        L("  for (const [v, p] of adj[u]) {"),
        L("    const nd = dist[u] + p;"),
        L("    if (traite.has(v) || nd >= dist[v]) continue;", "ignore"),
        L("    dist[v] = nd;", "relax"),
        L("    pred[v] = u;", "relax"),
        L("  }"),
        L("}"),
        L(""),
        L("console.log('distance =', dist[n - 1]);", "end"),
      ],
      JavaScript: [
        L(`const n = ${n};`, "start"),
        L(`const adj = [${adjLit}];`, "start"),
        L("const dist = new Array(n).fill(Infinity);", "start"),
        L("const pred = new Array(n).fill(-1);", "start"),
        L("const traite = new Set();", "start"),
        L("dist[0] = 0;", "start"),
        L(""),
        L("while (traite.size < n) {"),
        L("  let u = -1;"),
        L("  for (let w = 0; w < n; w++) {"),
        L("    if (!traite.has(w) && (u === -1 || dist[w] < dist[u])) u = w;", "choix"),
        L("  }"),
        L("  if (u === -1) break;"),
        L("  traite.add(u);"),
        L("  for (const [v, p] of adj[u]) {"),
        L("    const nd = dist[u] + p;"),
        L("    if (traite.has(v) || nd >= dist[v]) continue;", "ignore"),
        L("    dist[v] = nd;", "relax"),
        L("    pred[v] = u;", "relax"),
        L("  }"),
        L("}"),
        L(""),
        L("console.log('distance =', dist[n - 1]);", "end"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "assignments"],
  inputHint: "Arêtes pondérées",
};
