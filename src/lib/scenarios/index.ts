import type { CategoryId, Scenario } from "./types";
import { CATALOG } from "./catalog";
import {
  affecterUneValeur,
  casterUneValeur,
  comprendreUneVariable,
  evaluerUneExpression,
  initialiserUneVariable,
  permuterDesVariables,
} from "./variables";
import {
  structureElseIf,
  structureIf,
  structureIfElse,
} from "./conditions";
import {
  etLogique,
  expressionComposee,
  negationLogique,
  ouLogique,
} from "./logique";
import {
  boucleFaireTantQue,
  bouclePour,
  boucleTantQue,
} from "./boucles";
import {
  appelProcedure,
  definitionProcedure,
  procedureParametres,
} from "./procedures";
import {
  appelFonction,
  definitionFonction,
  procedureVsFonction,
} from "./fonctions";
import { appelRecursif, casDeBase, pileAppels } from "./recursivite";
import {
  comprendreUnPointeur,
  echangeParPointeur,
  modifierViaPointeur,
} from "./pointeurs";
import { calculerUneSomme, parcourirUnTableau } from "./tableaux";
import { insererUnElement, supprimerUnElement } from "./tableau-operations";
import { trierUnTableau } from "./tableau-tri";
import {
  rechercheDichotomiqueTableau,
  rechercheSequentielleTableau,
} from "./tableau-recherche";
import { parcourirUneMatrice } from "./matrices";
import {
  insererDansUneMatrice,
  supprimerDansUneMatrice,
  trierLesLignes,
} from "./matrice-operations";
import {
  produitDeuxMatrices,
  sommeDeuxMatrices,
  transposeUneMatrice,
} from "./matrice-calculs";
import {
  rechercheDichotomiqueMatrice,
  rechercheSequentielleMatrice,
} from "./matrice-recherche";
import { concatenerDeuxChaines, manipulerUneChaine } from "./chaines";
import {
  declarerUnEnregistrement,
  lireModifierUnChamp,
  tableauDenregistrements,
} from "./enregistrements";
import {
  insererUneListe,
  parcourirUneListe,
  parcourirUneListeDouble,
  supprimerUneListeDouble,
} from "./listes";
import { triABulles, triParInsertion, triParSelection } from "./tri";
import { rechercheDichotomique, rechercheSequentielle } from "./recherche";
import { empilerEtDepiler, enfilerEtDefiler, inverserAvecUnePile } from "./piles";
import {
  chercherDansUnArbre,
  insererDansUnArbre,
  parcourirUnArbre,
} from "./arbres";
import {
  parcourirEnLargeur,
  parcourirEnProfondeur,
  plusCourtChemin,
  representerUnGraphe,
} from "./graphes";
import {
  exponentiationRapide,
  triFusion,
  triRapide,
} from "./diviser";

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Scénario dont l'entrée typée est masquée (utilisé par l'interface). */
export type AnyScenario = Scenario<any>;

/** Registre de toutes les simulations, triées par numéro de leçon. */
export const SCENARIOS: AnyScenario[] = [
  comprendreUneVariable,
  initialiserUneVariable,
  affecterUneValeur,
  permuterDesVariables,
  casterUneValeur,
  evaluerUneExpression,
  structureIf,
  structureIfElse,
  structureElseIf,
  etLogique,
  ouLogique,
  negationLogique,
  expressionComposee,
  bouclePour,
  boucleTantQue,
  boucleFaireTantQue,
  definitionProcedure,
  procedureParametres,
  appelProcedure,
  definitionFonction,
  appelFonction,
  procedureVsFonction,
  appelRecursif,
  pileAppels,
  casDeBase,
  comprendreUnPointeur,
  modifierViaPointeur,
  echangeParPointeur,
  parcourirUnTableau,
  calculerUneSomme,
  insererUnElement,
  supprimerUnElement,
  trierUnTableau,
  rechercheSequentielleTableau,
  rechercheDichotomiqueTableau,
  parcourirUneMatrice,
  trierLesLignes,
  insererDansUneMatrice,
  supprimerDansUneMatrice,
  sommeDeuxMatrices,
  transposeUneMatrice,
  produitDeuxMatrices,
  rechercheSequentielleMatrice,
  rechercheDichotomiqueMatrice,
  manipulerUneChaine,
  concatenerDeuxChaines,
  declarerUnEnregistrement,
  lireModifierUnChamp,
  tableauDenregistrements,
  parcourirUneListe,
  insererUneListe,
  parcourirUneListeDouble,
  supprimerUneListeDouble,
  empilerEtDepiler,
  enfilerEtDefiler,
  inverserAvecUnePile,
  parcourirUnArbre,
  chercherDansUnArbre,
  insererDansUnArbre,
  triABulles,
  triParSelection,
  triParInsertion,
  rechercheSequentielle,
  rechercheDichotomique,
  representerUnGraphe,
  parcourirEnLargeur,
  parcourirEnProfondeur,
  plusCourtChemin,
  triFusion,
  triRapide,
  exponentiationRapide,
].sort((a, b) => a.lesson - b.lesson);

export const TOTAL_LESSONS = SCENARIOS.length;

export function getScenario(id: string): AnyScenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}

export function scenariosOfCategory(category: CategoryId): AnyScenario[] {
  return SCENARIOS.filter((s) => s.category === category);
}

export function firstScenarioOfCategory(category: CategoryId): AnyScenario {
  const list = scenariosOfCategory(category);
  return list[0] ?? SCENARIOS[0];
}

/**
 * Vérifie que le catalogue léger (importé par les composants client afin de
 * ne pas embarquer toutes les simulations dans leur bundle) décrit
 * exactement les mêmes leçons que ce registre complet.
 *
 * Appelé par `generateStaticParams` : si une métadonnée est modifiée d'un
 * seul côté, `next build` échoue au lieu de livrer un site incohérent.
 * Régénérez les fichiers avec `npm run sync:lessons`.
 */
export function assertCatalogConsistent(): void {
  const describe = (l: {
    lesson: number;
    id: string;
    title: string;
    category: string;
    objective: string;
  }) => `${l.lesson}|${l.id}|${l.title}|${l.category}|${l.objective}`;

  const fromCatalog = CATALOG.map(describe);
  const fromScenarios = SCENARIOS.map(describe);

  if (
    fromCatalog.length !== fromScenarios.length ||
    fromCatalog.some((line, i) => line !== fromScenarios[i])
  ) {
    const i = fromCatalog.findIndex(
      (line, index) => line !== fromScenarios[index],
    );
    throw new Error(
      "Le catalogue léger (src/lib/scenarios/catalog.ts) ne correspond pas " +
        "aux simulations : écart dès la leçon " +
        (i + 1) +
        " — catalogue « " +
        (fromCatalog[i] ?? "absent") +
        " » / registre « " +
        (fromScenarios[i] ?? "absent") +
        " ». Exécutez `npm run sync:lessons`.",
    );
  }
}

export { categoryProgress, lessons } from "./catalog";
