import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_LANG, SITE_NAME, absoluteUrl, openGraph, twitterCard } from "@/lib/site";

const PATH = "/reference";
const DESCRIPTION =
  "Glossaire, syntaxe (pseudocode, C, Python) et notions de complexité utilisées dans les simulations AlgoLab.";

export const metadata: Metadata = {
  title: "Référence",
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: openGraph({ path: PATH, title: "Référence", description: DESCRIPTION }),
  twitter: twitterCard({ title: "Référence", description: DESCRIPTION }),
};

const REFERENCE_JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Référence",
    url: absoluteUrl(PATH),
    inLanguage: SITE_LANG,
    description: DESCRIPTION,
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: absoluteUrl("/"),
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Référence", item: absoluteUrl(PATH) },
    ],
  },
];

const SYNTAX: { concept: string; pseudo: string; c: string; py: string }[] = [
  {
    concept: "Déclarer une variable",
    pseudo: "x ← 5",
    c: "int x = 5;",
    py: "x = 5",
  },
  {
    concept: "Lire une valeur",
    pseudo: "LIRE(x)",
    c: 'scanf("%d", &x);',
    py: "x = int(input())",
  },
  {
    concept: "Afficher une valeur",
    pseudo: "ÉCRIRE(x)",
    c: "printf(\"%d\\n\", x);",
    py: "print(x)",
  },
  {
    concept: "Boucle pour",
    pseudo: "POUR i DE 0 À n-1 FAIRE\n  ...",
    c: "for (int i = 0; i < n; i++) { ... }",
    py: "for i in range(n):\n    ...",
  },
  {
    concept: "Boucle tant que",
    pseudo: "TANT QUE condition FAIRE\n  ...",
    c: "while (condition) { ... }",
    py: "while condition:\n    ...",
  },
  {
    concept: "Condition",
    pseudo: "SI condition ALORS\n  ...\nSINON\n  ...",
    c: "if (condition) { ... } else { ... }",
    py: "if condition:\n    ...\nelse:\n    ...",
  },
  {
    concept: "Tableau (indice à 0)",
    pseudo: "T[0] ← 1",
    c: "int T[n]; T[0] = 1;",
    py: "T = [0] * n\nT[0] = 1",
  },
  {
    concept: "Fin d'algorithme",
    pseudo: "FIN",
    c: "return 0;",
    py: "# fin",
  },
];

const COMPLEXITY: { name: string; exemple: string; n10: string; n100: string }[] = [
  { name: "O(1) — constant", exemple: "Accès à T[i]", n10: "1", n100: "1" },
  { name: "O(n) — linéaire", exemple: "Recherche séquentielle", n10: "10", n100: "100" },
  { name: "O(n²) — quadratique", exemple: "Tri à bulles", n10: "100", n100: "10 000" },
  { name: "O(log n) — logarithmique", exemple: "Recherche dichotomique", n10: "≈ 3", n100: "≈ 7" },
];

const GLOSSARY: { term: string; def: string }[] = [
  { term: "Algorithme", def: "Suite finie et non ambiguë d'instructions qui résout un problème." },
  { term: "Variable", def: "Emplacement nommé qui stocke une valeur pouvant changer au cours de l'exécution." },
  { term: "Tableau", def: "Structure de données qui contient une suite de valeurs indexées à partir de 0." },
  { term: "Matrice", def: "Tableau à deux dimensions : lignes et colonnes." },
  { term: "Itération", def: "Une passe complète d'une boucle." },
  { term: "Comparaison", def: "Test entre deux valeurs (>, <, =…) utilisé par les tris et recherches." },
  { term: "Échange (swap)", def: "Permutation de deux valeurs, typiquement deux cases d'un tableau." },
  { term: "Complexité", def: "Mesure de l'évolution du nombre d'opérations selon la taille des données." },
];

export default function ReferencePage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 md:px-6 md:py-12">
      <JsonLd data={REFERENCE_JSON_LD} />
      <header className="mb-8">
        <span className="chip">Mémento</span>
        <h1 className="mt-3 font-title text-3xl font-bold md:text-4xl">
          Référence
        </h1>
        <p className="mt-2 max-w-2xl text-muted">
          Les notions utilisées dans les simulations, la syntaxe correspondante
          en pseudocode, en C et en Python, et un aperçu des complexités.
        </p>
      </header>

      <section aria-labelledby="glossaire" className="mb-12">
        <h2 id="glossaire" className="font-title text-xl font-bold md:text-2xl">
          Glossaire
        </h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {GLOSSARY.map((g) => (
            <div key={g.term} className="card p-4">
              <dt className="font-title text-base font-bold text-accent-ink">
                {g.term}
              </dt>
              <dd className="mt-1 text-sm leading-relaxed text-muted">{g.def}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="syntaxe" className="mb-12">
        <h2 id="syntaxe" className="font-title text-xl font-bold md:text-2xl">
          Syntaxe : pseudocode, C, Python
        </h2>
        <div className="scroll-area mt-4 overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-line bg-ivory/80">
              <tr>
                <th scope="col" className="px-3 py-2.5 font-bold text-navy">
                  Concept
                </th>
                <th scope="col" className="px-3 py-2.5 font-bold text-navy">
                  Pseudocode
                </th>
                <th scope="col" className="px-3 py-2.5 font-bold text-navy">
                  C
                </th>
                <th scope="col" className="px-3 py-2.5 font-bold text-navy">
                  Python
                </th>
              </tr>
            </thead>
            <tbody>
              {SYNTAX.map((row) => (
                <tr key={row.concept} className="border-b border-line/70 last:border-0">
                  <th
                    scope="row"
                    className="px-3 py-2.5 align-top font-semibold text-navy"
                  >
                    {row.concept}
                  </th>
                  <td className="px-3 py-2.5 align-top font-mono text-[12px] text-navy-soft">
                    {row.pseudo}
                  </td>
                  <td className="px-3 py-2.5 align-top font-mono text-[12px] text-navy-soft">
                    {row.c}
                  </td>
                  <td className="px-3 py-2.5 align-top font-mono text-[12px] text-navy-soft">
                    {row.py}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs font-semibold text-muted sm:hidden">
          Faites glisser le tableau vers la droite →
        </p>
      </section>

      <section aria-labelledby="complexite">
        <h2 id="complexite" className="font-title text-xl font-bold md:text-2xl">
          Complexité (aperçu)
        </h2>
        <div className="scroll-area mt-4 overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-line bg-ivory/80">
              <tr>
                <th scope="col" className="px-3 py-2.5 font-bold text-navy">
                  Notation
                </th>
                <th scope="col" className="px-3 py-2.5 font-bold text-navy">
                  Exemple
                </th>
                <th scope="col" className="px-3 py-2.5 font-bold text-navy">
                  n = 10
                </th>
                <th scope="col" className="px-3 py-2.5 font-bold text-navy">
                  n = 100
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPLEXITY.map((row) => (
                <tr key={row.name} className="border-b border-line/70 last:border-0">
                  <th scope="row" className="px-3 py-2.5 font-semibold text-navy">
                    {row.name}
                  </th>
                  <td className="px-3 py-2.5 text-muted">{row.exemple}</td>
                  <td className="px-3 py-2.5 font-mono text-navy-soft">{row.n10}</td>
                  <td className="px-3 py-2.5 font-mono text-navy-soft">{row.n100}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs font-semibold text-muted sm:hidden">
          Faites glisser le tableau vers la droite →
        </p>
        <p className="mt-4 text-sm text-muted">
          Retrouvez ces algorithmes en action dans{" "}
          <Link
            href="/lecons"
            className="font-semibold text-accent-ink underline-offset-4 hover:underline"
          >
            toutes les leçons
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
