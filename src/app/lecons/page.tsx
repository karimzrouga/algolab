import type { Metadata } from "next";
import { LessonsList } from "@/components/lessons/LessonsList";

export const metadata: Metadata = {
  title: "Toutes les leçons",
  description:
    "Parcourez toutes les leçons d'AlgoLab : variables, conditions, boucles, procédures, fonctions, récursivité, pointeurs, tableaux, matrices, chaînes, enregistrements, listes chaînées, piles et files, arbres binaires, tris et recherches.",
};

export default function LessonsPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <header className="mb-8">
        <span className="chip">Catalogue</span>
        <h1 className="mt-3 font-title text-3xl font-bold md:text-4xl">
          Toutes les leçons
        </h1>
        <p className="mt-2 max-w-2xl text-muted">
          Cinquante-sept leçons guidées, chacune avec une simulation
          interactive, un pseudocode et des exemples en C, Python, Java,
          TypeScript et JavaScript. Votre progression est enregistrée
          automatiquement dans ce navigateur.
        </p>
      </header>
      <LessonsList />
    </div>
  );
}
