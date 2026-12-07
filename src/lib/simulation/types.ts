export type Speed = "lente" | "normale" | "rapide";

export const SPEED_DELAY: Record<Speed, number> = {
  lente: 1500,
  normale: 850,
  rapide: 380,
};

export type CounterKey =
  | "iterations"
  | "comparisons"
  | "swaps"
  | "assignments"
  | "reads";

export interface Counters {
  iterations: number;
  comparisons: number;
  swaps: number;
  assignments: number;
  reads: number;
}

export const COUNTER_LABELS: Record<CounterKey, string> = {
  iterations: "Itérations",
  comparisons: "Comparaisons",
  swaps: "Échanges",
  assignments: "Affectations",
  reads: "Lectures",
};

export const emptyCounters = (): Counters => ({
  iterations: 0,
  comparisons: 0,
  swaps: 0,
  assignments: 0,
  reads: 0,
});

/** Métadonnée commune à chaque image de la simulation. */
export interface FrameBase {
  /** ancre sémantique : donne la ligne active dans chaque langage de code */
  anchor: string;
  /** phrase courte expliquant l'étape en cours (onglet Explication) */
  explain: string;
  /** compteurs figés à cet instant */
  counters: Counters;
  /** sorties cumulées (ecrire(...)) */
  output: string[];
}

export interface VarCard {
  name: string;
  type: string;
  /** nombre, booléen (expressions logiques) ou null tant que non initialisée */
  value: number | boolean | null;
  initialized: boolean;
}

/**
 * Texte affiché pour la valeur d'une variable.
 *
 * Un réel entier garde sa virgule (`5` s'affiche `5.0`) afin que la lecture
 * de la carte rappelle toujours le type de la variable ; un booléen s'affiche
 * en toutes lettres (`VRAI` / `FAUX`).
 */
export function varValueText(v: VarCard): string {
  if (v.value === null) return "∅";
  if (typeof v.value === "boolean") return v.value ? "VRAI" : "FAUX";
  if (v.type === "réel" && Number.isInteger(v.value)) return `${v.value}.0`;
  return String(v.value);
}

export interface ExprToken {
  text: string;
  role: "operand" | "operator";
  value?: string;
  state?: "idle" | "active" | "done";
}

export interface ExprState {
  tokens: ExprToken[];
  sub?: string | null;
  note?: string | null;
}

export interface VariablesFrame extends FrameBase {
  kind: "variables";
  vars: VarCard[];
  change?: { name: string; from: string; to: string } | null;
  expr?: ExprState | null;
}

export interface AuxVar {
  name: string;
  value: string | null;
}

export interface CellsFrame extends FrameBase {
  kind: "cells";
  values: number[];
  display: "cells" | "bars";
  ascending?: boolean;
  active: number | null;
  compared: [number, number] | null;
  swapped: [number, number] | null;
  visited: number[];
  sorted: number[];
  discarded: number[];
  target: number | null;
  bounds: { left: number; mid: number | null; right: number } | null;
  found: number | null;
  status: "run" | "found" | "notfound" | "done";
  aux: AuxVar[];
}

/** Deux cellules d'une matrice : [[ligne, colonne], [ligne, colonne]] */
export type CellPair = [[number, number], [number, number]];

export interface MatrixFrame extends FrameBase {
  kind: "matrix";
  rows: number;
  cols: number;
  values: number[][];
  active: [number, number] | null;
  /** deux cellules en cours de comparaison (tri) */
  compared?: CellPair | null;
  /** deux cellules en cours d'échange (tri) */
  swapped?: CellPair | null;
  /** cellules déjà en place ("i,j") */
  sorted?: string[];
  visited: string[];
  aux: AuxVar[];
  status: "run" | "done" | "found" | "notfound";
}

export interface StringFrame extends FrameBase {
  kind: "string";
  chars: string[];
  index: number | null;
  visited: number[];
  aux: AuxVar[];
  /** résultats calculés au fil de l'étape (concaténation, inversion, …) */
  results: { label: string; value: string }[];
  status: "run" | "done";
}

/** Champ d'un enregistrement : nom, type déclaré et valeur courante. */
export interface RecordField {
  name: string;
  type: string;
  value: string | number | null;
  initialized: boolean;
}

/** Une instance d'enregistrement (ex. « e » ou « T[0] »). */
export interface RecordInstance {
  name: string;
  fields: RecordField[];
}

export interface RecordFrame extends FrameBase {
  kind: "record";
  /** type déclaré (ex. « Etudiant ») */
  typeName: string;
  /** au moins une instance ; plusieurs pour un tableau d'enregistrements */
  instances: RecordInstance[];
  /** instance en cours (lecture/écriture) */
  activeInstance: number | null;
  /** nom du champ en cours de lecture/écriture */
  activeField: string | null;
  /** dernier champ modifié (badge avant → après) */
  change?: { instance: number; field: string; from: string; to: string } | null;
  aux: AuxVar[];
}

/** Nœud d'une liste chaînée : une valeur + ses pointeurs vers d'autres nœuds. */
export interface LinkedNode {
  /** valeur mémorisée dans le nœud */
  value: number;
  /** emplacement du nœud suivant (∅ = null) */
  next: number | null;
  /** emplacement du nœud précédent (∅ = null ; non utilisé si liste simple) */
  prev: number | null;
}

export interface LinkedFrame extends FrameBase {
  kind: "linked";
  /** true = liste doublement chaînée (pointeur « préc. » en plus de « suiv. ») */
  doubly: boolean;
  /** emplacement de la tête de liste (∅ = liste vide) */
  head: number | null;
  /** tous les nœuds en mémoire, dans l'ordre de leurs emplacements */
  nodes: LinkedNode[];
  /** nœud courant pendant le parcours (∅ = hors liste) */
  active: number | null;
  /** emplacements déjà visités (petit ✓ sur le nœud) */
  visited: number[];
  /** dernier pointeur ou valeur modifié (badge avant → après) */
  change?: {
    node: number;
    link: "valeur" | "préc." | "suiv.";
    from: string;
    to: string;
  } | null;
  /** nœuds détachés de la liste mais encore en mémoire (supprimés) */
  detached: number[];
  status: "run" | "found" | "notfound" | "done";
  aux: AuxVar[];
}

/** Une case de pile ou de file : la valeur stockée (∅ = case vide). */
export type StackCell = number | string | null;

/** Pile (LIFO) : cases empilées, le sommet est la dernière case occupée. */
export interface StackFrame extends FrameBase {
  kind: "stack";
  /** cases de la pile (index 0 = bas de la pile) */
  cells: StackCell[];
  /** index du sommet (-1 = pile vide) */
  top: number;
  /** case en cours (empilement / dépilement) */
  active: number | null;
  /** dernière opération (badge avant → après) */
  change?: { index: number; op: "empiler" | "dépiler"; value: string } | null;
  status: "run" | "done";
  aux: AuxVar[];
}

/** File (FIFO) : on écrit côté queue et on lit côté tête. */
export interface QueueFrame extends FrameBase {
  kind: "queue";
  /** cases de la file (index 0 = côté lecture / tête) */
  cells: StackCell[];
  /** index de la prochaine lecture (défilement) */
  head: number;
  /** index de la dernière écriture (-1 = file vide) */
  tail: number;
  /** case en cours (enfilage / défilage) */
  active: number | null;
  /** dernière opération (badge avant → après) */
  change?: { index: number; op: "enfiler" | "défiler"; value: string } | null;
  status: "run" | "done";
  aux: AuxVar[];
}

/** Nœud d'un arbre binaire : une valeur + au plus deux enfants. */
export interface TreeNode {
  value: number;
  left: number | null;
  right: number | null;
}

export interface TreeFrame extends FrameBase {
  kind: "tree";
  /** emplacement de la racine (∅ = arbre vide) */
  root: number | null;
  /** tous les nœuds, indexés par emplacement */
  nodes: TreeNode[];
  /** nœud courant pendant la descente (∅ = hors arbre) */
  active: number | null;
  /** emplacements déjà traités (✓ sur le nœud) */
  visited: number[];
  /** dernier enfant ou valeur lié (badge avant → après) */
  change?: {
    node: number;
    link: "valeur" | "gauche" | "droite";
    from: string;
    to: string;
  } | null;
  status: "run" | "found" | "notfound" | "done";
  aux: AuxVar[];
}

/** Arête d'un graphe non orienté : deux extrémités + poids éventuel. */
export interface GraphEdge {
  /** première extrémité (index de nœud) */
  u: number;
  /** seconde extrémité */
  v: number;
  /** poids de l'arête (∅ = arête non pondérée) */
  weight: number | null;
}

export interface GraphFrame extends FrameBase {
  kind: "graph";
  /** nombre de nœuds (indices 0..n-1) */
  n: number;
  /** arêtes présentes (croissent au fil des étapes pour la représentation) */
  edges: GraphEdge[];
  /** nœud courant (∅ = hors graphe) */
  active: number | null;
  /** nœuds déjà visités */
  visited: number[];
  /** file (BFS) ou pile (DFS) : nœuds en attente */
  queue: number[];
  /** distances de Dijkstra (∅ = ∞) ; null si non utilisé */
  dist: (number | null)[] | null;
  /** arêtes mises en évidence (arbre de parcours, chemin final) */
  marked: [number, number][];
  /** nœuds du plus court chemin source → cible (null si non utilisé) */
  path: number[] | null;
  /** dernier changement (badge avant → après) */
  change?: { label: string; from: string; to: string } | null;
  status: "run" | "found" | "notfound" | "done";
  aux: AuxVar[];
}

export type Frame =
  | VariablesFrame
  | CellsFrame
  | MatrixFrame
  | StringFrame
  | RecordFrame
  | LinkedFrame
  | StackFrame
  | QueueFrame
  | TreeFrame
  | GraphFrame;
export type FrameKind = Frame["kind"];
