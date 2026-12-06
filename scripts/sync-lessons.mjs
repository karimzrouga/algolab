#!/usr/bin/env node
/**
 * Régénère les deux fichiers légers dérivés des simulations :
 *
 *   - src/lib/scenarios/catalog.ts  → métadonnées des leçons (numéro, titre,
 *     catégorie, objectif) utilisées par les composants client ;
 *   - src/lib/scenarios/loaders.ts  → imports dynamiques, pour que chaque
 *     leçon ne charge que son propre module au navigateur.
 *
 * À lancer après avoir ajouté une leçon ou modifié une métadonnée :
 *
 *     npm run sync:lessons
 *
 * `next build` vérifie la cohérence et échoue si un fichier a été oublié.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "src", "lib", "scenarios");

const META_FILES = [
  "index.ts",
  "types.ts",
  "codegen.ts",
  "catalog.ts",
  "loaders.ts",
];

const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");
const sources = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".ts") && !META_FILES.includes(f));

/* ------------------------------------------------------------------ */
/* 1. Métadonnées : id, lesson, title, category, objective            */
/* ------------------------------------------------------------------ */

const lessons = [];

for (const file of sources) {
  const src = read(file);
  const re = /^\s{2}id:\s*"([^"]+)",/gm;
  let m;
  while ((m = re.exec(src))) {
    const win = src.slice(m.index, m.index + 900);
    const lesson = /lesson:\s*(\d+),/.exec(win);
    const title = /title:\s*"((?:[^"\\]|\\.)*)",/.exec(win);
    const category = /category:\s*"([^"]+)",/.exec(win);
    const objective = /objective:\s*\n?\s*"((?:[^"\\]|\\.)*)",/.exec(win);
    if (!lesson || !title || !category || !objective) {
      throw new Error(`Métadonnée incomplète dans ${file} pour « ${m[1]} »`);
    }
    lessons.push({
      lesson: Number(lesson[1]),
      id: m[1],
      title: title[1],
      category: category[1],
      objective: objective[1],
    });
  }
}

lessons.sort((a, b) => a.lesson - b.lesson);

const fail = (msg) => {
  console.error(`✖ ${msg}`);
  process.exit(1);
};

if (lessons.length === 0) fail("aucune leçon détectée dans les sources");
const ids = new Set(lessons.map((l) => l.id));
if (ids.size !== lessons.length) fail("identifiants de leçon dupliqués");
lessons.forEach((l, i) => {
  if (l.lesson !== i + 1)
    fail(`numérotation discontinue : leçon ${l.lesson} trouvée, ${i + 1} attendue`);
});

/* ------------------------------------------------------------------ */
/* 2. Chargeurs : id → import dynamique du module                     */
/* ------------------------------------------------------------------ */

const loaders = [];

for (const file of sources) {
  const src = read(file);
  const re = /export const (\w+):\s*Scenario/g;
  let m;
  while ((m = re.exec(src))) {
    const win = src.slice(m.index, m.index + 900);
    const id = /\bid:\s*"([^"]+)",/.exec(win);
    if (!id) throw new Error(`Aucun identifiant pour ${m[1]} dans ${file}`);
    loaders.push({
      id: id[1],
      name: m[1],
      module: file.replace(/\.ts$/, ""),
      lesson: Number((/lesson:\s*(\d+),/.exec(win) ?? [])[1] ?? 0),
    });
  }
}

loaders.sort((a, b) => a.lesson - b.lesson);
if (loaders.length !== lessons.length)
  fail(
    `${loaders.length} chargeurs pour ${lessons.length} leçons : ` +
      "une simulation n'est pas exportée avec `export const … : Scenario`",
  );

const loaderIds = new Set(loaders.map((l) => l.id));
for (const l of lessons) {
  if (!loaderIds.has(l.id)) fail(`aucun chargeur pour la leçon « ${l.id} »`);
}

/* ------------------------------------------------------------------ */
/* 3. Écriture                                                        */
/* ------------------------------------------------------------------ */

const quote = (s) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

const catalog = `import type { CategoryId, Lesson } from "./types";

/**
 * Catalogue léger des leçons : métadonnées uniquement (numéro, titre,
 * catégorie, objectif), sans le code des simulations.
 *
 * Les composants client (barre latérale, en-tête, liste des leçons,
 * carrousel, reprise) importent ce module pour éviter d'embarquer les 64
 * simulations dans le bundle de toutes les pages. La cohérence avec
 * \`SCENARIOS\` est vérifiée au chargement de \`./index\`.
 */
export const CATALOG: readonly Lesson[] = [
${lessons
  .map(
    (l) =>
      "  {\n" +
      `    lesson: ${l.lesson},\n` +
      `    id: ${quote(l.id)},\n` +
      `    title: ${quote(l.title)},\n` +
      `    category: ${quote(l.category)},\n` +
      `    objective: ${quote(l.objective)},\n` +
      "  },",
  )
  .join("\n")}
];

/** Nombre total de leçons. */
export const TOTAL_LESSONS: number = CATALOG.length;

/** Liste complète des leçons, triée par numéro. */
export function lessons(): Lesson[] {
  return CATALOG.slice();
}

/** Leçon par identifiant (undefined si inconnue). */
export function lessonById(id: string): Lesson | undefined {
  return CATALOG.find((l) => l.id === id);
}

/** Leçons d'une catégorie, triées par numéro. */
export function lessonsOfCategory(category: CategoryId): Lesson[] {
  return CATALOG.filter((l) => l.category === category);
}

/** Progression d'une catégorie : leçons terminées / leçons totales. */
export function categoryProgress(
  category: CategoryId,
  completed: Record<string, number>,
): { done: number; total: number } {
  const list = lessonsOfCategory(category);
  const done = list.filter((l) => (completed[l.id] ?? 0) >= 100).length;
  return { done, total: list.length };
}
`;

const loaderLines = loaders
  .map(
    (l) =>
      `  ${quote(l.id)}: () =>\n` +
      `    import("./${l.module}").then((m) => m.${l.name}),`,
  )
  .join("\n");

const loaderFile = `import type { AnyScenario } from "./index";
import { CATALOG } from "./catalog";

/**
 * Chargement à la demande des simulations.
 *
 * Chaque leçon n'embarque que le module de sa propre catégorie dans le
 * bundle du navigateur, au lieu des ${lessons.length} simulations d'un seul bloc. La
 * table reste légère : elle ne contient que des fonctions renvoyant un
 * \`import()\`, qui devient un fichier distinct au build.
 *
 * Régénéré par \`npm run sync:lessons\`.
 */
const LOADERS: Record<string, () => Promise<AnyScenario>> = {
${loaderLines}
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
      " leçons). Exécutez \`npm run sync:lessons\`.",
  );
}

/** Charge la simulation d'une leçon (undefined si l'identifiant est inconnu). */
export function loadScenario(id: string): Promise<AnyScenario | undefined> {
  const loader = LOADERS[id];
  return loader ? loader() : Promise.resolve(undefined);
}
`;

const write = (name, content) => {
  const target = path.join(dir, name);
  const before = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : null;
  if (before === content) {
    console.log(`= ${name} (inchangé)`);
    return;
  }
  fs.writeFileSync(target, content, "utf8");
  console.log(`✓ ${name} régénéré`);
};

write("catalog.ts", catalog);
write("loaders.ts", loaderFile);
console.log(`${lessons.length} leçons — ${new Set(lessons.map((l) => l.category)).size} catégories`);
