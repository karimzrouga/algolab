import { parseNumber, parseNumberList } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type {
  AuxVar,
  LinkedFrame,
  LinkedNode,
} from "@/lib/simulation/types";
import { L, type Scenario } from "./types";

const pair = (name: string, value: string | number): AuxVar => ({
  name,
  value: String(value),
});

/** Liste simple : chaque nœud pointe vers le suivant, le dernier vers ∅. */
const simpleChain = (values: number[]): LinkedNode[] =>
  values.map((v, i) => ({
    value: v,
    next: i + 1 < values.length ? i + 1 : null,
    prev: null,
  }));

/** Liste double : en plus, chaque nœud pointe vers son précédent (∅ en tête). */
const doubleChain = (values: number[]): LinkedNode[] =>
  values.map((v, i) => ({
    value: v,
    next: i + 1 < values.length ? i + 1 : null,
    prev: i > 0 ? i - 1 : null,
  }));

/** État mutable de la simulation ; `snap` le copie en image immuable. */
const createState = (
  doubly: boolean,
  nodes: LinkedNode[],
  head: number | null,
) => ({
  doubly,
  nodes,
  head,
  active: null as number | null,
  visited: [] as number[],
  change: null as LinkedFrame["change"],
  detached: [] as number[],
  status: "run" as LinkedFrame["status"],
  aux: [] as AuxVar[],
});

type ListState = ReturnType<typeof createState>;

const snap = (st: ListState): FrameContent<LinkedFrame> => ({
  doubly: st.doubly,
  head: st.head,
  nodes: st.nodes.map((n) => ({ ...n })),
  active: st.active,
  visited: [...st.visited],
  change: st.change ? { ...st.change } : null,
  detached: [...st.detached],
  status: st.status,
  aux: st.aux.map((a) => ({ ...a })),
});

/** Texte complet de la liste, de la tête jusqu'à ∅. */
const chainText = (nodes: LinkedNode[], head: number | null): string => {
  const parts: string[] = [];
  let cur = head;
  let guard = 0;
  while (cur !== null && guard <= nodes.length) {
    parts.push(String(nodes[cur].value));
    cur = nodes[cur].next;
    guard++;
  }
  return parts.length > 0 ? `${parts.join(" → ")} → ∅` : "∅";
};

const valeursField = {
  key: "valeurs",
  label: "Valeurs de la liste (séparées par des virgules)",
  kind: "text" as const,
  placeholder: "10, 4, 18, 2",
  help: "2 à 8 entiers (de -99 à 999), stockés dans l'ordre saisi.",
};

const parseValeurs = (raw: string, minCount = 2) =>
  parseNumberList(raw, {
    label: "les valeurs de la liste",
    integers: true,
    min: -99,
    max: 999,
    minCount,
    maxCount: 8,
  });

/* ------------------------------------------------------------------ */
/* 50. Parcourir une liste chaînée                                     */
/* ------------------------------------------------------------------ */

interface ParcourirInput {
  valeurs: number[];
  cible: number;
}

export const parcourirUneListe: Scenario<ParcourirInput> = {
  id: "parcourir-une-liste-chainee",
  lesson: 50,
  title: "Parcourir une liste chaînée",
  category: "listes",
  objective:
    "Une liste chaînée relie des nœuds par des pointeurs. On part de la tête, on compare la valeur du nœud courant à la cible, puis on suit le pointeur suivant jusqu'à trouver la valeur ou atteindre ∅ (fin de liste).",
  fields: [
    valeursField,
    {
      key: "cible",
      label: "Valeur recherchée",
      kind: "text",
      placeholder: "18",
      help: "Entier de -99 à 999, présent ou absent dans la liste.",
    },
  ],
  defaults: { valeurs: "10, 4, 18, 2", cible: "18" },
  validate(raw) {
    const valeurs = parseValeurs(raw.valeurs ?? "");
    if (!valeurs.ok) return valeurs;
    const cible = parseNumber(raw.cible ?? "", {
      label: "la valeur recherchée",
      integers: true,
      min: -99,
      max: 999,
    });
    if (!cible.ok) return cible;
    return { ok: true, value: { valeurs: valeurs.value, cible: cible.value } };
  },
  generate(input) {
    const r = recorder<LinkedFrame>("linked");
    const { valeurs, cible } = input;
    const n = valeurs.length;
    const st = createState(false, simpleChain(valeurs), 0);

    for (let i = 0; i < n; i++) {
      st.active = i;
      st.change = { node: i, link: "valeur", from: "∅", to: String(valeurs[i]) };
      st.aux = [pair("tête", "#0")];
      r.push(
        "create",
        `Création de l'emplacement #${i} : valeur ← ${valeurs[i]}, suivant ← ${i + 1 < n ? `#${i + 1}` : "∅"}.`,
        snap(st),
      );
      r.bump("assignments");
    }
    st.change = null;
    st.active = 0;
    st.aux = [pair("courant", "#0"), pair("cible", cible)];
    r.push("start", "courant ← tête : la recherche commence au nœud #0.", snap(st));

    let courant: number | null = 0;
    while (courant !== null) {
      const v = st.nodes[courant].value;
      st.active = courant;
      if (!st.visited.includes(courant)) st.visited.push(courant);
      st.aux = [
        pair("courant", `#${courant}`),
        pair("valeur", v),
        pair("cible", cible),
      ];
      r.push(
        "test",
        `Nœud #${courant} : valeur = ${v} ; on compare avec cible = ${cible}.`,
        snap(st),
      );
      r.bump("reads");
      r.bump("comparisons");

      if (v === cible) {
        st.status = "found";
        st.aux = [pair("courant", `#${courant}`), pair("cible", cible)];
        r.push(
          "found",
          `✓ ${v} = ${cible} : la valeur est stockée au nœud #${courant}.`,
          snap(st),
        );
        r.print(`valeur ${cible} trouvée au nœud #${courant}`);
        r.push(
          "end",
          `Terminé : le parcours s'arrête au nœud #${courant}, le reste de la liste n'est pas lu.`,
          snap(st),
        );
        return r.frames;
      }

      const suivant: number | null = st.nodes[courant].next;
      courant = suivant;
      st.active = suivant;
      st.aux =
        suivant === null
          ? [pair("courant", "∅"), pair("cible", cible)]
          : [pair("courant", `#${suivant}`), pair("cible", cible)];
      r.push(
        "next",
        suivant === null
          ? "suivant = ∅ : on sort de la liste, la valeur demandée n'existe pas."
          : `valeur ≠ ${cible} : on suit le pointeur suivant vers #${suivant}.`,
        snap(st),
      );
      r.bump("iterations");
    }

    st.status = "notfound";
    st.active = null;
    st.aux = [pair("courant", "∅"), pair("cible", cible)];
    r.push(
      "absent",
      `∅ atteint : aucun nœud de la liste ne contient ${cible}.`,
      snap(st),
    );
    r.print(`valeur ${cible} absente de la liste`);
    r.push(
      "end",
      `Terminé : les ${n} nœuds ont été parcourus, la valeur ${cible} est absente.`,
      snap(st),
    );
    return r.frames;
  },
  code(input) {
    const { valeurs, cible } = input;
    const n = valeurs.length;
    const suivantDe = (i: number): string =>
      i + 1 < n ? String(i + 1) : "VIDE";
    const suivantPy = (i: number): string =>
      i + 1 < n ? String(i + 1) : "None";
    const suivantPseudo = (i: number): string =>
      i + 1 < n ? String(i + 1) : "∅";
    return {
      Pseudocode: [
        L("Début"),
        L("type Noeud :", "create"),
        L("  valeur : entier", "create"),
        L("  suivant : entier   // emplacement du suivant, ∅ = -1", "create"),
        L("fin type", "create"),
        ...valeurs.map((v, i) =>
          L(`T[${i}].valeur ← ${v} ; T[${i}].suivant ← ${suivantPseudo(i)}`, "create"),
        ),
        L("tête ← 0", "create"),
        L(`cible ← ${cible}`),
        L("courant ← tête", "start"),
        L("tant que (courant ≠ ∅ et valeur(courant) ≠ cible) faire", "test"),
        L("  courant ← suivant(courant)", "next"),
        L("fin tant que", "next"),
        L("si courant = ∅ alors", "absent"),
        L('  ecrire("valeur absente")', "absent"),
        L("sinon", "found"),
        L('  ecrire("valeur trouvée")', "found"),
        L("fin si", "found"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("#define VIDE -1   /* -1 = ∅ */"),
        L(""),
        L("typedef struct {"),
        L("    int valeur;"),
        L("    int suivant;   /* emplacement du suivant */"),
        L("} Noeud;"),
        L(""),
        L("int main(void) {"),
        L(`    Noeud T[${n}];`, "create"),
        ...valeurs.map((v, i) =>
          L(`    T[${i}] = (Noeud){${v}, ${suivantDe(i)}};`, "create"),
        ),
        L("    int tete = 0;", "create"),
        L(`    int cible = ${cible};`),
        L("    int courant = tete;", "start"),
        L("    while (courant != VIDE && T[courant].valeur != cible) {", "test"),
        L("        courant = T[courant].suivant;", "next"),
        L("    }", "next"),
        L("    if (courant == VIDE) {", "absent"),
        L('        printf("valeur absente\\n");', "absent"),
        L("    } else {", "found"),
        L('        printf("valeur trouvée\\n");', "found"),
        L("    }", "found"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("# -1/None = ∅ : emplacement du nœud suivant"),
        L("class Noeud:"),
        L("    def __init__(self, valeur, suivant):"),
        L("        self.valeur = valeur"),
        L("        self.suivant = suivant"),
        L(""),
        L(`T = [None] * ${n}`, "create"),
        ...valeurs.map((v, i) =>
          L(`T[${i}] = Noeud(${v}, ${suivantPy(i)})`, "create"),
        ),
        L("tete = 0", "create"),
        L(`cible = ${cible}`),
        L("courant = tete", "start"),
        L("while courant is not None and T[courant].valeur != cible:", "test"),
        L("    courant = T[courant].suivant", "next"),
        L("if courant is None:", "absent"),
        L("    print('valeur absente')", "absent", "end"),
        L("else:", "found"),
        L("    print('valeur trouvée')", "found", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static final int VIDE = -1;"),
        L("    static class Noeud {"),
        L("        int valeur;"),
        L("        int suivant;"),
        L("        Noeud(int valeur, int suivant) {"),
        L("            this.valeur = valeur;"),
        L("            this.suivant = suivant;"),
        L("        }"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        Noeud[] T = new Noeud[${n}];`, "create"),
        ...valeurs.map((v, i) =>
          L(`        T[${i}] = new Noeud(${v}, ${suivantDe(i)});`, "create"),
        ),
        L("        int tete = 0;", "create"),
        L(`        int cible = ${cible};`),
        L("        int courant = tete;", "start"),
        L("        while (courant != VIDE && T[courant].valeur != cible) {", "test"),
        L("            courant = T[courant].suivant;", "next"),
        L("        }", "next"),
        L("        if (courant == VIDE) {", "absent"),
        L('            System.out.println("valeur absente");', "absent", "end"),
        L("        } else {", "found"),
        L('            System.out.println("valeur trouvée");', "found", "end"),
        L("        }", "found"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("// -1 = ∅ : emplacement du nœud suivant"),
        L("interface Noeud { valeur: number; suivant: number }"),
        L(
          `const T: Noeud[] = Array.from({ length: ${n} }, () => ({ valeur: -1, suivant: -1 }));`,
          "create",
        ),
        ...valeurs.map((v, i) =>
          L(`T[${i}] = { valeur: ${v}, suivant: ${i + 1 < n ? i + 1 : -1} };`, "create"),
        ),
        L("const tete = 0;", "create"),
        L(`const cible = ${cible};`),
        L("let courant = tete;", "start"),
        L("while (courant !== -1 && T[courant].valeur !== cible) {", "test"),
        L("  courant = T[courant].suivant;", "next"),
        L("}", "next"),
        L("if (courant === -1) {", "absent"),
        L('  console.log("valeur absente");', "absent", "end"),
        L("} else {", "found"),
        L('  console.log("valeur trouvée");', "found", "end"),
        L("}", "found"),
      ],
      JavaScript: [
        L("// -1 = ∅ : emplacement du nœud suivant"),
        L(
          `const T = Array.from({ length: ${n} }, () => ({ valeur: -1, suivant: -1 }));`,
          "create",
        ),
        ...valeurs.map((v, i) =>
          L(`T[${i}] = { valeur: ${v}, suivant: ${i + 1 < n ? i + 1 : -1} };`, "create"),
        ),
        L("const tete = 0;", "create"),
        L(`const cible = ${cible};`),
        L("let courant = tete;", "start"),
        L("while (courant !== -1 && T[courant].valeur !== cible) {", "test"),
        L("  courant = T[courant].suivant;", "next"),
        L("}", "next"),
        L("if (courant === -1) {", "absent"),
        L('  console.log("valeur absente");', "absent", "end"),
        L("} else {", "found"),
        L('  console.log("valeur trouvée");', "found", "end"),
        L("}", "found"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "reads"],
  inputHint: "les valeurs de la liste et la cible",
};

/* ------------------------------------------------------------------ */
/* 51. Insérer dans une liste chaînée                                  */
/* ------------------------------------------------------------------ */

interface InsererInput {
  valeurs: number[];
  position: number;
  valeur: number;
}

export const insererUneListe: Scenario<InsererInput> = {
  id: "inserer-dans-une-liste-chainee",
  lesson: 51,
  title: "Insérer dans une liste chaînée",
  category: "listes",
  objective:
    "Insérer un nouveau nœud en position k : on avance jusqu'au prédécesseur, on crée le nœud dans un emplacement libre, puis on recoud les pointeurs (nouveau.suivant ← courant et précédent.suivant ← nouveau).",
  fields: [
    valeursField,
    {
      key: "position",
      label: "Position d'insertion (0 à N)",
      kind: "text",
      placeholder: "1",
      help: "0 = en tête, N = en fin de liste (N = nombre de valeurs).",
    },
    {
      key: "valeur",
      label: "Valeur à insérer",
      kind: "text",
      placeholder: "7",
      help: "Entier de -99 à 999 placé dans le nouveau nœud.",
    },
  ],
  defaults: { valeurs: "10, 4, 18", position: "1", valeur: "7" },
  validate(raw) {
    const valeurs = parseValeurs(raw.valeurs ?? "");
    if (!valeurs.ok) return valeurs;
    const position = parseNumber(raw.position ?? "", {
      label: "la position d'insertion",
      integers: true,
      min: 0,
      max: valeurs.value.length,
    });
    if (!position.ok) return position;
    const valeur = parseNumber(raw.valeur ?? "", {
      label: "la valeur à insérer",
      integers: true,
      min: -99,
      max: 999,
    });
    if (!valeur.ok) return valeur;
    return {
      ok: true,
      value: { valeurs: valeurs.value, position: position.value, valeur: valeur.value },
    };
  },
  generate(input) {
    const r = recorder<LinkedFrame>("linked");
    const { valeurs, position, valeur } = input;
    const n = valeurs.length;
    const st = createState(false, simpleChain(valeurs), 0);

    for (let i = 0; i < n; i++) {
      st.active = i;
      st.change = { node: i, link: "valeur", from: "∅", to: String(valeurs[i]) };
      st.aux = [pair("tête", "#0")];
      r.push(
        "create",
        `Création de l'emplacement #${i} : valeur ← ${valeurs[i]}, suivant ← ${i + 1 < n ? `#${i + 1}` : "∅"}.`,
        snap(st),
      );
      r.bump("assignments");
    }
    st.change = null;

    st.active = 0;
    st.aux = [
      pair("position", position),
      pair("précédent", "∅"),
      pair("courant", "#0"),
    ];
    r.push(
      "start",
      `Objectif : avancer ${position} fois depuis la tête (précédent ← ∅, courant ← tête).`,
      snap(st),
    );

    let precedent: number | null = null;
    let courant: number | null = 0;
    let k = 0;
    while (k < position && courant !== null) {
      const suivant: number | null = st.nodes[courant].next;
      st.active = courant;
      if (!st.visited.includes(courant)) st.visited.push(courant);
      st.aux = [
        pair("précédent", precedent === null ? "∅" : `#${precedent}`),
        pair("courant", `#${courant}`),
        pair("k", `${k + 1}/${position}`),
      ];
      r.push(
        "avance",
        `Étape ${k + 1}/${position} : précédent ← #${courant}, courant ← ${suivant === null ? "∅" : `#${suivant}`}.`,
        snap(st),
      );
      r.bump("iterations");
      precedent = courant;
      courant = suivant;
      k++;
    }

    const nid = n;
    st.nodes.push({ value: valeur, next: null, prev: null });
    st.active = nid;
    st.change = { node: nid, link: "valeur", from: "∅", to: String(valeur) };
    st.aux = [pair("emplacement", `#${nid}`), pair("valeur", valeur)];
    r.push(
      "alloc",
      `L'emplacement libre #${nid} devient un nœud : valeur ← ${valeur}.`,
      snap(st),
    );
    r.bump("assignments");

    st.nodes[nid].next = courant;
    st.change =
      courant === null
        ? null
        : { node: nid, link: "suiv.", from: "∅", to: `#${courant}` };
    st.aux = [
      pair("nouveau", `#${nid}`),
      pair("suivant", courant === null ? "∅" : `#${courant}`),
    ];
    r.push(
      "link",
      `nouveau.suivant ← ${courant === null ? "∅" : `#${courant}`} : le nœud inséré pointe vers la suite de la liste.`,
      snap(st),
    );
    r.bump("assignments");

    if (precedent === null) {
      st.head = nid;
      st.change = null;
      st.aux = [pair("tête", `#${nid}`), pair("position", 0)];
      r.push(
        "tete",
        `précédent = ∅ : tête ← #${nid} — le nouveau nœud devient la tête de la liste.`,
        snap(st),
      );
      r.bump("assignments");
    } else {
      const ancien = st.nodes[precedent].next;
      st.nodes[precedent].next = nid;
      st.change = {
        node: precedent,
        link: "suiv.",
        from: ancien === null ? "∅" : `#${ancien}`,
        to: `#${nid}`,
      };
      st.active = precedent;
      st.aux = [
        pair("précédent", `#${precedent}`),
        pair("nouveau", `#${nid}`),
        pair("position", position),
      ];
      r.push(
        "linkprec",
        `T[${precedent}].suivant ← #${nid} : on recoud la liste autour du nœud inséré.`,
        snap(st),
      );
      r.bump("assignments");
    }

    st.change = null;
    st.active = nid;
    st.status = "done";
    st.aux = [pair("tête", st.head === null ? "∅" : `#${st.head}`), pair("taille", n + 1)];
    r.print(`liste = ${chainText(st.nodes, st.head)}`);
    r.push(
      "end",
      `Terminé : le nœud #${nid} (${valeur}) est inséré en position ${position}.`,
      snap(st),
    );
    return r.frames;
  },
  code(input) {
    const { valeurs, position, valeur } = input;
    const n = valeurs.length;
    const nid = n;
    const suivantDe = (i: number): string =>
      i + 1 < n ? String(i + 1) : "VIDE";
    const suivantPy = (i: number): string =>
      i + 1 < n ? String(i + 1) : "None";
    const suivantPseudo = (i: number): string =>
      i + 1 < n ? String(i + 1) : "∅";
    return {
      Pseudocode: [
        L("Début"),
        L("type Noeud :", "create"),
        L("  valeur : entier", "create"),
        L("  suivant : entier   // emplacement du suivant, ∅ = -1", "create"),
        L("fin type", "create"),
        L(`T : tableau[0..${nid}] de Noeud   // #${nid} reste libre`, "create"),
        ...valeurs.map((v, i) =>
          L(`T[${i}].valeur ← ${v} ; T[${i}].suivant ← ${suivantPseudo(i)}`, "create"),
        ),
        L("tête ← 0", "create"),
        L(`position ← ${position} ; valeur ← ${valeur}`),
        L("précédent ← ∅ ; courant ← tête ; k ← 0", "start"),
        L("tant que (k < position et courant ≠ ∅) faire", "avance"),
        L("  précédent ← courant", "avance"),
        L("  courant ← suivant(courant)", "avance"),
        L("  k ← k + 1", "avance"),
        L("fin tant que", "avance"),
        L(`T[${nid}].valeur ← ${valeur}`, "alloc"),
        L(`T[${nid}].suivant ← courant`, "link"),
        L("si précédent = ∅ alors", "tete"),
        L(`  tête ← ${nid}`, "tete"),
        L("sinon", "linkprec"),
        L(`  T[précédent].suivant ← ${nid}`, "linkprec"),
        L("fin si", "linkprec"),
        L("ecrire(chaine)", "end"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("#define VIDE -1   /* -1 = ∅ */"),
        L(""),
        L("typedef struct {"),
        L("    int valeur;"),
        L("    int suivant;"),
        L("} Noeud;"),
        L(""),
        L("int main(void) {"),
        L(`    Noeud T[${nid + 1}];   /* emplacement #${nid} libre */`, "create"),
        ...valeurs.map((v, i) =>
          L(`    T[${i}] = (Noeud){${v}, ${suivantDe(i)}};`, "create"),
        ),
        L("    int tete = 0;", "create"),
        L(`    int position = ${position}; int nouvelle = ${valeur};`),
        L("    int precedent = VIDE; int courant = tete; int k = 0;", "start"),
        L("    while (k < position && courant != VIDE) {", "avance"),
        L("        precedent = courant;", "avance"),
        L("        courant = T[courant].suivant;", "avance"),
        L("        k++;", "avance"),
        L("    }", "avance"),
        L(`    T[${nid}].valeur = nouvelle;`, "alloc"),
        L(`    T[${nid}].suivant = courant;`, "link"),
        L("    if (precedent == VIDE) {", "tete"),
        L(`        tete = ${nid};`, "tete"),
        L("    } else {", "linkprec"),
        L(`        T[precedent].suivant = ${nid};`, "linkprec"),
        L("    }", "linkprec"),
        L("    for (int c = tete; c != VIDE; c = T[c].suivant)", "end"),
        L('        printf("%d ", T[c].valeur);', "end"),
        L('    printf("\\n");', "end"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("# -1/None = ∅ : emplacement du nœud suivant"),
        L("class Noeud:"),
        L("    def __init__(self, valeur, suivant):"),
        L("        self.valeur = valeur"),
        L("        self.suivant = suivant"),
        L(""),
        L(`T = [None] * ${nid + 1}   # emplacement #${nid} libre`, "create"),
        ...valeurs.map((v, i) =>
          L(`T[${i}] = Noeud(${v}, ${suivantPy(i)})`, "create"),
        ),
        L("tete = 0", "create"),
        L(`position = ${position}; valeur = ${valeur}`),
        L("precedent = None; courant = tete; k = 0", "start"),
        L("while k < position and courant is not None:", "avance"),
        L("    precedent = courant", "avance"),
        L("    courant = T[courant].suivant", "avance"),
        L("    k += 1", "avance"),
        L(`T[${nid}] = Noeud(valeur, None)`, "alloc"),
        L(`T[${nid}].suivant = courant`, "link"),
        L("if precedent is None:", "tete"),
        L(`    tete = ${nid}`, "tete"),
        L("else:", "linkprec"),
        L(`    T[precedent].suivant = ${nid}`, "linkprec"),
        L("c = tete", "end"),
        L("while c is not None:", "end"),
        L("    print(T[c].valeur, end=' ')", "end"),
        L("    c = T[c].suivant", "end"),
        L("print()", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static final int VIDE = -1;"),
        L("    static class Noeud {"),
        L("        int valeur;"),
        L("        int suivant;"),
        L("        Noeud(int valeur, int suivant) {"),
        L("            this.valeur = valeur;"),
        L("            this.suivant = suivant;"),
        L("        }"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        Noeud[] T = new Noeud[${nid + 1}];   /* #${nid} libre */`, "create"),
        ...valeurs.map((v, i) =>
          L(`        T[${i}] = new Noeud(${v}, ${suivantDe(i)});`, "create"),
        ),
        L("        int tete = 0;", "create"),
        L(`        int position = ${position}; int nouvelle = ${valeur};`),
        L("        int precedent = VIDE; int courant = tete; int k = 0;", "start"),
        L("        while (k < position && courant != VIDE) {", "avance"),
        L("            precedent = courant;", "avance"),
        L("            courant = T[courant].suivant;", "avance"),
        L("            k++;", "avance"),
        L("        }", "avance"),
        L(`        T[${nid}] = new Noeud(nouvelle, VIDE);`, "alloc"),
        L(`        T[${nid}].suivant = courant;`, "link"),
        L("        if (precedent == VIDE) {", "tete"),
        L(`            tete = ${nid};`, "tete"),
        L("        } else {", "linkprec"),
        L(`            T[precedent].suivant = ${nid};`, "linkprec"),
        L("        }", "linkprec"),
        L("        for (int c = tete; c != VIDE; c = T[c].suiv)", "end"),
        L('            System.out.print(T[c].valeur + " ");', "end"),
        L("        System.out.println();", "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("// -1 = ∅ : emplacement du nœud suivant"),
        L("interface Noeud { valeur: number; suivant: number }"),
        L(
          `const T: Noeud[] = Array.from({ length: ${nid + 1} }, () => ({ valeur: -1, suivant: -1 }));`,
          "create",
        ),
        ...valeurs.map((v, i) =>
          L(`T[${i}] = { valeur: ${v}, suivant: ${i + 1 < n ? i + 1 : -1} };`, "create"),
        ),
        L("const tete = 0;", "create"),
        L(`const position = ${position}; const nouvelle = ${valeur};`),
        L("let precedent = -1; let courant = tete; let k = 0;", "start"),
        L("while (k < position && courant !== -1) {", "avance"),
        L("  precedent = courant;", "avance"),
        L("  courant = T[courant].suivant;", "avance"),
        L("  k++;", "avance"),
        L("}", "avance"),
        L(`T[${nid}] = { valeur: nouvelle, suivant: -1 };`, "alloc"),
        L(`T[${nid}].suivant = courant;`, "link"),
        L("if (precedent === -1) {", "tete"),
        L(`  tete = ${nid};`, "tete"),
        L("} else {", "linkprec"),
        L(`  T[precedent].suivant = ${nid};`, "linkprec"),
        L("}", "linkprec"),
        L("const sortie: number[] = [];", "end"),
        L("for (let c = tete; c !== -1; c = T[c].suiv) sortie.push(T[c].valeur);", "end"),
        L("console.log(sortie.join(' '));", "end"),
      ],
      JavaScript: [
        L("// -1 = ∅ : emplacement du nœud suivant"),
        L(
          `const T = Array.from({ length: ${nid + 1} }, () => ({ valeur: -1, suivant: -1 }));`,
          "create",
        ),
        ...valeurs.map((v, i) =>
          L(`T[${i}] = { valeur: ${v}, suivant: ${i + 1 < n ? i + 1 : -1} };`, "create"),
        ),
        L("const tete = 0;", "create"),
        L(`const position = ${position}; const nouvelle = ${valeur};`),
        L("let precedent = -1; let courant = tete; let k = 0;", "start"),
        L("while (k < position && courant !== -1) {", "avance"),
        L("  precedent = courant;", "avance"),
        L("  courant = T[courant].suivant;", "avance"),
        L("  k++;", "avance"),
        L("}", "avance"),
        L(`T[${nid}] = { valeur: nouvelle, suivant: -1 };`, "alloc"),
        L(`T[${nid}].suivant = courant;`, "link"),
        L("if (precedent === -1) {", "tete"),
        L(`  tete = ${nid};`, "tete"),
        L("} else {", "linkprec"),
        L(`  T[precedent].suivant = ${nid};`, "linkprec"),
        L("}", "linkprec"),
        L("const sortie = [];", "end"),
        L("for (let c = tete; c !== -1; c = T[c].suiv) sortie.push(T[c].valeur);", "end"),
        L("console.log(sortie.join(' '));", "end"),
      ],
    };
  },
  counters: ["iterations", "assignments"],
  inputHint: "les valeurs, la position et la valeur à insérer",
};

/* ------------------------------------------------------------------ */
/* 52. Parcourir une liste doublement chaînée                          */
/* ------------------------------------------------------------------ */

interface DoubleInput {
  valeurs: number[];
}

export const parcourirUneListeDouble: Scenario<DoubleInput> = {
  id: "parcourir-une-liste-doublement-chainee",
  lesson: 52,
  title: "Parcourir une liste doublement chaînée",
  category: "listes",
  objective:
    "Chaque nœud d'une liste doublement chaînée possède deux pointeurs : « suivant » pour avancer, « précédent » pour revenir. On parcourt la liste dans le sens direct jusqu'à ∅, puis on remonte dans le sens indirect jusqu'à la tête.",
  fields: [
    {
      ...valeursField,
      placeholder: "10, 4, 18, 2",
      help: "3 à 8 entiers (de -99 à 999), stockés dans l'ordre saisi.",
    },
  ],
  defaults: { valeurs: "10, 4, 18, 2" },
  validate(raw) {
    const valeurs = parseValeurs(raw.valeurs ?? "", 3);
    if (!valeurs.ok) return valeurs;
    return { ok: true, value: { valeurs: valeurs.value } };
  },
  generate(input) {
    const r = recorder<LinkedFrame>("linked");
    const { valeurs } = input;
    const n = valeurs.length;
    const st = createState(true, doubleChain(valeurs), 0);

    for (let i = 0; i < n; i++) {
      st.active = i;
      st.change = { node: i, link: "valeur", from: "∅", to: String(valeurs[i]) };
      st.aux = [
        pair("préc.", i === 0 ? "∅" : `#${i - 1}`),
        pair("suiv.", i + 1 < n ? `#${i + 1}` : "∅"),
      ];
      r.push(
        "create",
        `Création du nœud #${i} : valeur ← ${valeurs[i]}, préc. ← ${i === 0 ? "∅" : `#${i - 1}`}, suiv. ← ${i + 1 < n ? `#${i + 1}` : "∅"}.`,
        snap(st),
      );
      r.bump("assignments");
    }
    st.change = null;

    st.active = 0;
    st.aux = [pair("sens", "direct"), pair("courant", "#0")];
    r.push("depart", "Sens direct : courant ← tête (#0).", snap(st));

    let courant: number | null = 0;
    let dernier: number | null = null;
    while (courant !== null) {
      const v = st.nodes[courant].value;
      st.active = courant;
      if (!st.visited.includes(courant)) st.visited.push(courant);
      st.aux = [pair("sens", "direct"), pair("courant", `#${courant}`), pair("valeur", v)];
      r.print(`direct : ${v}`);
      r.push(
        "direct",
        `Sens direct : nœud #${courant} = ${v} → on lit la valeur puis on suit « suivant ».`,
        snap(st),
      );
      r.bump("reads");
      r.bump("iterations");
      dernier = courant;
      courant = st.nodes[courant].next;
    }

    st.active = dernier;
    st.aux = [pair("sens", "retour"), pair("courant", dernier === null ? "∅" : `#${dernier}`)];
    r.push(
      "retour",
      `Suite (∅) atteinte : on revient au dernier nœud #${dernier} grâce au pointeur « précédent ».`,
      snap(st),
    );

    courant = dernier;
    while (courant !== null) {
      const v = st.nodes[courant].value;
      st.active = courant;
      if (!st.visited.includes(courant)) st.visited.push(courant);
      st.aux = [pair("sens", "indirect"), pair("courant", `#${courant}`), pair("valeur", v)];
      r.print(`indirect : ${v}`);
      r.push(
        "inverse",
        `Sens indirect : nœud #${courant} = ${v} → on lit la valeur puis on suit « précédent ».`,
        snap(st),
      );
      r.bump("reads");
      r.bump("iterations");
      courant = st.nodes[courant].prev;
    }

    st.status = "done";
    st.active = null;
    st.aux = [pair("sens", "terminé"), pair("nœuds", n)];
    r.push(
      "end",
      `Terminé : les ${n} nœuds ont été parcourus dans le sens direct puis indirect (préc. de la tête = ∅).`,
      snap(st),
    );
    return r.frames;
  },
  code(input) {
    const { valeurs } = input;
    const n = valeurs.length;
    const createLignes = <T>(
      fmt: (v: number, i: number) => T,
    ): T[] => valeurs.map((v, i) => fmt(v, i));
    return {
      Pseudocode: [
        L("Début"),
        L("type Noeud :", "create"),
        L("  valeur : entier", "create"),
        L("  préc. : entier   // emplacement du précédent, ∅ = -1", "create"),
        L("  suiv. : entier   // emplacement du suivant, ∅ = -1", "create"),
        L("fin type", "create"),
        ...createLignes((v, i) =>
          L(
            `T[${i}].valeur ← ${v} ; T[${i}].préc. ← ${i === 0 ? "∅" : i - 1} ; T[${i}].suiv. ← ${i + 1 < n ? i + 1 : "∅"}`,
            "create",
          ),
        ),
        L("tête ← 0", "create"),
        L("courant ← tête", "depart"),
        L("dernier ← ∅"),
        L("tant que courant ≠ ∅ faire", "direct"),
        L("  ecrire(valeur(courant))", "direct"),
        L("  dernier ← courant", "direct"),
        L("  courant ← suivant(courant)", "direct"),
        L("fin tant que", "direct"),
        L("courant ← dernier", "retour"),
        L("tant que courant ≠ ∅ faire", "inverse"),
        L("  ecrire(valeur(courant))", "inverse"),
        L("  courant ← précédent(courant)", "inverse"),
        L("fin tant que", "inverse"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("#define VIDE -1   /* -1 = ∅ */"),
        L(""),
        L("typedef struct {"),
        L("    int valeur;"),
        L("    int prec;   /* emplacement du précédent */"),
        L("    int suiv;    /* emplacement du suivant */"),
        L("} Noeud;"),
        L(""),
        L("int main(void) {"),
        L(`    Noeud T[${n}];`, "create"),
        ...createLignes(
          (v, i) =>
            L(
              `    T[${i}] = (Noeud){${v}, ${i === 0 ? "VIDE" : i - 1}, ${i + 1 < n ? i + 1 : "VIDE"}};`,
              "create",
            ),
        ),
        L("    int tete = 0;", "create"),
        L("    int courant = tete;", "depart"),
        L("    int dernier = VIDE;"),
        L("    while (courant != VIDE) {", "direct"),
        L('        printf("direct : %d\\n", T[courant].valeur);', "direct"),
        L("        dernier = courant;", "direct"),
        L("        courant = T[courant].suiv;", "direct"),
        L("    }", "direct"),
        L("    courant = dernier;", "retour"),
        L("    while (courant != VIDE) {", "inverse"),
        L('        printf("indirect : %d\\n", T[courant].valeur);', "inverse"),
        L("        courant = T[courant].prec;", "inverse"),
        L("    }", "inverse"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("# -1/None = ∅ : emplacements précédent / suivant"),
        L("class Noeud:"),
        L("    def __init__(self, valeur, prec, suiv):"),
        L("        self.valeur = valeur"),
        L("        self.prec = prec"),
        L("        self.suiv = suiv"),
        L(""),
        L(`T = [None] * ${n}`, "create"),
        ...createLignes(
          (v, i) =>
            L(`T[${i}] = Noeud(${v}, ${i === 0 ? "None" : i - 1}, ${i + 1 < n ? i + 1 : "None"})`, "create"),
        ),
        L("tete = 0", "create"),
        L("courant = tete", "depart"),
        L("dernier = None"),
        L("while courant is not None:", "direct"),
        L("    print(f'direct : {T[courant].valeur}')", "direct"),
        L("    dernier = courant", "direct"),
        L("    courant = T[courant].suiv", "direct"),
        L("courant = dernier", "retour"),
        L("while courant is not None:", "inverse"),
        L("    print(f'indirect : {T[courant].valeur}')", "inverse"),
        L("    courant = T[courant].prec", "inverse", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static final int VIDE = -1;"),
        L("    static class Noeud {"),
        L("        int valeur;"),
        L("        int prec;"),
        L("        int suiv;"),
        L("        Noeud(int valeur, int prec, int suiv) {"),
        L("            this.valeur = valeur;"),
        L("            this.prec = prec;"),
        L("            this.suiv = suiv;"),
        L("        }"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        Noeud[] T = new Noeud[${n}];`, "create"),
        ...createLignes(
          (v, i) =>
            L(
              `        T[${i}] = new Noeud(${v}, ${i === 0 ? "VIDE" : i - 1}, ${i + 1 < n ? i + 1 : "VIDE"});`,
              "create",
            ),
        ),
        L("        int tete = 0;", "create"),
        L("        int courant = tete;", "depart"),
        L("        int dernier = VIDE;"),
        L("        while (courant != VIDE) {", "direct"),
        L('            System.out.println("direct : " + T[courant].valeur);', "direct"),
        L("            dernier = courant;", "direct"),
        L("            courant = T[courant].suiv;", "direct"),
        L("        }", "direct"),
        L("        courant = dernier;", "retour"),
        L("        while (courant != VIDE) {", "inverse"),
        L('            System.out.println("indirect : " + T[courant].valeur);', "inverse"),
        L("            courant = T[courant].prec;", "inverse"),
        L("        }", "inverse"),
        L("    }", "end"),
        L("}"),
      ],
      TypeScript: [
        L("// -1 = ∅ : emplacements précédent / suivant"),
        L("interface Noeud { valeur: number; prec: number; suiv: number }"),
        L(
          `const T: Noeud[] = Array.from({ length: ${n} }, () => ({ valeur: -1, prec: -1, suiv: -1 }));`,
          "create",
        ),
        ...createLignes(
          (v, i) =>
            L(`T[${i}] = { valeur: ${v}, prec: ${i === 0 ? -1 : i - 1}, suiv: ${i + 1 < n ? i + 1 : -1} };`, "create"),
        ),
        L("const tete = 0;", "create"),
        L("let courant = tete;", "depart"),
        L("let dernier = -1;"),
        L("while (courant !== -1) {", "direct"),
        L("  console.log(`direct : ${T[courant].valeur}`);", "direct"),
        L("  dernier = courant;", "direct"),
        L("  courant = T[courant].suiv;", "direct"),
        L("}", "direct"),
        L("courant = dernier;", "retour"),
        L("while (courant !== -1) {", "inverse"),
        L("  console.log(`indirect : ${T[courant].valeur}`);", "inverse"),
        L("  courant = T[courant].prec;", "inverse"),
        L("}", "inverse", "end"),
      ],
      JavaScript: [
        L("// -1 = ∅ : emplacements précédent / suivant"),
        L(
          `const T = Array.from({ length: ${n} }, () => ({ valeur: -1, prec: -1, suiv: -1 }));`,
          "create",
        ),
        ...createLignes(
          (v, i) =>
            L(`T[${i}] = { valeur: ${v}, prec: ${i === 0 ? -1 : i - 1}, suiv: ${i + 1 < n ? i + 1 : -1} };`, "create"),
        ),
        L("const tete = 0;", "create"),
        L("let courant = tete;", "depart"),
        L("let dernier = -1;"),
        L("while (courant !== -1) {", "direct"),
        L("  console.log(`direct : ${T[courant].valeur}`);", "direct"),
        L("  dernier = courant;", "direct"),
        L("  courant = T[courant].suiv;", "direct"),
        L("}", "direct"),
        L("courant = dernier;", "retour"),
        L("while (courant !== -1) {", "inverse"),
        L("  console.log(`indirect : ${T[courant].valeur}`);", "inverse"),
        L("  courant = T[courant].prec;", "inverse"),
        L("}", "inverse", "end"),
      ],
    };
  },
  counters: ["iterations", "reads", "assignments"],
  inputHint: "les valeurs de la liste",
};

/* ------------------------------------------------------------------ */
/* 53. Supprimer dans une liste doublement chaînée                     */
/* ------------------------------------------------------------------ */

interface SupprimerInput {
  valeurs: number[];
  cible: number;
}

export const supprimerUneListeDouble: Scenario<SupprimerInput> = {
  id: "supprimer-dans-une-liste-doublement-chainee",
  lesson: 53,
  title: "Supprimer dans une liste doublement chaînée",
  category: "listes",
  objective:
    "Supprimer un nœud = le détacher en mettant à jour les deux pointeurs de ses voisins : suivant du prédécesseur, précédent du successeur. La tête change si le nœud supprimé est le premier.",
  fields: [
    valeursField,
    {
      key: "cible",
      label: "Valeur à supprimer",
      kind: "text",
      placeholder: "4",
      help: "Entier de -99 à 999 (si absent, rien n'est supprimé).",
    },
  ],
  defaults: { valeurs: "10, 4, 18, 2", cible: "4" },
  validate(raw) {
    const valeurs = parseValeurs(raw.valeurs ?? "");
    if (!valeurs.ok) return valeurs;
    const cible = parseNumber(raw.cible ?? "", {
      label: "la valeur à supprimer",
      integers: true,
      min: -99,
      max: 999,
    });
    if (!cible.ok) return cible;
    return { ok: true, value: { valeurs: valeurs.value, cible: cible.value } };
  },
  generate(input) {
    const r = recorder<LinkedFrame>("linked");
    const { valeurs, cible } = input;
    const n = valeurs.length;
    const st = createState(true, doubleChain(valeurs), 0);

    for (let i = 0; i < n; i++) {
      st.active = i;
      st.change = { node: i, link: "valeur", from: "∅", to: String(valeurs[i]) };
      st.aux = [
        pair("préc.", i === 0 ? "∅" : `#${i - 1}`),
        pair("suiv.", i + 1 < n ? `#${i + 1}` : "∅"),
      ];
      r.push(
        "create",
        `Création du nœud #${i} : valeur ← ${valeurs[i]}, préc. ← ${i === 0 ? "∅" : `#${i - 1}`}, suiv. ← ${i + 1 < n ? `#${i + 1}` : "∅"}.`,
        snap(st),
      );
      r.bump("assignments");
    }
    st.change = null;

    st.active = 0;
    st.aux = [pair("courant", "#0"), pair("cible", cible)];
    r.push(
      "start",
      `courant ← tête : on cherche le nœud dont la valeur vaut ${cible}.`,
      snap(st),
    );

    let courant: number | null = 0;
    let trouve = -1;
    while (courant !== null) {
      const v = st.nodes[courant].value;
      st.active = courant;
      if (!st.visited.includes(courant)) st.visited.push(courant);
      st.aux = [pair("courant", `#${courant}`), pair("valeur", v), pair("cible", cible)];
      r.push(
        "test",
        `Nœud #${courant} : valeur = ${v} ; comparaison avec cible = ${cible}.`,
        snap(st),
      );
      r.bump("reads");
      r.bump("comparisons");

      if (v === cible) {
        trouve = courant;
        st.status = "found";
        st.aux = [pair("courant", `#${courant}`), pair("cible", cible)];
        r.push(
          "found",
          `✓ Le nœud #${trouve} contient ${cible} : on va le détacher de la liste.`,
          snap(st),
        );
        break;
      }

      const suiv: number | null = st.nodes[courant].next;
      courant = suiv;
      st.active = suiv;
      st.aux = [pair("courant", suiv === null ? "∅" : `#${suiv}`), pair("cible", cible)];
      r.push(
        "next",
        suiv === null
          ? "suivant = ∅ : fin de liste, la valeur demandée n'existe pas."
          : `valeur ≠ ${cible} : on avance vers #${suiv}.`,
        snap(st),
      );
      r.bump("iterations");
    }

    if (trouve < 0) {
      st.status = "notfound";
      st.active = null;
      st.aux = [pair("courant", "∅"), pair("cible", cible)];
      r.push(
        "absent",
        `∅ atteint : ${cible} n'est pas dans la liste, rien à supprimer.`,
        snap(st),
      );
      r.print(`valeur ${cible} absente : aucune suppression`);
      r.push("end", "Terminé : la liste est inchangée.", snap(st));
      return r.frames;
    }

    const prec = st.nodes[trouve].prev;
    const suiv = st.nodes[trouve].next;

    if (prec === null) {
      st.head = suiv;
      st.change = null;
      st.active = trouve;
      st.aux = [pair("tête", suiv === null ? "∅" : `#${suiv}`), pair("supprimé", `#${trouve}`)];
      r.push(
        "detete",
        `Le nœud #${trouve} était la tête : tête ← ${suiv === null ? "∅" : `#${suiv}`}.`,
        snap(st),
      );
      r.bump("assignments");
    } else {
      st.nodes[prec].next = suiv;
      st.change = {
        node: prec,
        link: "suiv.",
        from: `#${trouve}`,
        to: suiv === null ? "∅" : `#${suiv}`,
      };
      st.active = prec;
      st.aux = [
        pair("précédent", `#${prec}`),
        pair("nouveau suiv.", suiv === null ? "∅" : `#${suiv}`),
      ];
      r.push(
        "linkprec",
        `T[${prec}].suivant ← ${suiv === null ? "∅" : `#${suiv}`} : le prédécesseur saute directement au successeur.`,
        snap(st),
      );
      r.bump("assignments");
    }

    if (suiv !== null) {
      st.nodes[suiv].prev = prec;
      st.change = {
        node: suiv,
        link: "préc.",
        from: `#${trouve}`,
        to: prec === null ? "∅" : `#${prec}`,
      };
      st.active = suiv;
      st.aux = [
        pair("successeur", `#${suiv}`),
        pair("nouveau préc.", prec === null ? "∅" : `#${prec}`),
      ];
      r.push(
        "linksuiv",
        `T[${suiv}].préc. ← ${prec === null ? "∅" : `#${prec}`} : le successeur remonte au prédécesseur.`,
        snap(st),
      );
      r.bump("assignments");
    }

    st.detached = [...st.detached, trouve];
    st.change = null;
    st.active = trouve;
    st.aux = [pair("détaché", `#${trouve}`), pair("taille", n - 1)];
    r.push(
      "detache",
      `Nœud #${trouve} retiré de la chaîne des deux côtés : libérer(courant) rendra sa mémoire (valeur ${cible} supprimée).`,
      snap(st),
    );

    st.active = null;
    st.status = "done";
    st.aux = [pair("tête", st.head === null ? "∅" : `#${st.head}`), pair("taille", n - 1)];
    r.print(`liste = ${chainText(st.nodes, st.head)}`);
    r.push(
      "end",
      `Terminé : le nœud #${trouve} (${cible}) a été supprimé, la liste compte ${n - 1} nœud(s).`,
      snap(st),
    );
    return r.frames;
  },
  code(input) {
    const { valeurs, cible } = input;
    const n = valeurs.length;
    const createLignes = <T>(
      fmt: (v: number, i: number) => T,
    ): T[] => valeurs.map((v, i) => fmt(v, i));
    return {
      Pseudocode: [
        L("Début"),
        L("type Noeud :", "create"),
        L("  valeur : entier", "create"),
        L("  préc. : entier   // emplacement du précédent, ∅ = -1", "create"),
        L("  suiv. : entier   // emplacement du suivant, ∅ = -1", "create"),
        L("fin type", "create"),
        ...createLignes((v, i) =>
          L(
            `T[${i}].valeur ← ${v} ; T[${i}].préc. ← ${i === 0 ? "∅" : i - 1} ; T[${i}].suiv. ← ${i + 1 < n ? i + 1 : "∅"}`,
            "create",
          ),
        ),
        L("tête ← 0", "create"),
        L(`cible ← ${cible}`),
        L("courant ← tête", "start"),
        L("tant que (courant ≠ ∅ et valeur(courant) ≠ cible) faire", "test"),
        L("  courant ← suivant(courant)", "next"),
        L("fin tant que", "next"),
        L("si courant ≠ ∅ alors", "found"),
        L("  si précédent(courant) = ∅ alors", "detete"),
        L("    tête ← suivant(courant)", "detete"),
        L("  sinon", "linkprec"),
        L("    T[précédent(courant)].suiv. ← suivant(courant)", "linkprec"),
        L("  fin si", "linkprec"),
        L("  si suivant(courant) ≠ ∅ alors", "linksuiv"),
        L("    T[suivant(courant)].préc. ← précédent(courant)", "linksuiv"),
        L("  fin si", "linksuiv"),
        L("  libérer(courant)   // nœud détaché, mémoire à rendre", "detache"),
        L("  ecrire(chaine)", "end"),
        L("sinon", "absent"),
        L('  ecrire("valeur absente")', "absent"),
        L("fin si", "absent"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L(""),
        L("#define VIDE -1   /* -1 = ∅ */"),
        L(""),
        L("typedef struct {"),
        L("    int valeur;"),
        L("    int prec;"),
        L("    int suiv;"),
        L("} Noeud;"),
        L(""),
        L("int main(void) {"),
        L(`    Noeud T[${n}];`, "create"),
        ...createLignes(
          (v, i) =>
            L(
              `    T[${i}] = (Noeud){${v}, ${i === 0 ? "VIDE" : i - 1}, ${i + 1 < n ? i + 1 : "VIDE"}};`,
              "create",
            ),
        ),
        L("    int tete = 0;", "create"),
        L(`    int cible = ${cible};`),
        L("    int courant = tete;", "start"),
        L("    while (courant != VIDE && T[courant].valeur != cible) {", "test"),
        L("        courant = T[courant].suiv;", "next"),
        L("    }", "next"),
        L("    if (courant != VIDE) {", "found"),
        L("        if (T[courant].prec == VIDE) {", "detete"),
        L("            tete = T[courant].suiv;", "detete"),
        L("        } else {", "linkprec"),
        L("            T[T[courant].prec].suiv = T[courant].suiv;", "linkprec"),
        L("        }", "linkprec"),
        L("        if (T[courant].suiv != VIDE) {", "linksuiv"),
        L("            T[T[courant].suiv].prec = T[courant].prec;", "linksuiv"),
        L("        }", "linksuiv"),
        L("        /* libérer(courant) : mémoire du nœud détaché */", "detache"),
        L("        for (int c = tete; c != VIDE; c = T[c].suiv)", "end"),
        L('            printf("%d ", T[c].valeur);', "end"),
        L('        printf("\\n");', "end"),
        L("    } else {", "absent"),
        L('        printf("valeur absente\\n");', "absent"),
        L("    }", "absent"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("# -1/None = ∅ : emplacements précédent / suivant"),
        L("class Noeud:"),
        L("    def __init__(self, valeur, prec, suiv):"),
        L("        self.valeur = valeur"),
        L("        self.prec = prec"),
        L("        self.suiv = suiv"),
        L(""),
        L(`T = [None] * ${n}`, "create"),
        ...createLignes(
          (v, i) =>
            L(`T[${i}] = Noeud(${v}, ${i === 0 ? "None" : i - 1}, ${i + 1 < n ? i + 1 : "None"})`, "create"),
        ),
        L("tete = 0", "create"),
        L(`cible = ${cible}`),
        L("courant = tete", "start"),
        L("while courant is not None and T[courant].valeur != cible:", "test"),
        L("    courant = T[courant].suiv", "next"),
        L("if courant is not None:", "found"),
        L("    if T[courant].prec is None:", "detete"),
        L("        tete = T[courant].suiv", "detete"),
        L("    else:", "linkprec"),
        L("        T[T[courant].prec].suiv = T[courant].suiv", "linkprec"),
        L("    if T[courant].suiv is not None:", "linksuiv"),
        L("        T[T[courant].suiv].prec = T[courant].prec", "linksuiv"),
        L("    T[courant] = None   # libérer(courant)", "detache"),
        L("    c = tete", "end"),
        L("    while c is not None:", "end"),
        L("        print(T[c].valeur, end=' ')", "end"),
        L("        c = T[c].suiv", "end"),
        L("    print()", "end"),
        L("else:", "absent"),
        L("    print('valeur absente')", "absent", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static final int VIDE = -1;"),
        L("    static class Noeud {"),
        L("        int valeur;"),
        L("        int prec;"),
        L("        int suiv;"),
        L("        Noeud(int valeur, int prec, int suiv) {"),
        L("            this.valeur = valeur;"),
        L("            this.prec = prec;"),
        L("            this.suiv = suiv;"),
        L("        }"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        Noeud[] T = new Noeud[${n}];`, "create"),
        ...createLignes(
          (v, i) =>
            L(
              `        T[${i}] = new Noeud(${v}, ${i === 0 ? "VIDE" : i - 1}, ${i + 1 < n ? i + 1 : "VIDE"});`,
              "create",
            ),
        ),
        L("        int tete = 0;", "create"),
        L(`        int cible = ${cible};`),
        L("        int courant = tete;", "start"),
        L("        while (courant != VIDE && T[courant].valeur != cible) {", "test"),
        L("            courant = T[courant].suiv;", "next"),
        L("        }", "next"),
        L("        if (courant != VIDE) {", "found"),
        L("            if (T[courant].prec == VIDE) {", "detete"),
        L("                tete = T[courant].suiv;", "detete"),
        L("            } else {", "linkprec"),
        L("                T[T[courant].prec].suiv = T[courant].suiv;", "linkprec"),
        L("            }", "linkprec"),
        L("            if (T[courant].suiv != VIDE) {", "linksuiv"),
        L("                T[T[courant].suiv].prec = T[courant].prec;", "linksuiv"),
        L("            }", "linksuiv"),
        L("            T[courant] = null;   // libérer(courant)", "detache"),
        L("            for (int c = tete; c != VIDE; c = T[c].suiv)", "end"),
        L('                System.out.print(T[c].valeur + " ");', "end"),
        L("            System.out.println();", "end"),
        L("        } else {", "absent"),
        L('            System.out.println("valeur absente");', "absent", "end"),
        L("        }", "absent"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("// -1 = ∅ : emplacements précédent / suivant"),
        L("interface Noeud { valeur: number; prec: number; suiv: number }"),
        L(
          `const T: Noeud[] = Array.from({ length: ${n} }, () => ({ valeur: -1, prec: -1, suiv: -1 }));`,
          "create",
        ),
        ...createLignes(
          (v, i) =>
            L(`T[${i}] = { valeur: ${v}, prec: ${i === 0 ? -1 : i - 1}, suiv: ${i + 1 < n ? i + 1 : -1} };`, "create"),
        ),
        L("const tete = 0;", "create"),
        L(`const cible = ${cible};`),
        L("let courant = tete;", "start"),
        L("while (courant !== -1 && T[courant].valeur !== cible) {", "test"),
        L("  courant = T[courant].suiv;", "next"),
        L("}", "next"),
        L("if (courant !== -1) {", "found"),
        L("  if (T[courant].prec === -1) {", "detete"),
        L("    tete = T[courant].suiv;", "detete"),
        L("  } else {", "linkprec"),
        L("    T[T[courant].prec].suiv = T[courant].suiv;", "linkprec"),
        L("  }", "linkprec"),
        L("  if (T[courant].suiv !== -1) {", "linksuiv"),
        L("    T[T[courant].suiv].prec = T[courant].prec;", "linksuiv"),
        L("  }", "linksuiv"),
        L("  // libérer(T, courant) : mémoire du nœud détaché", "detache"),
        L("  const sortie: number[] = [];", "end"),
        L("  for (let c = tete; c !== -1; c = T[c].suiv) sortie.push(T[c].valeur);", "end"),
        L("  console.log(sortie.join(' '));", "end"),
        L("} else {", "absent"),
        L('  console.log("valeur absente");', "absent", "end"),
        L("}", "absent"),
      ],
      JavaScript: [
        L("// -1 = ∅ : emplacements précédent / suivant"),
        L(
          `const T = Array.from({ length: ${n} }, () => ({ valeur: -1, prec: -1, suiv: -1 }));`,
          "create",
        ),
        ...createLignes(
          (v, i) =>
            L(`T[${i}] = { valeur: ${v}, prec: ${i === 0 ? -1 : i - 1}, suiv: ${i + 1 < n ? i + 1 : -1} };`, "create"),
        ),
        L("const tete = 0;", "create"),
        L(`const cible = ${cible};`),
        L("let courant = tete;", "start"),
        L("while (courant !== -1 && T[courant].valeur !== cible) {", "test"),
        L("  courant = T[courant].suiv;", "next"),
        L("}", "next"),
        L("if (courant !== -1) {", "found"),
        L("  if (T[courant].prec === -1) {", "detete"),
        L("    tete = T[courant].suiv;", "detete"),
        L("  } else {", "linkprec"),
        L("    T[T[courant].prec].suiv = T[courant].suiv;", "linkprec"),
        L("  }", "linkprec"),
        L("  if (T[courant].suiv !== -1) {", "linksuiv"),
        L("    T[T[courant].suiv].prec = T[courant].prec;", "linksuiv"),
        L("  }", "linksuiv"),
        L("  // libérer(T, courant) : mémoire du nœud détaché", "detache"),
        L("  const sortie = [];", "end"),
        L("  for (let c = tete; c !== -1; c = T[c].suiv) sortie.push(T[c].valeur);", "end"),
        L("  console.log(sortie.join(' '));", "end"),
        L("} else {", "absent"),
        L('  console.log("valeur absente");', "absent", "end"),
        L("}", "absent"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "assignments"],
  inputHint: "les valeurs et la valeur à supprimer",
};
