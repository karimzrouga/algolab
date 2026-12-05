import type { CategoryId, Lesson, Scenario } from "./types";
import {
  affecterUneValeur,
  comprendreUneVariable,
  evaluerUneExpression,
  initialiserUneVariable,
} from "./variables";
import {
  structureElseIf,
  structureIf,
  structureIfElse,
} from "./conditions";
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
import { manipulerUneChaine } from "./chaines";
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
  evaluerUneExpression,
  structureIf,
  structureIfElse,
  structureElseIf,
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

export function lessons(): Lesson[] {
  return SCENARIOS.map((s) => ({
    lesson: s.lesson,
    id: s.id,
    title: s.title,
    category: s.category,
    objective: s.objective,
  }));
}

export function scenariosOfCategory(category: CategoryId): AnyScenario[] {
  return SCENARIOS.filter((s) => s.category === category);
}

export function firstScenarioOfCategory(category: CategoryId): AnyScenario {
  const list = scenariosOfCategory(category);
  return list[0] ?? SCENARIOS[0];
}

export function categoryProgress(
  category: CategoryId,
  completed: Record<string, number>,
): { done: number; total: number } {
  const list = scenariosOfCategory(category);
  const done = list.filter((s) => (completed[s.id] ?? 0) >= 100).length;
  return { done, total: list.length };
}
