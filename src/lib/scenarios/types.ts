import type { Frame } from "@/lib/simulation/types";

/** Une ligne de code : les ancres relient l'image de simulation à sa ligne active. */
export interface CodeLine {
  text: string;
  keys?: string[];
}

/** Raccourci : L('texte', 'ancre1', 'ancre2') */
export const L = (text: string, ...keys: string[]): CodeLine => ({
  text,
  keys: keys.length > 0 ? keys : undefined,
});

export type CategoryId =
  | "variables"
  | "conditions"
  | "logique"
  | "boucles"
  | "procedures"
  | "fonctions"
  | "recursivite"
  | "pointeurs"
  | "tableaux"
  | "matrices"
  | "chaines"
  | "enregistrements"
  | "listes"
  | "piles"
  | "arbres"
  | "tri"
  | "recherche"
  | "graphes"
  | "diviser";

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  href: string;
  tagline: string;
  description: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "variables",
    label: "Variables",
    href: "/lecons/comprendre-une-variable",
    tagline: "Mémoriser une donnée",
    description:
      "Déclarer, initialiser et modifier des variables, puis évaluer une expression étape par étape.",
  },
  {
    id: "conditions",
    label: "Conditions",
    href: "/lecons/structure-if",
    tagline: "Décider entre les chemins",
    description:
      "Évaluer une condition puis exécuter le bon bloc : si, si...sinon et enchaînement else if.",
  },
  {
    id: "logique",
    label: "Expressions logiques",
    href: "/lecons/et-logique",
    tagline: "Combiner du vrai et du faux",
    description:
      "Évaluer les opérateurs ET, OU et la négation sur des valeurs booléennes, avec court-circuit, priorité d'évaluation et résultat affiché étape par étape.",
  },
  {
    id: "boucles",
    label: "Boucles",
    href: "/lecons/boucle-pour",
    tagline: "Répéter des instructions",
    description:
      "Boucles pour, tant que et faire...tant que : compteurs, conditions d'arrêt et sorties affichées pas à pas.",
  },
  {
    id: "procedures",
    label: "Procédures",
    href: "/lecons/definition-procedure",
    tagline: "Découper en blocs réutilisables",
    description:
      "Déclarer une procédure, transmettre des paramètres et l'appeler plusieurs fois pour réutiliser le même bloc d'instructions.",
  },
  {
    id: "fonctions",
    label: "Fonctions",
    href: "/lecons/definition-fonction",
    tagline: "Calculer et renvoyer une valeur",
    description:
      "Définir une fonction avec sa valeur de retour, appeler et réutiliser le résultat, puis différencier procédure et fonction.",
  },
  {
    id: "recursivite",
    label: "Récursivité",
    href: "/lecons/appel-recursif",
    tagline: "Une fonction qui s'appelle elle-même",
    description:
      "Comprendre l'appel récursif, dérouler la pile d'appels (empilement puis dépilement) et poser un cas de base pour arrêter la récursion.",
  },
  {
    id: "pointeurs",
    label: "Pointeurs",
    href: "/lecons/comprendre-un-pointeur",
    tagline: "Travailler avec des adresses",
    description:
      "Comprendre qu'un pointeur stocke une adresse, lire et écrire à travers lui, puis échanger deux valeurs par passage par référence.",
  },
  {
    id: "tableaux",
    label: "Tableaux",
    href: "/lecons/parcourir-un-tableau",
    tagline: "Stocker une liste de valeurs",
    description:
      "Créer, parcourir, insérer et supprimer des éléments, puis trier et rechercher dans un tableau avec des indices clairs.",
  },
  {
    id: "matrices",
    label: "Matrices",
    href: "/lecons/parcourir-une-matrice",
    tagline: "Des tableaux à deux dimensions",
    description:
      "Parcourir une grille, trier ses lignes, insérer ou supprimer une valeur, calculer une somme, une transposée ou un produit, puis rechercher (séquentielle ou dichotomique) dans les lignes triées.",
  },
  {
    id: "chaines",
    label: "Chaînes",
    href: "/lecons/manipuler-une-chaine",
    tagline: "Traiter du texte",
    description:
      "Parcourir, comparer, concaténer, rechercher et inverser des caractères.",
  },
  {
    id: "enregistrements",
    label: "Enregistrements",
    href: "/lecons/declarer-un-enregistrement",
    tagline: "Regrouper des données hétérogènes",
    description:
      "Déclarer un type avec plusieurs champs, lire et modifier un champ, puis parcourir un tableau d'enregistrements.",
  },
  {
    id: "listes",
    label: "Listes chaînées",
    href: "/lecons/parcourir-une-liste-chainee",
    tagline: "Relier des nœuds en mémoire",
    description:
      "Parcourir une liste chaînée de nœuds, insérer un élément à une position donnée, puis travailler avec une liste doublement chaînée (sens direct et indirect, suppression avec mise à jour des deux pointeurs).",
  },
  {
    id: "piles",
    label: "Piles et files",
    href: "/lecons/empiler-et-depiler",
    tagline: "LIFO et FIFO",
    description:
      "Empiler et dépiler une pile (dernier arrivé, premier sorti), enfiler et défiler une file (premier arrivé, premier sorti), puis appliquer la pile pour inverser une chaîne de caractères.",
  },
  {
    id: "arbres",
    label: "Arbres binaires",
    href: "/lecons/parcourir-un-arbre-binaire",
    tagline: "Des données qui se ramifient",
    description:
      "Parcours infixe d'un arbre binaire, recherche dans un arbre binaire de recherche, puis insertion d'une valeur à la bonne place (avec gestion des doublons).",
  },
  {
    id: "tri",
    label: "Tri",
    href: "/lecons/tri-a-bulles",
    tagline: "Remettre dans l'ordre",
    description:
      "Tri à bulles, tri par sélection et tri par insertion, avec compteurs et échanges animés.",
  },
  {
    id: "recherche",
    label: "Recherche",
    href: "/lecons/recherche-sequentielle",
    tagline: "Trouver une valeur",
    description:
      "Recherche séquentielle et recherche dichotomique avec les limites gauche, milieu et droite.",
  },
  {
    id: "graphes",
    label: "Graphes",
    href: "/lecons/representer-un-graphe",
    tagline: "Des nœuds reliés par des arêtes",
    description:
      "Représenter un graphe (matrice et listes d'adjacence), le parcourir en largeur ou en profondeur, puis trouver le plus court chemin avec l'algorithme de Dijkstra.",
  },
  {
    id: "diviser",
    label: "Diviser pour régner",
    href: "/lecons/tri-fusion",
    tagline: "Scinder le problème en sous-problèmes",
    description:
      "Trier par fusion et par rapide en scindant le tableau en deux moitiés, puis calculer une puissance rapidement en divisant l'exposant par deux à chaque étape.",
  },
];

export const categoryLabel = (id: CategoryId): string =>
  CATEGORIES.find((c) => c.id === id)?.label ?? id;

export type CodeLang =
  | "Pseudocode"
  | "C"
  | "Python"
  | "Java"
  | "TypeScript"
  | "JavaScript";

export const CODE_LANGS: CodeLang[] = [
  "Pseudocode",
  "C",
  "Python",
  "Java",
  "TypeScript",
  "JavaScript",
];

export interface FieldDef {
  key: string;
  label: string;
  kind: "text" | "select";
  placeholder?: string;
  help?: string;
  options?: { value: string; label: string }[];
}

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: string[] };

export interface Scenario<TInput = unknown> {
  /** identifiant = slug de la route /lecons/[slug] */
  id: string;
  /** numéro de la leçon affiché sur les cartes */
  lesson: number;
  title: string;
  category: CategoryId;
  /** objectif de l'algorithme (onglet Explication) */
  objective: string;
  /** champs de l'éditeur de données */
  fields: FieldDef[];
  /** valeurs d'exemple restaurées par le bouton « Exemple » */
  defaults: Record<string, string>;
  /** valide les champs bruts et produit l'entrée typée */
  validate: (raw: Record<string, string>) => ParseResult<TInput>;
  /** produit la suite complète d'images de simulation */
  generate: (input: TInput) => Frame[];
  /** code dans les langages proposés (généré à partir des données saisies) */
  code: (input: TInput) => Record<CodeLang, CodeLine[]>;
  /** compteurs affichés sous la simulation */
  counters: CounterKeyShown[];
  /** libellé court de la donnée principale éditée */
  inputHint?: string;
}

/**
 * Partie sérialisable d'une simulation : tout sauf les trois fonctions
 * (`validate`, `generate`, `code`), qui ne peuvent pas traverser la
 * frontière serveur → client.
 */
export type ScenarioData = Omit<Scenario, "validate" | "generate" | "code">;

/**
 * État complet transmis par la page de leçon au client.
 *
 * Le serveur calcule les images et le code pour les valeurs d'exemple afin
 * que la simulation soit déjà rendue dans le HTML : aucun écran de
 * chargement, aucune attente du JavaScript pour voir la première étape.
 * Le client charge ensuite le module de la simulation en arrière-plan pour
 * activer la validation et la régénération après édition des données.
 */
export interface InitialSimulation {
  data: ScenarioData;
  frames: Frame[];
  code: Record<CodeLang, CodeLine[]>;
}

export type CounterKeyShown =
  | "iterations"
  | "comparisons"
  | "swaps"
  | "assignments"
  | "reads";

export interface Lesson {
  lesson: number;
  id: string;
  title: string;
  category: CategoryId;
  objective: string;
}
