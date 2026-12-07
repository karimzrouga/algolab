import type { AnyScenario } from "./index";
import { CATALOG } from "./catalog";

/**
 * Chargement à la demande des simulations.
 *
 * Chaque leçon n'embarque que le module de sa propre catégorie dans le
 * bundle du navigateur, au lieu des 71 simulations d'un seul bloc. La
 * table reste légère : elle ne contient que des fonctions renvoyant un
 * `import()`, qui devient un fichier distinct au build.
 *
 * Régénéré par `npm run sync:lessons`.
 */
const LOADERS: Record<string, () => Promise<AnyScenario>> = {
  "comprendre-une-variable": () =>
    import("./variables").then((m) => m.comprendreUneVariable),
  "initialiser-une-variable": () =>
    import("./variables").then((m) => m.initialiserUneVariable),
  "affecter-une-valeur": () =>
    import("./variables").then((m) => m.affecterUneValeur),
  "permuter-des-variables": () =>
    import("./variables").then((m) => m.permuterDesVariables),
  "casting": () =>
    import("./variables").then((m) => m.casterUneValeur),
  "evaluer-une-expression": () =>
    import("./variables").then((m) => m.evaluerUneExpression),
  "structure-if": () =>
    import("./conditions").then((m) => m.structureIf),
  "structure-if-else": () =>
    import("./conditions").then((m) => m.structureIfElse),
  "structure-else-if": () =>
    import("./conditions").then((m) => m.structureElseIf),
  "et-logique": () =>
    import("./logique").then((m) => m.etLogique),
  "ou-logique": () =>
    import("./logique").then((m) => m.ouLogique),
  "negation-logique": () =>
    import("./logique").then((m) => m.negationLogique),
  "expression-composee": () =>
    import("./logique").then((m) => m.expressionComposee),
  "boucle-pour": () =>
    import("./boucles").then((m) => m.bouclePour),
  "boucle-tant-que": () =>
    import("./boucles").then((m) => m.boucleTantQue),
  "boucle-faire-tant-que": () =>
    import("./boucles").then((m) => m.boucleFaireTantQue),
  "definition-procedure": () =>
    import("./procedures").then((m) => m.definitionProcedure),
  "procedure-parametres": () =>
    import("./procedures").then((m) => m.procedureParametres),
  "appel-procedure": () =>
    import("./procedures").then((m) => m.appelProcedure),
  "definition-fonction": () =>
    import("./fonctions").then((m) => m.definitionFonction),
  "appel-fonction": () =>
    import("./fonctions").then((m) => m.appelFonction),
  "procedure-vs-fonction": () =>
    import("./fonctions").then((m) => m.procedureVsFonction),
  "appel-recursif": () =>
    import("./recursivite").then((m) => m.appelRecursif),
  "pile-appels": () =>
    import("./recursivite").then((m) => m.pileAppels),
  "cas-de-base": () =>
    import("./recursivite").then((m) => m.casDeBase),
  "comprendre-un-pointeur": () =>
    import("./pointeurs").then((m) => m.comprendreUnPointeur),
  "modifier-via-un-pointeur": () =>
    import("./pointeurs").then((m) => m.modifierViaPointeur),
  "echange-par-pointeur": () =>
    import("./pointeurs").then((m) => m.echangeParPointeur),
  "parcourir-un-tableau": () =>
    import("./tableaux").then((m) => m.parcourirUnTableau),
  "calculer-une-somme": () =>
    import("./tableaux").then((m) => m.calculerUneSomme),
  "inserer-dans-un-tableau": () =>
    import("./tableau-operations").then((m) => m.insererUnElement),
  "supprimer-dans-un-tableau": () =>
    import("./tableau-operations").then((m) => m.supprimerUnElement),
  "trier-un-tableau": () =>
    import("./tableau-tri").then((m) => m.trierUnTableau),
  "recherche-sequentielle-tableau": () =>
    import("./tableau-recherche").then((m) => m.rechercheSequentielleTableau),
  "recherche-dichotomique-tableau": () =>
    import("./tableau-recherche").then((m) => m.rechercheDichotomiqueTableau),
  "parcourir-une-matrice": () =>
    import("./matrices").then((m) => m.parcourirUneMatrice),
  "trier-les-lignes-dune-matrice": () =>
    import("./matrice-operations").then((m) => m.trierLesLignes),
  "inserer-dans-une-matrice": () =>
    import("./matrice-operations").then((m) => m.insererDansUneMatrice),
  "supprimer-dans-une-matrice": () =>
    import("./matrice-operations").then((m) => m.supprimerDansUneMatrice),
  "somme-deux-matrices": () =>
    import("./matrice-calculs").then((m) => m.sommeDeuxMatrices),
  "transpose-une-matrice": () =>
    import("./matrice-calculs").then((m) => m.transposeUneMatrice),
  "produit-deux-matrices": () =>
    import("./matrice-calculs").then((m) => m.produitDeuxMatrices),
  "recherche-sequentielle-matrice": () =>
    import("./matrice-recherche").then((m) => m.rechercheSequentielleMatrice),
  "recherche-dichotomique-matrice": () =>
    import("./matrice-recherche").then((m) => m.rechercheDichotomiqueMatrice),
  "manipuler-une-chaine": () =>
    import("./chaines").then((m) => m.manipulerUneChaine),
  "concatener-deux-chaines": () =>
    import("./chaines").then((m) => m.concatenerDeuxChaines),
  "declarer-un-enregistrement": () =>
    import("./enregistrements").then((m) => m.declarerUnEnregistrement),
  "lire-modifier-un-champ": () =>
    import("./enregistrements").then((m) => m.lireModifierUnChamp),
  "tableau-denregistrements": () =>
    import("./enregistrements").then((m) => m.tableauDenregistrements),
  "parcourir-une-liste-chainee": () =>
    import("./listes").then((m) => m.parcourirUneListe),
  "inserer-dans-une-liste-chainee": () =>
    import("./listes").then((m) => m.insererUneListe),
  "parcourir-une-liste-doublement-chainee": () =>
    import("./listes").then((m) => m.parcourirUneListeDouble),
  "supprimer-dans-une-liste-doublement-chainee": () =>
    import("./listes").then((m) => m.supprimerUneListeDouble),
  "empiler-et-depiler": () =>
    import("./piles").then((m) => m.empilerEtDepiler),
  "enfiler-et-defiler": () =>
    import("./piles").then((m) => m.enfilerEtDefiler),
  "inverser-une-chaine-avec-une-pile": () =>
    import("./piles").then((m) => m.inverserAvecUnePile),
  "parcourir-un-arbre-binaire": () =>
    import("./arbres").then((m) => m.parcourirUnArbre),
  "chercher-dans-un-arbre-binaire": () =>
    import("./arbres").then((m) => m.chercherDansUnArbre),
  "inserer-dans-un-arbre-binaire": () =>
    import("./arbres").then((m) => m.insererDansUnArbre),
  "tri-a-bulles": () =>
    import("./tri").then((m) => m.triABulles),
  "tri-par-selection": () =>
    import("./tri").then((m) => m.triParSelection),
  "tri-par-insertion": () =>
    import("./tri").then((m) => m.triParInsertion),
  "recherche-sequentielle": () =>
    import("./recherche").then((m) => m.rechercheSequentielle),
  "recherche-dichotomique": () =>
    import("./recherche").then((m) => m.rechercheDichotomique),
  "representer-un-graphe": () =>
    import("./graphes").then((m) => m.representerUnGraphe),
  "parcourir-en-largeur": () =>
    import("./graphes").then((m) => m.parcourirEnLargeur),
  "parcourir-en-profondeur": () =>
    import("./graphes").then((m) => m.parcourirEnProfondeur),
  "plus-court-chemin": () =>
    import("./graphes").then((m) => m.plusCourtChemin),
  "tri-fusion": () =>
    import("./diviser").then((m) => m.triFusion),
  "tri-rapide": () =>
    import("./diviser").then((m) => m.triRapide),
  "exponentiation-rapide": () =>
    import("./diviser").then((m) => m.exponentiationRapide),
};

const loaderIds = Object.keys(LOADERS).sort();
const catalogIds = CATALOG.map((l) => l.id).sort();
if (
  loaderIds.length !== catalogIds.length ||
  loaderIds.some((id, i) => id !== catalogIds[i])
) {
  throw new Error(
    "src/lib/scenarios/loaders.ts ne couvre pas toutes les leçons du " +
      "catalogue (" +
      loaderIds.length +
      " chargeurs pour " +
      catalogIds.length +
      " leçons). Exécutez `npm run sync:lessons`.",
  );
}

/** Charge la simulation d'une leçon (undefined si l'identifiant est inconnu). */
export function loadScenario(id: string): Promise<AnyScenario | undefined> {
  const loader = LOADERS[id];
  return loader ? loader() : Promise.resolve(undefined);
}
