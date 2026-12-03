import { parseNumber, parseNumberList } from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type {
  AuxVar,
  TreeFrame,
  TreeNode,
} from "@/lib/simulation/types";
import { L, type Scenario } from "./types";

const pair = (name: string, value: string | number): AuxVar => ({
  name,
  value: String(value),
});

/** Arbre binaire de recherche : insertion séquentielle des valeurs (unicité). */
const buildBST = (values: number[]): TreeNode[] => {
  const nodes: TreeNode[] = [];
  for (const v of values) {
    const nid = nodes.length;
    nodes.push({ value: v, left: null, right: null });
    if (nid === 0) continue;
    let cur = 0;
    for (;;) {
      if (v < nodes[cur].value) {
        const left = nodes[cur].left;
        if (left === null) {
          nodes[cur].left = nid;
          break;
        }
        cur = left;
      } else {
        const right = nodes[cur].right;
        if (right === null) {
          nodes[cur].right = nid;
          break;
        }
        cur = right;
      }
    }
  }
  return nodes;
};

interface TreeState {
  root: number | null;
  nodes: TreeNode[];
  active: number | null;
  visited: number[];
  change: TreeFrame["change"];
  status: TreeFrame["status"];
  aux: AuxVar[];
}

const newTree = (): TreeState => ({
  root: null,
  nodes: [],
  active: null,
  visited: [],
  change: null,
  status: "run",
  aux: [],
});

const snapTree = (st: TreeState): FrameContent<TreeFrame> => ({
  root: st.root,
  nodes: st.nodes.map((n) => ({ ...n })),
  active: st.active,
  visited: [...st.visited],
  change: st.change ? { ...st.change } : null,
  status: st.status,
  aux: st.aux.map((a) => ({ ...a })),
});

/** Formattage des emplacements d'enfants selon le langage. */
const fmtPseudo = (x: number | null): string => (x === null ? "∅" : String(x));
const fmtVide = (x: number | null): string => (x === null ? "VIDE" : String(x));
const fmtNone = (x: number | null): string => (x === null ? "None" : String(x));

/* ------------------------------------------ 50. Parcourir un arbre binaire */

export const parcourirUnArbre: Scenario<{ valeurs: number[] }> = {
  id: "parcourir-un-arbre-binaire",
  lesson: 50,
  title: "Parcourir un arbre binaire",
  category: "arbres",
  objective:
    "Parcourir un arbre binaire en ordre infixe (gauche, nœud, droite) : les valeurs sortent triées pour un arbre binaire de recherche.",
  fields: [
    {
      key: "valeurs",
      label: "Valeurs de l'arbre",
      kind: "text",
      placeholder: "8, 3, 10, 1, 6, 14, 4",
      help: "3 à 7 entiers tous différents (ils construisent l'arbre).",
    },
  ],
  defaults: { valeurs: "8, 3, 10, 1, 6, 14, 4" },
  validate(raw) {
    const valeurs = parseNumberList(raw.valeurs, {
      label: "les valeurs",
      integers: true,
      unique: true,
      minCount: 3,
      maxCount: 7,
    });
    if (!valeurs.ok) return { ok: false, errors: valeurs.errors };
    return { ok: true, value: { valeurs: valeurs.value } };
  },
  generate(input) {
    const r = recorder<TreeFrame>("tree");
    const nodes = buildBST(input.valeurs);
    const st = newTree();
    st.root = 0;
    st.nodes = nodes;
    st.aux = [pair("racine", "#0"), pair("nœuds", nodes.length)];
    r.push(
      "create",
      `Arbre binaire de recherche : ${nodes.length} nœuds construits à partir des valeurs, racine #0 (valeur ${nodes[0].value}).`,
      snapTree(st),
    );

    const pile: number[] = [];
    const acc: number[] = [];

    const infixe = (i: number | null, via: "start" | "gauche" | "droite"): void => {
      if (i === null) {
        const parent = pile[pile.length - 1];
        st.active = parent ?? null;
        st.aux = [
          pair("nœud", parent === undefined ? "∅" : `#${parent}`),
          pair("enfant", "∅"),
          pair(
            "appels",
            pile.length > 0 ? pile.map((k) => `#${k}`).join(" → ") : "∅",
          ),
        ];
        r.push(
          "base",
          via === "gauche"
            ? "Fils gauche = ∅ : rien à traiter dans ce sous-arbre, on remonte."
            : "Fils droit = ∅ : rien à traiter dans ce sous-arbre, on remonte.",
          snapTree(st),
        );
        return;
      }

      pile.push(i);
      const v = nodes[i].value;
      st.active = i;
      st.aux = [
        pair("nœud", `#${i}`),
        pair("valeur", v),
        pair("appels", pile.map((k) => `#${k}`).join(" → ")),
      ];
      r.push(
        via,
        via === "start"
          ? `Début du parcours : appel infixe(racine #${i}).`
          : `Descendre via ${via} : nœud #${i} (valeur ${v}).`,
        snapTree(st),
      );
      r.bump("iterations");

      infixe(nodes[i].left, "gauche");

      if (!st.visited.includes(i)) st.visited.push(i);
      acc.push(v);
      st.active = i;
      st.aux = [
        pair("nœud", `#${i}`),
        pair("valeur", v),
        pair("ordre", acc.join(" ")),
      ];
      r.print(`infixe = ${acc.join(" ")}`);
      r.push(
        "traite",
        `Traiter #${i} : valeur ${v} ajoutée à l'ordre → ${acc.join(" ")}.`,
        snapTree(st),
      );
      r.bump("reads");

      infixe(nodes[i].right, "droite");

      pile.pop();
      const parent = pile[pile.length - 1];
      if (parent === undefined) return;
      st.active = parent;
      st.aux = [
        pair("nœud", `#${parent}`),
        pair("retour de", `#${i}`),
        pair("appels", pile.map((k) => `#${k}`).join(" → ")),
      ];
      r.push(
        "retour",
        `Sous-arbre de #${i} terminé : on remonte au nœud #${parent}.`,
        snapTree(st),
      );
    };

    if (st.root !== null) infixe(st.root, "start");

    st.status = "done";
    st.active = null;
    st.aux = [pair("ordre", acc.join(" ")), pair("nœuds", nodes.length)];
    r.push(
      "end",
      `Parcours terminé : ${acc.length} valeurs dans l'ordre infixe — ${acc.join(" ")}.`,
      snapTree(st),
    );
    return r.frames;
  },
  code(input) {
    const nodes = buildBST(input.valeurs);
    const n = nodes.length;
    const createLines = nodes.map((nd, i) =>
      L(
        `T[${i}].valeur ← ${nd.value} ; T[${i}].gauche ← ${fmtPseudo(nd.left)} ; T[${i}].droite ← ${fmtPseudo(nd.right)}`,
        "create",
      ),
    );
    const createC = nodes.map((nd, i) =>
      L(`    T[${i}] = (Noeud){${nd.value}, ${fmtVide(nd.left)}, ${fmtVide(nd.right)}};`, "create"),
    );
    const createPy = nodes.map((nd, i) =>
      L(`T[${i}] = Noeud(${nd.value}, ${fmtNone(nd.left)}, ${fmtNone(nd.right)})`, "create"),
    );
    const createJava = nodes.map((nd, i) =>
      L(`        T[${i}] = new Noeud(${nd.value}, ${fmtVide(nd.left)}, ${fmtVide(nd.right)});`, "create"),
    );
    const createTs = nodes.map((nd, i) =>
      L(`T[${i}] = { valeur: ${nd.value}, gauche: ${fmtVide(nd.left)}, droite: ${fmtVide(nd.right)} };`, "create"),
    );
    return {
      Pseudocode: [
        L("Début"),
        L("type Noeud :", "create"),
        L("  valeur : entier", "create"),
        L("  gauche : entier   // emplacement du fils gauche, ∅ = -1", "create"),
        L("  droite : entier   // emplacement du fils droit, ∅ = -1", "create"),
        L("fin type", "create"),
        L("fonction infixe(n) :"),
        L("  si n = ∅ alors retourner", "base"),
        L("  infixe(T[n].gauche)", "gauche"),
        L("  ecrire(T[n].valeur)", "traite"),
        L("  infixe(T[n].droite)", "droite"),
        L("fin fonction", "retour"),
        L(`T ← tableau de Noeud de taille ${n}`, "create"),
        ...createLines,
        L("racine ← 0", "create"),
        L("infixe(racine)", "start"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#define VIDE -1   /* -1 = ∅ */"),
        L(""),
        L("typedef struct {"),
        L("    int valeur;"),
        L("    int gauche;   /* emplacement du fils gauche */"),
        L("    int droite;   /* emplacement du fils droit */"),
        L("} Noeud;"),
        L(""),
        L(`Noeud T[${n}];`, "create"),
        L(""),
        L("void infixe(Noeud T[], int n) {"),
        L("    if (n == VIDE) return;              // cas de base", "base"),
        L("    infixe(T, T[n].gauche);             // fils gauche", "gauche"),
        L('    printf("%d ", T[n].valeur);         // traité', "traite"),
        L("    infixe(T, T[n].droite);             // fils droit", "droite"),
        L("}                                     // retour", "retour"),
        L(""),
        L("int main(void) {"),
        ...createC,
        L("    int racine = 0;", "create"),
        L("    infixe(T, racine);", "start"),
        L('    printf("\\n");'),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("class Noeud:"),
        L("    def __init__(self, valeur, gauche, droite):"),
        L("        self.valeur = valeur"),
        L("        self.gauche = gauche"),
        L("        self.droite = droite"),
        L(""),
        L("def infixe(T, n):"),
        L("    if n is None:                  # cas de base", "base"),
        L("        return", "base"),
        L("    infixe(T, T[n].gauche)         # fils gauche", "gauche"),
        L("    print(T[n].valeur, end=' ')    # traité", "traite"),
        L("    infixe(T, T[n].droite)         # fils droit", "droite"),
        L("    return                         # retour", "retour"),
        L(""),
        L(`T = [None] * ${n}`, "create"),
        ...createPy,
        L("racine = 0", "create"),
        L("infixe(T, racine)", "start", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static final int VIDE = -1;"),
        L("    static class Noeud {"),
        L("        int valeur, gauche, droite;"),
        L("        Noeud(int v, int g, int d) { valeur = v; gauche = g; droite = d; }"),
        L("    }"),
        L(""),
        L(`    static Noeud[] T = new Noeud[${n}];`, "create"),
        L(""),
        L("    static void infixe(Noeud[] T, int n) {"),
        L("        if (n == VIDE) return;              // cas de base", "base"),
        L("        infixe(T, T[n].gauche);             // fils gauche", "gauche"),
        L('        System.out.print(T[n].valeur + " "); // traité', "traite"),
        L("        infixe(T, T[n].droite);             // fils droit", "droite"),
        L("    }                                       // retour", "retour"),
        L(""),
        L("    public static void main(String[] args) {"),
        ...createJava,
        L("        int racine = 0;", "create"),
        L("        infixe(T, racine);", "start"),
        L("        System.out.println();", "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("const VIDE = -1;"),
        L("interface Noeud { valeur: number; gauche: number; droite: number; }"),
        L(""),
        L(`const T: Noeud[] = new Array<Noeud>(${n});`, "create"),
        L(""),
        L("function infixe(T: Noeud[], n: number): void {"),
        L("  if (n === VIDE) return;              // cas de base", "base"),
        L("  infixe(T, T[n].gauche);              // fils gauche", "gauche"),
        L("  console.log(T[n].valeur);            // traité", "traite"),
        L("  infixe(T, T[n].droite);              // fils droit", "droite"),
        L("}                                      // retour", "retour"),
        L(""),
        ...createTs,
        L("const racine = 0;", "create"),
        L("infixe(T, racine);", "start", "end"),
      ],
      JavaScript: [
        L("const VIDE = -1;"),
        L(""),
        L(`const T = new Array(${n});`, "create"),
        L(""),
        L("function infixe(T, n) {"),
        L("  if (n === VIDE) return;              // cas de base", "base"),
        L("  infixe(T, T[n].gauche);              // fils gauche", "gauche"),
        L("  console.log(T[n].valeur);            // traité", "traite"),
        L("  infixe(T, T[n].droite);              // fils droit", "droite"),
        L("}                                      // retour", "retour"),
        L(""),
        ...createTs,
        L("const racine = 0;", "create"),
        L("infixe(T, racine);", "start", "end"),
      ],
    };
  },
  counters: ["iterations", "reads"],
  inputHint: "Valeurs",
};

/* ---------------------------------------- 51. Rechercher dans un arbre binaire */

export const chercherDansUnArbre: Scenario<{
  valeurs: number[];
  cible: number;
}> = {
  id: "chercher-dans-un-arbre-binaire",
  lesson: 51,
  title: "Rechercher dans un arbre binaire",
  category: "arbres",
  objective:
    "Rechercher une valeur dans un arbre binaire de recherche : à chaque nœud, comparer puis descendre à gauche ou à droite jusqu'à trouver la valeur ou atteindre ∅.",
  fields: [
    {
      key: "valeurs",
      label: "Valeurs de l'arbre",
      kind: "text",
      placeholder: "8, 3, 10, 1, 6, 14, 4",
      help: "3 à 7 entiers tous différents (ils construisent l'arbre).",
    },
    {
      key: "cible",
      label: "Valeur recherchée",
      kind: "text",
      placeholder: "6",
      help: "Entier à chercher dans l'arbre.",
    },
  ],
  defaults: { valeurs: "8, 3, 10, 1, 6, 14, 4", cible: "6" },
  validate(raw) {
    const valeurs = parseNumberList(raw.valeurs, {
      label: "les valeurs",
      integers: true,
      unique: true,
      minCount: 3,
      maxCount: 7,
    });
    if (!valeurs.ok) return { ok: false, errors: valeurs.errors };
    const cible = parseNumber(raw.cible, {
      label: "la valeur recherchée",
      integers: true,
    });
    if (!cible.ok) return { ok: false, errors: cible.errors };
    return { ok: true, value: { valeurs: valeurs.value, cible: cible.value } };
  },
  generate(input) {
    const r = recorder<TreeFrame>("tree");
    const { cible } = input;
    const nodes = buildBST(input.valeurs);
    const st = newTree();
    st.root = 0;
    st.nodes = nodes;
    st.aux = [pair("racine", "#0"), pair("nœuds", nodes.length), pair("cible", cible)];
    r.push(
      "create",
      `Arbre binaire de recherche : ${nodes.length} nœuds construits à partir des valeurs, racine #0 (valeur ${nodes[0].value}).`,
      snapTree(st),
    );

    let cur: number | null = st.root;
    st.aux = [
      pair("nœud", cur === null ? "∅" : `#${cur}`),
      pair("cible", cible),
    ];
    r.push(
      "start",
      `Recherche de ${cible} : on part de la racine #${st.root}.`,
      snapTree(st),
    );

    while (cur !== null) {
      const v: number = nodes[cur].value;
      st.active = cur;
      if (!st.visited.includes(cur)) st.visited.push(cur);
      st.aux = [
        pair("nœud", `#${cur}`),
        pair("valeur", v),
        pair("cible", cible),
      ];
      r.push(
        "test",
        `Nœud #${cur} : valeur ${v} = cible ${cible} ? ${v === cible ? "Oui !" : "Non."}`,
        snapTree(st),
      );
      r.bump("comparisons");

      if (v === cible) {
        st.status = "found";
        st.aux = [pair("nœud", `#${cur}`), pair("valeur", v), pair("cible", cible)];
        r.print(`valeur ${cible} trouvée au nœud #${cur}`);
        r.push(
          "found",
          `✓ ${v} = ${cible} : valeur trouvée au nœud #${cur}.`,
          snapTree(st),
        );
        r.bump("reads");
        break;
      }

      const goLeft: boolean = cible < v;
      st.aux = [
        pair("nœud", `#${cur}`),
        pair("direction", goLeft ? "gauche" : "droite"),
        pair("cible", cible),
      ];
      r.push(
        goLeft ? "gauche" : "droite",
        goLeft
          ? `${cible} < ${v} : on descend à gauche de #${cur}.`
          : `${cible} > ${v} : on descend à droite de #${cur}.`,
        snapTree(st),
      );
      cur = goLeft ? nodes[cur].left : nodes[cur].right;
      st.active = cur;
      st.aux = [pair("nœud", cur === null ? "∅" : `#${cur}`), pair("cible", cible)];
    }

    if (cur === null) {
      st.status = "notfound";
      st.active = null;
      st.aux = [pair("nœud", "∅"), pair("cible", cible)];
      r.print(`valeur ${cible} absente de l'arbre`);
      r.push(
        "absent",
        `∅ : fin de branche — ${cible} n'est pas dans l'arbre.`,
        snapTree(st),
      );
      r.bump("reads");
    }

    st.active = null;
    st.aux = [
      pair("cible", cible),
      pair("résultat", st.status === "found" ? "trouvée" : "absente"),
      pair("comparaisons", r.counters.comparisons),
    ];
    r.push(
      "end",
      st.status === "found"
        ? `Recherche terminée : ${cible} est dans l'arbre.`
        : `Recherche terminée : ${cible} n'est pas dans l'arbre.`,
      snapTree(st),
    );
    return r.frames;
  },
  code(input) {
    const nodes = buildBST(input.valeurs);
    const n = nodes.length;
    const { cible } = input;
    const createLines = nodes.map((nd, i) =>
      L(
        `T[${i}].valeur ← ${nd.value} ; T[${i}].gauche ← ${fmtPseudo(nd.left)} ; T[${i}].droite ← ${fmtPseudo(nd.right)}`,
        "create",
      ),
    );
    const createC = nodes.map((nd, i) =>
      L(`    T[${i}] = (Noeud){${nd.value}, ${fmtVide(nd.left)}, ${fmtVide(nd.right)}};`, "create"),
    );
    const createPy = nodes.map((nd, i) =>
      L(`T[${i}] = Noeud(${nd.value}, ${fmtNone(nd.left)}, ${fmtNone(nd.right)})`, "create"),
    );
    const createJava = nodes.map((nd, i) =>
      L(`        T[${i}] = new Noeud(${nd.value}, ${fmtVide(nd.left)}, ${fmtVide(nd.right)});`, "create"),
    );
    const createTs = nodes.map((nd, i) =>
      L(`T[${i}] = { valeur: ${nd.value}, gauche: ${fmtVide(nd.left)}, droite: ${fmtVide(nd.right)} };`, "create"),
    );
    return {
      Pseudocode: [
        L("Début"),
        L("type Noeud :", "create"),
        L("  valeur : entier", "create"),
        L("  gauche : entier   // emplacement du fils gauche, ∅ = -1", "create"),
        L("  droite : entier   // emplacement du fils droit, ∅ = -1", "create"),
        L("fin type", "create"),
        L("fonction chercher(r, cible) : entier"),
        L("  n ← r"),
        L("  tant que (n ≠ ∅ et valeur(n) ≠ cible) faire", "test"),
        L("    si cible < valeur(n) alors", "gauche"),
        L("      n ← gauche(n)", "gauche"),
        L("    sinon", "droite"),
        L("      n ← droite(n)", "droite"),
        L("    fin si"),
        L("  fin tant que"),
        L("  retourner n"),
        L("fin fonction"),
        L(`T ← tableau de Noeud de taille ${n}`, "create"),
        ...createLines,
        L("racine ← 0", "create"),
        L(`résultat ← chercher(racine, ${cible})`, "start"),
        L("si résultat = ∅ alors", "absent"),
        L('  ecrire("valeur absente")', "absent"),
        L("sinon", "found"),
        L('  ecrire("valeur trouvée")', "found"),
        L("fin si", "found"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#define VIDE -1   /* -1 = ∅ */"),
        L(""),
        L("typedef struct {"),
        L("    int valeur;"),
        L("    int gauche;   /* emplacement du fils gauche */"),
        L("    int droite;   /* emplacement du fils droit */"),
        L("} Noeud;"),
        L(""),
        L(`Noeud T[${n}];`, "create"),
        L(""),
        L("int chercher(Noeud T[], int r, int cible) {"),
        L("    int n = r;"),
        L("    while (n != VIDE && T[n].valeur != cible) {", "test"),
        L("        if (cible < T[n].valeur) n = T[n].gauche;", "gauche"),
        L("        else n = T[n].droite;", "droite"),
        L("    }"),
        L("    return n;"),
        L("}"),
        L(""),
        L("int main(void) {"),
        ...createC,
        L("    int racine = 0;", "create"),
        L(`    int cible = ${cible};`, "create"),
        L("    int resultat = chercher(T, racine, cible);", "start"),
        L("    if (resultat == VIDE) {", "absent"),
        L('        printf("valeur absente\\n");', "absent"),
        L("    } else {", "found"),
        L('        printf("valeur trouvée\\n");', "found"),
        L("    }", "found"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("class Noeud:"),
        L("    def __init__(self, valeur, gauche, droite):"),
        L("        self.valeur = valeur"),
        L("        self.gauche = gauche"),
        L("        self.droite = droite"),
        L(""),
        L("def chercher(T, r, cible):"),
        L("    n = r"),
        L("    while n is not None and T[n].valeur != cible:", "test"),
        L("        if cible < T[n].valeur:", "gauche"),
        L("            n = T[n].gauche", "gauche"),
        L("        else:", "droite"),
        L("            n = T[n].droite", "droite"),
        L("    return n"),
        L(""),
        L(`T = [None] * ${n}`, "create"),
        ...createPy,
        L("racine = 0", "create"),
        L(`cible = ${cible}`, "create"),
        L("resultat = chercher(T, racine, cible)", "start"),
        L("if resultat is None:", "absent"),
        L("    print('valeur absente')", "absent", "end"),
        L("else:", "found"),
        L("    print('valeur trouvée')", "found", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static final int VIDE = -1;"),
        L("    static class Noeud {"),
        L("        int valeur, gauche, droite;"),
        L("        Noeud(int v, int g, int d) { valeur = v; gauche = g; droite = d; }"),
        L("    }"),
        L(""),
        L(`    static Noeud[] T = new Noeud[${n}];`, "create"),
        L(""),
        L("    static int chercher(Noeud[] T, int r, int cible) {"),
        L("        int n = r;"),
        L("        while (n != VIDE && T[n].valeur != cible) {", "test"),
        L("            if (cible < T[n].valeur) n = T[n].gauche;", "gauche"),
        L("            else n = T[n].droite;", "droite"),
        L("        }"),
        L("        return n;"),
        L("    }"),
        L(""),
        L("    public static void main(String[] args) {"),
        ...createJava,
        L("        int racine = 0;", "create"),
        L(`        int cible = ${cible};`, "create"),
        L("        int resultat = chercher(T, racine, cible);", "start"),
        L("        if (resultat == VIDE) {", "absent"),
        L('            System.out.println("valeur absente");', "absent", "end"),
        L("        } else {", "found"),
        L('            System.out.println("valeur trouvée");', "found", "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("const VIDE = -1;"),
        L("interface Noeud { valeur: number; gauche: number; droite: number; }"),
        L(""),
        L(`const T: Noeud[] = new Array<Noeud>(${n});`, "create"),
        L(""),
        L("function chercher(T: Noeud[], r: number, cible: number): number {"),
        L("  let n = r;"),
        L("  while (n !== VIDE && T[n].valeur !== cible) {", "test"),
        L("    if (cible < T[n].valeur) n = T[n].gauche;", "gauche"),
        L("    else n = T[n].droite;", "droite"),
        L("  }"),
        L("  return n;"),
        L("}"),
        L(""),
        ...createTs,
        L("const racine = 0;", "create"),
        L(`const cible = ${cible};`, "create"),
        L("const resultat = chercher(T, racine, cible);", "start"),
        L("if (resultat === VIDE) {", "absent"),
        L('  console.log("valeur absente");', "absent", "end"),
        L("} else {", "found"),
        L('  console.log("valeur trouvée");', "found", "end"),
        L("}", "found"),
      ],
      JavaScript: [
        L("const VIDE = -1;"),
        L(""),
        L(`const T = new Array(${n});`, "create"),
        L(""),
        L("function chercher(T, r, cible) {"),
        L("  let n = r;"),
        L("  while (n !== VIDE && T[n].valeur !== cible) {", "test"),
        L("    if (cible < T[n].valeur) n = T[n].gauche;", "gauche"),
        L("    else n = T[n].droite;", "droite"),
        L("  }"),
        L("  return n;"),
        L("}"),
        L(""),
        ...createTs,
        L("const racine = 0;", "create"),
        L(`const cible = ${cible};`, "create"),
        L("const resultat = chercher(T, racine, cible);", "start"),
        L("if (resultat === VIDE) {", "absent"),
        L('  console.log("valeur absente");', "absent", "end"),
        L("} else {", "found"),
        L('  console.log("valeur trouvée");', "found", "end"),
        L("}", "found"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "reads"],
  inputHint: "Valeurs",
};

/* ------------------------------------------- 52. Insérer dans un arbre binaire */

export const insererDansUnArbre: Scenario<{ valeurs: number[] }> = {
  id: "inserer-dans-un-arbre-binaire",
  lesson: 52,
  title: "Insérer dans un arbre binaire",
  category: "arbres",
  objective:
    "Insérer des valeurs une à la fois dans un arbre binaire de recherche : descendre en comparant jusqu'à la bonne place, sans créer de doublon.",
  fields: [
    {
      key: "valeurs",
      label: "Valeurs à insérer",
      kind: "text",
      placeholder: "8, 3, 10, 6, 3",
      help: "2 à 7 entiers, insérés dans l'ordre (un doublon illustre le cas « déjà présent »).",
    },
  ],
  defaults: { valeurs: "8, 3, 10, 6, 3" },
  validate(raw) {
    const valeurs = parseNumberList(raw.valeurs, {
      label: "les valeurs",
      integers: true,
      minCount: 2,
      maxCount: 7,
    });
    if (!valeurs.ok) return { ok: false, errors: valeurs.errors };
    return { ok: true, value: { valeurs: valeurs.value } };
  },
  generate(input) {
    const r = recorder<TreeFrame>("tree");
    const { valeurs } = input;
    const st = newTree();
    st.aux = [pair("racine", "∅"), pair("taille", 0)];
    r.push(
      "start",
      "Arbre vide : racine ← ∅. On insère les valeurs une à une, dans l'ordre des données.",
      snapTree(st),
    );

    for (const v of valeurs) {
      if (st.root === null) {
        st.nodes.push({ value: v, left: null, right: null });
        st.root = 0;
        st.active = 0;
        st.change = { node: 0, link: "valeur", from: "∅", to: String(v) };
        st.aux = [pair("entrée", v), pair("racine", "#0"), pair("taille", 1)];
        r.push(
          "racine",
          `Arbre vide : on crée le nœud #0 (valeur ${v}) comme racine.`,
          snapTree(st),
        );
        r.bump("assignments");
        continue;
      }

      st.change = null;
      let cur = st.root;
      for (;;) {
        const w = st.nodes[cur].value;
        st.active = cur;
        if (!st.visited.includes(cur)) st.visited.push(cur);
        st.aux = [
          pair("entrée", v),
          pair("nœud", `#${cur}`),
          pair("valeur", w),
          pair("taille", st.nodes.length),
        ];
        r.push("test", `Nœud #${cur} vaut ${w} : ${v} = ${w} ?`, snapTree(st));
        r.bump("comparisons");

        if (w === v) {
          st.aux = [pair("entrée", v), pair("nœud", `#${cur}`)];
          r.print(`doublon ignoré : ${v}`);
          r.push(
            "deja",
            `#${cur} contient déjà ${v} : on ne crée pas de doublon.`,
            snapTree(st),
          );
          break;
        }

        const goLeft = v < w;
        st.aux = [
          pair("entrée", v),
          pair("nœud", `#${cur}`),
          pair("direction", goLeft ? "gauche" : "droite"),
        ];
        r.push(
          goLeft ? "gauche" : "droite",
          goLeft
            ? `${v} < ${w} : on descend à gauche de #${cur}.`
            : `${v} > ${w} : on descend à droite de #${cur}.`,
          snapTree(st),
        );

        const child = goLeft ? st.nodes[cur].left : st.nodes[cur].right;
        if (child === null) {
          const nid = st.nodes.length;
          st.nodes.push({ value: v, left: null, right: null });
          if (goLeft) st.nodes[cur].left = nid;
          else st.nodes[cur].right = nid;
          st.change = {
            node: cur,
            link: goLeft ? "gauche" : "droite",
            from: "∅",
            to: `#${nid}`,
          };
          st.active = nid;
          st.aux = [
            pair("entrée", v),
            pair("parent", `#${cur}`),
            pair("nouveau", `#${nid}`),
            pair("taille", st.nodes.length),
          ];
          r.push(
            "insert",
            `${goLeft ? "Gauche" : "Droite"} de #${cur} = ∅ : on crée le nœud #${nid} (valeur ${v}) et on relie ${goLeft ? "gauche" : "droite"}.`,
            snapTree(st),
          );
          r.bump("assignments");
          break;
        }
        cur = child;
      }
    }

    st.status = "done";
    st.change = null;
    st.active = null;
    st.aux = [
      pair("racine", st.root === null ? "∅" : "#0"),
      pair("taille", st.nodes.length),
    ];
    r.push(
      "end",
      `Terminé : l'arbre contient ${st.nodes.length} nœud(s), doublons écartés.`,
      snapTree(st),
    );
    return r.frames;
  },
  code(input) {
    const { valeurs } = input;
    const list = valeurs.join(", ");
    return {
      Pseudocode: [
        L("Début"),
        L("type Noeud :"),
        L("  valeur : entier"),
        L("  gauche : entier   // emplacement du fils gauche, ∅ = -1"),
        L("  droite : entier   // emplacement du fils droit, ∅ = -1"),
        L("fin type"),
        L("fonction insererAB(v) :"),
        L("  si racine = ∅ alors", "racine"),
        L("    T[taille].valeur ← v", "racine"),
        L("    T[taille].gauche ← ∅", "racine"),
        L("    T[taille].droite ← ∅", "racine"),
        L("    racine ← taille", "racine"),
        L("    taille ← taille + 1", "racine"),
        L("    retourner", "racine"),
        L("  fin si"),
        L("  p ← racine"),
        L("  tant que vraie faire"),
        L("    si valeur(p) = v alors", "test"),
        L("      retourner", "deja"),
        L("    fin si"),
        L("    si v < valeur(p) alors", "gauche"),
        L("      si gauche(p) = ∅ alors", "gauche", "insert"),
        L("        T[taille].valeur ← v", "insert"),
        L("        T[taille].gauche ← ∅", "insert"),
        L("        T[taille].droite ← ∅", "insert"),
        L("        gauche(p) ← taille", "insert"),
        L("        taille ← taille + 1", "insert"),
        L("        retourner", "insert"),
        L("      fin si"),
        L("      p ← gauche(p)", "gauche"),
        L("    sinon", "droite"),
        L("      si droite(p) = ∅ alors", "droite", "insert"),
        L("        T[taille].valeur ← v", "insert"),
        L("        T[taille].gauche ← ∅", "insert"),
        L("        T[taille].droite ← ∅", "insert"),
        L("        droite(p) ← taille", "insert"),
        L("        taille ← taille + 1", "insert"),
        L("        retourner", "insert"),
        L("      fin si"),
        L("      p ← droite(p)", "droite"),
        L("    fin si"),
        L("  fin tant que"),
        L("fin fonction"),
        L(`T ← tableau de Noeud de taille 8`, "start"),
        L("taille ← 0", "start"),
        L("racine ← -1", "start"),
        L(`pour v dans [${list}] faire`),
        L("  insererAB(v)"),
        L("fin pour"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#define VIDE -1   /* -1 = ∅ */"),
        L(""),
        L("typedef struct {"),
        L("    int valeur;"),
        L("    int gauche;   /* emplacement du fils gauche */"),
        L("    int droite;   /* emplacement du fils droit */"),
        L("} Noeud;"),
        L(""),
        L("Noeud T[8];", "start"),
        L("int racine = VIDE;", "start"),
        L("int taille = 0;", "start"),
        L(""),
        L("void insererAB(int v) {"),
        L("    if (racine == VIDE) {", "racine"),
        L("        T[taille] = (Noeud){v, VIDE, VIDE};", "racine"),
        L("        racine = taille;", "racine"),
        L("        taille = taille + 1;", "racine"),
        L("        return;", "racine"),
        L("    }"),
        L("    int p = racine;"),
        L("    while (1) {"),
        L("        if (T[p].valeur == v) {", "test"),
        L("            return;", "deja"),
        L("        }"),
        L("        if (v < T[p].valeur) {", "gauche"),
        L("            if (T[p].gauche == VIDE) {", "gauche", "insert"),
        L("                T[taille] = (Noeud){v, VIDE, VIDE};", "insert"),
        L("                T[p].gauche = taille;", "insert"),
        L("                taille = taille + 1;", "insert"),
        L("                return;", "insert"),
        L("            }"),
        L("            p = T[p].gauche;", "gauche"),
        L("        } else {", "droite"),
        L("            if (T[p].droite == VIDE) {", "droite", "insert"),
        L("                T[taille] = (Noeud){v, VIDE, VIDE};", "insert"),
        L("                T[p].droite = taille;", "insert"),
        L("                taille = taille + 1;", "insert"),
        L("                return;", "insert"),
        L("            }"),
        L("            p = T[p].droite;", "droite"),
        L("        }"),
        L("    }"),
        L("}"),
        L(""),
        L("int main(void) {"),
        L(`    int vals[] = {${list}};`),
        L(`    for (int i = 0; i < ${valeurs.length}; i++) insererAB(vals[i]);`, "end"),
        L("    return 0;"),
        L("}"),
        L(""),
      ],
      Python: [
        L("class Noeud:"),
        L("    def __init__(self, valeur):"),
        L("        self.valeur = valeur"),
        L("        self.gauche = None"),
        L("        self.droite = None"),
        L(""),
        L("T = [None] * 8", "start"),
        L("racine = None", "start"),
        L("taille = 0", "start"),
        L(""),
        L("def insererAB(v):"),
        L("    global racine, taille"),
        L("    if racine is None:", "racine"),
        L("        T[taille] = Noeud(v)", "racine"),
        L("        racine = taille", "racine"),
        L("        taille = taille + 1", "racine"),
        L("        return", "racine"),
        L("    p = racine"),
        L("    while True:"),
        L("        if T[p].valeur == v:", "test"),
        L("            return", "deja"),
        L("        if v < T[p].valeur:", "gauche"),
        L("            if T[p].gauche is None:", "gauche", "insert"),
        L("                T[taille] = Noeud(v)", "insert"),
        L("                T[p].gauche = taille", "insert"),
        L("                taille = taille + 1", "insert"),
        L("                return", "insert"),
        L("            p = T[p].gauche", "gauche"),
        L("        else:", "droite"),
        L("            if T[p].droite is None:", "droite", "insert"),
        L("                T[taille] = Noeud(v)", "insert"),
        L("                T[p].droite = taille", "insert"),
        L("                taille = taille + 1", "insert"),
        L("                return", "insert"),
        L("            p = T[p].droite", "droite"),
        L(""),
        L(`for v in [${list}]:`, "end"),
        L("    insererAB(v)"),
      ],
      Java: [
        L("public class Main {"),
        L("    static final int VIDE = -1;"),
        L("    static class Noeud {"),
        L("        int valeur, gauche, droite;"),
        L("        Noeud(int v) { valeur = v; gauche = VIDE; droite = VIDE; }"),
        L("    }"),
        L("    static Noeud[] T = new Noeud[8];", "start"),
        L("    static int racine = VIDE;", "start"),
        L("    static int taille = 0;", "start"),
        L(""),
        L("    static void insererAB(int v) {"),
        L("        if (racine == VIDE) {", "racine"),
        L("            T[taille] = new Noeud(v);", "racine"),
        L("            racine = taille;", "racine"),
        L("            taille = taille + 1;", "racine"),
        L("            return;", "racine"),
        L("        }"),
        L("        int p = racine;"),
        L("        while (true) {"),
        L("            if (T[p].valeur == v) {", "test"),
        L("                return;", "deja"),
        L("            }"),
        L("            if (v < T[p].valeur) {", "gauche"),
        L("                if (T[p].gauche == VIDE) {", "gauche", "insert"),
        L("                    T[taille] = new Noeud(v);", "insert"),
        L("                    T[p].gauche = taille;", "insert"),
        L("                    taille = taille + 1;", "insert"),
        L("                    return;", "insert"),
        L("                }"),
        L("                p = T[p].gauche;", "gauche"),
        L("            } else {", "droite"),
        L("                if (T[p].droite == VIDE) {", "droite", "insert"),
        L("                    T[taille] = new Noeud(v);", "insert"),
        L("                    T[p].droite = taille;", "insert"),
        L("                    taille = taille + 1;", "insert"),
        L("                    return;", "insert"),
        L("                }"),
        L("                p = T[p].droite;", "droite"),
        L("            }"),
        L("        }"),
        L("    }"),
        L(""),
        L("    public static void main(String[] args) {"),
        L(`        int[] vals = {${list}};`),
        L(`        for (int v : vals) insererAB(v);`, "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("const VIDE = -1;"),
        L("interface Noeud { valeur: number; gauche: number; droite: number; }"),
        L(""),
        L("const T: (Noeud | null)[] = Array<Noeud | null>(8).fill(null);", "start"),
        L("let racine: number | null = null;", "start"),
        L("let taille = 0;", "start"),
        L(""),
        L("function insererAB(v: number): void {"),
        L("  if (racine === null) {", "racine"),
        L("    T[taille] = { valeur: v, gauche: VIDE, droite: VIDE };", "racine"),
        L("    racine = taille;", "racine"),
        L("    taille = taille + 1;", "racine"),
        L("    return;", "racine"),
        L("  }"),
        L("  let p: number = racine;"),
        L("  for (;;) {"),
        L("    const noeud = T[p]!;", "test"),
        L("    if (noeud.valeur === v) {", "test"),
        L("      return;", "deja"),
        L("    }"),
        L("    if (v < noeud.valeur) {", "gauche"),
        L("      if (noeud.gauche === VIDE) {", "gauche", "insert"),
        L("        T[taille] = { valeur: v, gauche: VIDE, droite: VIDE };", "insert"),
        L("        noeud.gauche = taille;", "insert"),
        L("        taille = taille + 1;", "insert"),
        L("        return;", "insert"),
        L("      }"),
        L("      p = noeud.gauche;", "gauche"),
        L("    } else {", "droite"),
        L("      if (noeud.droite === VIDE) {", "droite", "insert"),
        L("        T[taille] = { valeur: v, gauche: VIDE, droite: VIDE };", "insert"),
        L("        noeud.droite = taille;", "insert"),
        L("        taille = taille + 1;", "insert"),
        L("        return;", "insert"),
        L("      }"),
        L("      p = noeud.droite;", "droite"),
        L("    }"),
        L("  }"),
        L("}"),
        L(""),
        L(`for (const v of [${list}]) insererAB(v);`, "end"),
      ],
      JavaScript: [
        L("const VIDE = -1;"),
        L(""),
        L("const T = Array(8).fill(null);", "start"),
        L("let racine = null;", "start"),
        L("let taille = 0;", "start"),
        L(""),
        L("function insererAB(v) {"),
        L("  if (racine === null) {", "racine"),
        L("    T[taille] = { valeur: v, gauche: VIDE, droite: VIDE };", "racine"),
        L("    racine = taille;", "racine"),
        L("    taille = taille + 1;", "racine"),
        L("    return;", "racine"),
        L("  }"),
        L("  let p = racine;"),
        L("  for (;;) {"),
        L("    const noeud = T[p];", "test"),
        L("    if (noeud.valeur === v) {", "test"),
        L("      return;", "deja"),
        L("    }"),
        L("    if (v < noeud.valeur) {", "gauche"),
        L("      if (noeud.gauche === VIDE) {", "gauche", "insert"),
        L("        T[taille] = { valeur: v, gauche: VIDE, droite: VIDE };", "insert"),
        L("        noeud.gauche = taille;", "insert"),
        L("        taille = taille + 1;", "insert"),
        L("        return;", "insert"),
        L("      }"),
        L("      p = noeud.gauche;", "gauche"),
        L("    } else {", "droite"),
        L("      if (noeud.droite === VIDE) {", "droite", "insert"),
        L("        T[taille] = { valeur: v, gauche: VIDE, droite: VIDE };", "insert"),
        L("        noeud.droite = taille;", "insert"),
        L("        taille = taille + 1;", "insert"),
        L("        return;", "insert"),
        L("      }"),
        L("      p = noeud.droite;", "droite"),
        L("    }"),
        L("  }"),
        L("}"),
        L(""),
        L(`for (const v of [${list}]) insererAB(v);`, "end"),
      ],
    };
  },
  counters: ["iterations", "comparisons", "assignments"],
  inputHint: "Valeurs",
};
