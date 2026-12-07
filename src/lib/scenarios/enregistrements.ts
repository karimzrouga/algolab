import {
  parseNumber,
  parseNumberList,
  parseText,
} from "@/lib/simulation/inputs";
import { recorder, type FrameContent } from "@/lib/simulation/record";
import type { AuxVar, RecordField, RecordFrame, RecordInstance } from "@/lib/simulation/types";
import { L, type Scenario } from "./types";

/** Champ non initialisé (∅) du type déclaré. */
const field = (name: string, type: string): RecordField => ({
  name,
  type,
  value: null,
  initialized: false,
});

/** Instance dont les champs sont clonés (jamais de référence partagée). */
const instance = (name: string, fields: RecordField[]): RecordInstance => ({
  name,
  fields: fields.map((f) => ({ ...f })),
});

/** Contenu d'image ; toutes les instances sont clonées à chaque image. */
const content = (
  typeName: string,
  instances: RecordInstance[],
  extra: Partial<FrameContent<RecordFrame>> = {},
): FrameContent<RecordFrame> => ({
  typeName,
  instances: instances.map((inst) => ({
    name: inst.name,
    fields: inst.fields.map((f) => ({ ...f })),
  })),
  activeInstance: null,
  activeField: null,
  change: null,
  aux: [],
  ...extra,
});

const pair = (name: string, value: string | number): AuxVar => ({
  name,
  value: String(value),
});

/** Affiche une valeur comme dans les sorties : chaînes entre "…", nombres bruts. */
const show = (v: string | number): string =>
  typeof v === "string" ? `"${v}"` : String(v);

/** Caractères interdits : ils casseraient les exemples de code générés. */
const hasForbiddenChars = (s: string): boolean =>
  s.includes('"') || s.includes("\\") || s.includes("`");

const forbiddenError = (label: string): { ok: false; errors: string[] } => ({
  ok: false,
  errors: [`Le champ ${label} ne doit contenir ni guillemet double, ni antislash, ni accent grave.`],
});

/* ------------------------------------------------------------------ */
/* 47. Déclarer un enregistrement                                      */
/* ------------------------------------------------------------------ */

interface DeclarerInput {
  nom: string;
  age: number;
  moyenne: number;
}

export const declarerUnEnregistrement: Scenario<DeclarerInput> = {
  id: "declarer-un-enregistrement",
  lesson: 47,
  title: "Déclarer un enregistrement",
  category: "enregistrements",
  objective:
    "Un enregistrement regroupe sous un même nom plusieurs champs de types différents. On déclare un type, on crée une instance, puis on affecte chaque champ un par un.",
  fields: [
    {
      key: "nom",
      label: "Valeur du champ nom",
      kind: "text",
      placeholder: "Amina",
      help: "1 à 20 caractères, sans guillemets doubles.",
    },
    {
      key: "age",
      label: "Valeur du champ age (entier)",
      kind: "text",
      placeholder: "20",
      help: "Entier de 1 à 120.",
    },
    {
      key: "moyenne",
      label: "Valeur du champ moyenne (réel)",
      kind: "text",
      placeholder: "15.5",
      help: "Nombre de 0 à 20 (virgule ou point acceptés).",
    },
  ],
  defaults: { nom: "Amina", age: "20", moyenne: "15.5" },
  validate(raw) {
    const nom = parseText(raw.nom ?? "", {
      label: "la valeur du champ nom",
      min: 1,
      max: 20,
    });
    if (!nom.ok) return nom;
    if (hasForbiddenChars(nom.value)) return forbiddenError("nom");
    const age = parseNumber(raw.age ?? "", {
      label: "l'âge",
      integers: true,
      min: 1,
      max: 120,
    });
    if (!age.ok) return age;
    const moyenne = parseNumber(raw.moyenne ?? "", {
      label: "la moyenne",
      min: 0,
      max: 20,
    });
    if (!moyenne.ok) return moyenne;
    return { ok: true, value: { nom: nom.value, age: age.value, moyenne: moyenne.value } };
  },
  generate(input) {
    const r = recorder<RecordFrame>("record");
    const { nom, age, moyenne } = input;
    const e = instance("e", [
      field("nom", "chaîne"),
      field("age", "entier"),
      field("moyenne", "réel"),
    ]);

    r.push(
      "type",
      "On déclare le type Etudiant : il regroupe 3 champs (nom : chaîne, age : entier, moyenne : réel).",
      content("Etudiant", [e]),
    );

    r.push(
      "create",
      "Création de l'instance e de type Etudiant : les 3 champs existent mais ne sont pas encore initialisés (∅).",
      content("Etudiant", [e], { activeInstance: 0 }),
    );

    e.fields[0].value = nom;
    e.fields[0].initialized = true;
    r.push(
      "assign-nom",
      `e.nom ← ${show(nom)} : on remplit le premier champ (type chaîne).`,
      content("Etudiant", [e], {
        activeInstance: 0,
        activeField: "nom",
        change: { instance: 0, field: "nom", from: "∅", to: show(nom) },
      }),
    );
    r.bump("assignments");

    e.fields[1].value = age;
    e.fields[1].initialized = true;
    r.push(
      "assign-age",
      `e.age ← ${age} : le champ age attend un entier.`,
      content("Etudiant", [e], {
        activeInstance: 0,
        activeField: "age",
        change: { instance: 0, field: "age", from: "∅", to: String(age) },
      }),
    );
    r.bump("assignments");

    e.fields[2].value = moyenne;
    e.fields[2].initialized = true;
    r.push(
      "assign-moyenne",
      `e.moyenne ← ${moyenne} : le champ moyenne attend un réel.`,
      content("Etudiant", [e], {
        activeInstance: 0,
        activeField: "moyenne",
        change: { instance: 0, field: "moyenne", from: "∅", to: String(moyenne) },
      }),
    );
    r.bump("assignments");

    r.print(`e.nom = ${show(nom)}`);
    r.print(`e.age = ${age}`);
    r.print(`e.moyenne = ${moyenne}`);
    r.push(
      "affiche",
      `Lecture des 3 champs : nom = ${show(nom)}, age = ${age}, moyenne = ${moyenne}.`,
      content("Etudiant", [e], { activeInstance: 0 }),
    );
    r.bump("reads", 3);

    r.push(
      "end",
      `Terminé : l'enregistrement e contient { nom : ${show(nom)}, age : ${age}, moyenne : ${moyenne} }.`,
      content("Etudiant", [e]),
    );

    return r.frames;
  },
  code(input) {
    const { nom, age, moyenne } = input;
    const pyNom = nom.replace(/'/g, "\\'");
    return {
      Pseudocode: [
        L("Début"),
        L("type Etudiant :", "type"),
        L("  nom : chaîne", "type"),
        L("  age : entier", "type"),
        L("  moyenne : réel", "type"),
        L("fin type", "type"),
        L("e : Etudiant", "create"),
        L(`e.nom ← ${show(nom)}`, "assign-nom"),
        L(`e.age ← ${age}`, "assign-age"),
        L(`e.moyenne ← ${moyenne}`, "assign-moyenne"),
        L("ecrire(e.nom, e.age, e.moyenne)", "affiche"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#include <string.h>"),
        L(""),
        L("typedef struct {", "type"),
        L("    char nom[20];", "type"),
        L("    int age;", "type"),
        L("    double moyenne;", "type"),
        L("} Etudiant;", "type"),
        L(""),
        L("int main(void) {"),
        L("    Etudiant e;", "create"),
        L(`    strcpy(e.nom, "${nom}");`, "assign-nom"),
        L(`    e.age = ${age};`, "assign-age"),
        L(`    e.moyenne = ${moyenne};`, "assign-moyenne"),
        L('    printf("e.nom = \\"%s\\"\\n", e.nom);', "affiche"),
        L('    printf("e.age = %d\\n", e.age);', "affiche"),
        L('    printf("e.moyenne = %g\\n", e.moyenne);', "affiche"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("# type Etudiant : {nom: str, age: int, moyenne: float}", "type"),
        L('e = {"nom": "", "age": 0, "moyenne": 0.0}   # instance vide', "create"),
        L(`e["nom"] = ${show(nom)}`, "assign-nom"),
        L(`e["age"] = ${age}`, "assign-age"),
        L(`e["moyenne"] = ${moyenne}`, "assign-moyenne"),
        L(`print('e.nom = "${pyNom}"')`, "affiche"),
        L(`print('e.age = ${age}')`, "affiche"),
        L(`print('e.moyenne = ${moyenne}')`, "affiche", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static class Etudiant {", "type"),
        L("        String nom;", "type"),
        L("        int age;", "type"),
        L("        double moyenne;", "type"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L("        Etudiant e = new Etudiant();", "create"),
        L(`        e.nom = ${show(nom)};`, "assign-nom"),
        L(`        e.age = ${age};`, "assign-age"),
        L(`        e.moyenne = ${moyenne};`, "assign-moyenne"),
        L('        System.out.println("e.nom = \\"" + e.nom + "\\"");', "affiche"),
        L('        System.out.println("e.age = " + e.age);', "affiche"),
        L('        System.out.println("e.moyenne = " + e.moyenne);', "affiche", "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("interface Etudiant {", "type"),
        L("  nom: string;", "type"),
        L("  age: number;", "type"),
        L("  moyenne: number;", "type"),
        L("}", "type"),
        L('const e: Etudiant = { nom: "", age: 0, moyenne: 0 };', "create"),
        L(`e.nom = ${show(nom)};`, "assign-nom"),
        L(`e.age = ${age};`, "assign-age"),
        L(`e.moyenne = ${moyenne};`, "assign-moyenne"),
        L('console.log(`e.nom = "${e.nom}"`);', "affiche"),
        L('console.log(`e.age = ${e.age}`);', "affiche"),
        L('console.log(`e.moyenne = ${e.moyenne}`);', "affiche", "end"),
      ],
      JavaScript: [
        L("// type Etudiant : {nom: string, age: number, moyenne: number}", "type"),
        L("const e = { nom: \"\", age: 0, moyenne: 0 };", "create"),
        L(`e.nom = ${show(nom)};`, "assign-nom"),
        L(`e.age = ${age};`, "assign-age"),
        L(`e.moyenne = ${moyenne};`, "assign-moyenne"),
        L('console.log(`e.nom = "${e.nom}"`);', "affiche"),
        L('console.log(`e.age = ${e.age}`);', "affiche"),
        L('console.log(`e.moyenne = ${e.moyenne}`);', "affiche", "end"),
      ],
    };
  },
  counters: ["assignments", "reads"],
  inputHint: "les valeurs des champs de e",
};

/* ------------------------------------------------------------------ */
/* 48. Lire et modifier un champ                                       */
/* ------------------------------------------------------------------ */

interface ModifierInput {
  nom: string;
  age: number;
  moyenne: number;
  nouvelleMoyenne: number;
}

export const lireModifierUnChamp: Scenario<ModifierInput> = {
  id: "lire-modifier-un-champ",
  lesson: 48,
  title: "Lire et modifier un champ",
  category: "enregistrements",
  objective:
    "Les champs se lisent et se modifient avec l'opérateur « . » : on lit e.nom, e.age et e.moyenne, puis on remplace l'ancienne moyenne par une nouvelle valeur.",
  fields: [
    {
      key: "nom",
      label: "Valeur initiale du champ nom",
      kind: "text",
      placeholder: "Amina",
      help: "1 à 20 caractères, sans guillemets doubles.",
    },
    {
      key: "age",
      label: "Valeur initiale du champ age (entier)",
      kind: "text",
      placeholder: "20",
      help: "Entier de 1 à 120.",
    },
    {
      key: "moyenne",
      label: "Valeur initiale du champ moyenne (réel)",
      kind: "text",
      placeholder: "15.5",
      help: "Nombre de 0 à 20 (virgule ou point acceptés).",
    },
    {
      key: "nouvelleMoyenne",
      label: "Nouvelle valeur du champ moyenne",
      kind: "text",
      placeholder: "17",
      help: "Nombre de 0 à 20 qui remplacera l'ancienne moyenne.",
    },
  ],
  defaults: {
    nom: "Amina",
    age: "20",
    moyenne: "15.5",
    nouvelleMoyenne: "17",
  },
  validate(raw) {
    const nom = parseText(raw.nom ?? "", {
      label: "la valeur initiale du champ nom",
      min: 1,
      max: 20,
    });
    if (!nom.ok) return nom;
    if (hasForbiddenChars(nom.value)) return forbiddenError("nom");
    const age = parseNumber(raw.age ?? "", {
      label: "l'âge",
      integers: true,
      min: 1,
      max: 120,
    });
    if (!age.ok) return age;
    const moyenne = parseNumber(raw.moyenne ?? "", {
      label: "la moyenne initiale",
      min: 0,
      max: 20,
    });
    if (!moyenne.ok) return moyenne;
    const nouvelleMoyenne = parseNumber(raw.nouvelleMoyenne ?? "", {
      label: "la nouvelle moyenne",
      min: 0,
      max: 20,
    });
    if (!nouvelleMoyenne.ok) return nouvelleMoyenne;
    return {
      ok: true,
      value: {
        nom: nom.value,
        age: age.value,
        moyenne: moyenne.value,
        nouvelleMoyenne: nouvelleMoyenne.value,
      },
    };
  },
  generate(input) {
    const r = recorder<RecordFrame>("record");
    const { nom, age, moyenne, nouvelleMoyenne } = input;
    const e = instance("e", [
      field("nom", "chaîne"),
      field("age", "entier"),
      field("moyenne", "réel"),
    ]);
    e.fields[0].value = nom;
    e.fields[0].initialized = true;
    e.fields[1].value = age;
    e.fields[1].initialized = true;
    e.fields[2].value = moyenne;
    e.fields[2].initialized = true;

    r.push(
      "create",
      `L'enregistrement e est déjà rempli : nom = ${show(nom)}, age = ${age}, moyenne = ${moyenne}.`,
      content("Etudiant", [e], { activeInstance: 0 }),
    );

    r.print(`e.nom = ${show(nom)}`);
    r.push(
      "lire-nom",
      `On lit le champ nom avec e.nom : ${show(nom)}.`,
      content("Etudiant", [e], { activeInstance: 0, activeField: "nom" }),
    );
    r.bump("reads");

    r.print(`e.age = ${age}`);
    r.push(
      "lire-age",
      `On lit le champ age avec e.age : ${age}.`,
      content("Etudiant", [e], { activeInstance: 0, activeField: "age" }),
    );
    r.bump("reads");

    r.print(`e.moyenne = ${moyenne}`);
    r.push(
      "lire-moyenne",
      `On lit le champ moyenne avec e.moyenne : ${moyenne}.`,
      content("Etudiant", [e], { activeInstance: 0, activeField: "moyenne" }),
    );
    r.bump("reads");

    e.fields[2].value = nouvelleMoyenne;
    r.push(
      "modif",
      `e.moyenne ← ${nouvelleMoyenne} : on écrase l'ancienne valeur ${moyenne} par la nouvelle.`,
      content("Etudiant", [e], {
        activeInstance: 0,
        activeField: "moyenne",
        change: {
          instance: 0,
          field: "moyenne",
          from: String(moyenne),
          to: String(nouvelleMoyenne),
        },
      }),
    );
    r.bump("assignments");

    r.print(`e.moyenne = ${nouvelleMoyenne}`);
    r.push(
      "relire-moyenne",
      `Relecture : la moyenne de e vaut maintenant ${nouvelleMoyenne}.`,
      content("Etudiant", [e], { activeInstance: 0, activeField: "moyenne" }),
    );
    r.bump("reads");

    r.print(`e = { nom = ${show(nom)}, age = ${age}, moyenne = ${nouvelleMoyenne} }`);
    r.push(
      "end",
      `Terminé : e.nom et e.age sont inchangés, e.moyenne passe de ${moyenne} à ${nouvelleMoyenne}.`,
      content("Etudiant", [e]),
    );

    return r.frames;
  },
  code(input) {
    const { nom, age, moyenne, nouvelleMoyenne } = input;
    const pyNom = nom.replace(/'/g, "\\'");
    return {
      Pseudocode: [
        L("Début"),
        L(`e : Etudiant ← { nom : ${show(nom)}, age : ${age}, moyenne : ${moyenne} }`, "create"),
        L("ecrire(e.nom)", "lire-nom"),
        L("ecrire(e.age)", "lire-age"),
        L("ecrire(e.moyenne)", "lire-moyenne"),
        L(`e.moyenne ← ${nouvelleMoyenne}`, "modif"),
        L("ecrire(e.moyenne)", "relire-moyenne"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#include <string.h>"),
        L(""),
        L("typedef struct {"),
        L("    char nom[20];"),
        L("    int age;"),
        L("    double moyenne;"),
        L("} Etudiant;"),
        L(""),
        L("int main(void) {"),
        L("    Etudiant e;", "create"),
        L(`    strcpy(e.nom, "${nom}");`, "create"),
        L(`    e.age = ${age};`, "create"),
        L(`    e.moyenne = ${moyenne};`, "create"),
        L('    printf("e.nom = \\"%s\\"\\n", e.nom);', "lire-nom"),
        L('    printf("e.age = %d\\n", e.age);', "lire-age"),
        L('    printf("e.moyenne = %g\\n", e.moyenne);', "lire-moyenne"),
        L(`    e.moyenne = ${nouvelleMoyenne};`, "modif"),
        L('    printf("e.moyenne = %g\\n", e.moyenne);', "relire-moyenne"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L(`e = {"nom": "${pyNom}", "age": ${age}, "moyenne": ${moyenne}}`, "create"),
        L(`print('e.nom = "${pyNom}"')`, "lire-nom"),
        L(`print('e.age = ${age}')`, "lire-age"),
        L(`print('e.moyenne = ${moyenne}')`, "lire-moyenne"),
        L(`e["moyenne"] = ${nouvelleMoyenne}`, "modif"),
        L(`print('e.moyenne = ${nouvelleMoyenne}')`, "relire-moyenne", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static class Etudiant {"),
        L("        String nom;"),
        L("        int age;"),
        L("        double moyenne;"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L("        Etudiant e = new Etudiant();", "create"),
        L(`        e.nom = ${show(nom)};`, "create"),
        L(`        e.age = ${age};`, "create"),
        L(`        e.moyenne = ${moyenne};`, "create"),
        L('        System.out.println("e.nom = \\"" + e.nom + "\\"");', "lire-nom"),
        L('        System.out.println("e.age = " + e.age);', "lire-age"),
        L('        System.out.println("e.moyenne = " + e.moyenne);', "lire-moyenne"),
        L(`        e.moyenne = ${nouvelleMoyenne};`, "modif"),
        L('        System.out.println("e.moyenne = " + e.moyenne);', "relire-moyenne", "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("interface Etudiant {"),
        L("  nom: string;"),
        L("  age: number;"),
        L("  moyenne: number;"),
        L("}"),
        L(
          `const e: Etudiant = { nom: ${show(nom)}, age: ${age}, moyenne: ${moyenne} };`,
          "create",
        ),
        L('console.log(`e.nom = "${e.nom}"`);', "lire-nom"),
        L('console.log(`e.age = ${e.age}`);', "lire-age"),
        L('console.log(`e.moyenne = ${e.moyenne}`);', "lire-moyenne"),
        L(`e.moyenne = ${nouvelleMoyenne};`, "modif"),
        L('console.log(`e.moyenne = ${e.moyenne}`);', "relire-moyenne", "end"),
      ],
      JavaScript: [
        L(
          `const e = { nom: ${show(nom)}, age: ${age}, moyenne: ${moyenne} };`,
          "create",
        ),
        L('console.log(`e.nom = "${e.nom}"`);', "lire-nom"),
        L('console.log(`e.age = ${e.age}`);', "lire-age"),
        L('console.log(`e.moyenne = ${e.moyenne}`);', "lire-moyenne"),
        L(`e.moyenne = ${nouvelleMoyenne};`, "modif"),
        L('console.log(`e.moyenne = ${e.moyenne}`);', "relire-moyenne", "end"),
      ],
    };
  },
  counters: ["reads", "assignments"],
  inputHint: "l'enregistrement et la nouvelle moyenne",
};

/* ------------------------------------------------------------------ */
/* 49. Parcourir un tableau d'enregistrements                          */
/* ------------------------------------------------------------------ */

interface TableauInput {
  noms: string[];
  moyennes: number[];
}

export const tableauDenregistrements: Scenario<TableauInput> = {
  id: "tableau-denregistrements",
  lesson: 49,
  title: "Parcourir un tableau d'enregistrements",
  category: "enregistrements",
  objective:
    "Un tableau d'enregistrements stocke plusieurs fiches de même type. On l'initialise fiche par fiche, on le parcourt pour afficher chaque nom et moyenne, puis on calcule la moyenne de la classe.",
  fields: [
    {
      key: "noms",
      label: "Noms des étudiants (séparés par des virgules)",
      kind: "text",
      placeholder: "Amina, Brahim, Carla",
      help: "1 à 5 noms, sans guillemets doubles.",
    },
    {
      key: "moyennes",
      label: "Moyennes correspondantes (0 à 20)",
      kind: "text",
      placeholder: "12.5, 8, 15",
      help: "Exactement une moyenne par nom (virgule ou point acceptés).",
    },
  ],
  defaults: { noms: "Amina, Brahim, Carla", moyennes: "12.5, 8, 15" },
  validate(raw) {
    const segments = (raw.noms ?? "").split(",").map((s) => s.trim());
    if (segments.length === 1 && segments[0].length === 0) {
      return { ok: false, errors: ["Saisissez au moins un nom."] };
    }
    const noms: string[] = [];
    for (let i = 0; i < segments.length; i++) {
      if (segments[i].length === 0) {
        return {
          ok: false,
          errors: [`Le nom à la position ${i + 1} est vide (virgule en trop ?).`],
        };
      }
      const name = parseText(segments[i], {
        label: `le nom à la position ${i + 1}`,
        min: 1,
        max: 20,
      });
      if (!name.ok) return name;
      if (hasForbiddenChars(name.value)) return forbiddenError("nom");
      noms.push(name.value);
    }
    if (noms.length > 5) {
      return {
        ok: false,
        errors: [`Trop de noms : ${noms.length} saisis, maximum 5.`],
      };
    }
    const moyennes = parseNumberList(raw.moyennes ?? "", {
      label: "les moyennes",
      min: 0,
      max: 20,
    });
    if (!moyennes.ok) return moyennes;
    if (moyennes.value.length !== noms.length) {
      return {
        ok: false,
        errors: [
          `Il faut une moyenne par nom : ${noms.length} nom(s) pour ${moyennes.value.length} moyenne(s).`,
        ],
      };
    }
    return { ok: true, value: { noms, moyennes: moyennes.value } };
  },
  generate(input) {
    const r = recorder<RecordFrame>("record");
    const { noms, moyennes } = input;
    const n = noms.length;
    const students = noms.map((_, i) =>
      instance(`T[${i}]`, [field("nom", "chaîne"), field("moyenne", "réel")]),
    );

    r.push(
      "type",
      `On déclare le type Etudiant (nom : chaîne, moyenne : réel) puis le tableau T de ${n} enregistrements.`,
      content("Etudiant", students, { aux: [pair("T", `${n} élément(s)`)] }),
    );

    for (let j = 0; j < n; j++) {
      students[j].fields[0].value = noms[j];
      students[j].fields[0].initialized = true;
      students[j].fields[1].value = moyennes[j];
      students[j].fields[1].initialized = true;
      r.push(
        "init",
        `Initialisation de T[${j}] : nom ← ${show(noms[j])}, moyenne ← ${moyennes[j]}.`,
        content("Etudiant", students, {
          activeInstance: j,
          activeField: "moyenne",
          aux: [pair("j", j)],
        }),
      );
      r.bump("assignments", 2);
    }

    let somme = 0;
    r.push(
      "somme-init",
      "somme ← 0 : on prépare l'accumulateur des moyennes.",
      content("Etudiant", students, { aux: [pair("somme", 0)] }),
    );
    r.bump("assignments");

    for (let i = 0; i < n; i++) {
      r.push(
        "lire",
        `Étudiant ${i} : on lit T[${i}].nom = ${show(noms[i])} et T[${i}].moyenne = ${moyennes[i]}.`,
        content("Etudiant", students, {
          activeInstance: i,
          activeField: "nom",
          aux: [pair("i", i)],
        }),
      );
      r.bump("iterations");
      r.bump("reads", 2);
      r.print(`T[${i}].nom = ${show(noms[i])}`);
      r.print(`T[${i}].moyenne = ${moyennes[i]}`);

      const precedent = somme;
      somme = Math.round((somme + moyennes[i]) * 100) / 100;
      r.push(
        "somme",
        `somme ← somme + T[${i}].moyenne = ${precedent} + ${moyennes[i]} = ${somme}.`,
        content("Etudiant", students, {
          activeInstance: i,
          activeField: "moyenne",
          aux: [pair("i", i), pair("somme", somme)],
        }),
      );
      r.bump("assignments");
    }

    const moyenneClasse = (somme / n).toFixed(2);
    r.push(
      "moyenne",
      `moyenne ← somme / n = ${somme} / ${n} = ${moyenneClasse} (arrondie à 2 décimales).`,
      content("Etudiant", students, {
        aux: [
          pair("somme", somme),
          pair("n", n),
          pair("moyenne", moyenneClasse),
        ],
      }),
    );
    r.print(`Moyenne : ${moyenneClasse}`);
    r.bump("assignments");

    r.push(
      "end",
      `Terminé : ${n} étudiant(s) parcourus, moyenne de la classe = ${moyenneClasse}.`,
      content("Etudiant", students, { aux: [pair("moyenne", moyenneClasse)] }),
    );

    return r.frames;
  },
  code(input) {
    const { noms, moyennes } = input;
    const n = noms.length;
    const initLines = (pad: string, fmt: (j: number) => string): ReturnType<typeof L>[] =>
      Array.from({ length: n }, (_, j) => L(`${pad}${fmt(j)}`, "init"));

    return {
      Pseudocode: [
        L("Début"),
        L("type Etudiant :", "type"),
        L("  nom : chaîne", "type"),
        L("  moyenne : réel", "type"),
        L("fin type", "type"),
        L(`T : tableau[1..${n}] de Etudiant`, "type"),
        L(`pour j de 0 à ${n - 1} faire`, "init"),
        L("  T[j].nom ← noms[j]", "init"),
        L("  T[j].moyenne ← moyennes[j]", "init"),
        L("fin pour", "init"),
        L("somme ← 0", "somme-init"),
        L(`pour i de 0 à ${n - 1} faire`, "lire"),
        L("  ecrire(T[i].nom, T[i].moyenne)", "lire"),
        L("  somme ← somme + T[i].moyenne", "somme"),
        L("fin pour", "somme"),
        L(`moyenne ← somme / ${n}  (arrondie à 2 décimales)`, "moyenne"),
        L('ecrire("Moyenne : ", moyenne)', "moyenne"),
        L("Fin", "end"),
      ],
      C: [
        L("#include <stdio.h>"),
        L("#include <string.h>"),
        L(""),
        L("typedef struct {"),
        L("    char nom[20];"),
        L("    double moyenne;"),
        L("} Etudiant;"),
        L(""),
        L("int main(void) {"),
        L(`    Etudiant T[${n}];`, "type"),
        ...initLines("    ", (j) => `strcpy(T[${j}].nom, "${noms[j]}");`),
        ...initLines("    ", (j) => `T[${j}].moyenne = ${moyennes[j]};`),
        L("    double somme = 0;", "somme-init"),
        L(`    for (int i = 0; i < ${n}; i++) {`, "lire"),
        L('        printf("T[%d].nom = \\"%s\\"\\n", i, T[i].nom);', "lire"),
        L('        printf("T[%d].moyenne = %g\\n", i, T[i].moyenne);', "lire"),
        L("        somme += T[i].moyenne;", "somme"),
        L("    }", "somme"),
        L(`    double moyenne = somme / ${n};`, "moyenne"),
        L('    printf("Moyenne : %.2f\\n", moyenne);', "moyenne"),
        L("    return 0;", "end"),
        L("}"),
        L(""),
      ],
      Python: [
        L("# type Etudiant : {nom: str, moyenne: float}", "type"),
        L(`T = [{"nom": "", "moyenne": 0.0} for _ in range(${n})]`, "type"),
        ...Array.from(
          { length: n },
          (_, j) => L(`T[${j}]["nom"] = "${noms[j]}"`, "init"),
        ),
        ...Array.from(
          { length: n },
          (_, j) => L(`T[${j}]["moyenne"] = ${moyennes[j]}`, "init"),
        ),
        L("somme = 0", "somme-init"),
        L(`for i in range(${n}):`, "lire"),
        L(`    print(f'T[{i}].nom = "{T[i]["nom"]}"')`, "lire"),
        L(`    print(f'T[{i}].moyenne = {T[i]["moyenne"]}')`, "lire"),
        L("    somme += T[i][\"moyenne\"]", "somme"),
        L(`moyenne = somme / ${n}`, "moyenne"),
        L("print(f'Moyenne : {moyenne:.2f}')", "moyenne", "end"),
      ],
      Java: [
        L("public class Main {"),
        L("    static class Etudiant {"),
        L("        String nom;"),
        L("        double moyenne;"),
        L("    }"),
        L("    public static void main(String[] args) {"),
        L(`        Etudiant[] T = new Etudiant[${n}];`, "type"),
        ...Array.from(
          { length: n },
          (_, j) => L(`        T[${j}] = new Etudiant();`, "init"),
        ),
        ...Array.from(
          { length: n },
          (_, j) => L(`        T[${j}].nom = "${noms[j]}";`, "init"),
        ),
        ...Array.from(
          { length: n },
          (_, j) => L(`        T[${j}].moyenne = ${moyennes[j]};`, "init"),
        ),
        L("        double somme = 0;", "somme-init"),
        L(`        for (int i = 0; i < ${n}; i++) {`, "lire"),
        L('            System.out.println("T[" + i + "].nom = \\"" + T[i].nom + "\\"");', "lire"),
        L('            System.out.println("T[" + i + "].moyenne = " + T[i].moyenne);', "lire"),
        L("            somme += T[i].moyenne;", "somme"),
        L("        }", "somme"),
        L(`        double moyenne = somme / ${n};`, "moyenne"),
        L('        System.out.printf("Moyenne : %.2f%n", moyenne);', "moyenne", "end"),
        L("    }"),
        L("}"),
      ],
      TypeScript: [
        L("interface Etudiant {"),
        L("  nom: string;"),
        L("  moyenne: number;"),
        L("}"),
        L(`const T: Etudiant[] = Array.from({ length: ${n} }, () => ({ nom: "", moyenne: 0 }));`, "type"),
        ...Array.from(
          { length: n },
          (_, j) => L(`T[${j}] = { nom: ${show(noms[j])}, moyenne: ${moyennes[j]} };`, "init"),
        ),
        L("let somme = 0;", "somme-init"),
        L(`for (let i = 0; i < ${n}; i++) {`, "lire"),
        L('  console.log(`T[${i}].nom = "${T[i].nom}"`);', "lire"),
        L('  console.log(`T[${i}].moyenne = ${T[i].moyenne}`);', "lire"),
        L("  somme += T[i].moyenne;", "somme"),
        L("}", "somme"),
        L(`const moyenne = somme / ${n};`, "moyenne"),
        L("console.log(`Moyenne : ${moyenne.toFixed(2)}`);", "moyenne", "end"),
      ],
      JavaScript: [
        L(`const T = Array.from({ length: ${n} }, () => ({ nom: "", moyenne: 0 }));`, "type"),
        ...Array.from(
          { length: n },
          (_, j) => L(`T[${j}] = { nom: ${show(noms[j])}, moyenne: ${moyennes[j]} };`, "init"),
        ),
        L("let somme = 0;", "somme-init"),
        L(`for (let i = 0; i < ${n}; i++) {`, "lire"),
        L('  console.log(`T[${i}].nom = "${T[i].nom}"`);', "lire"),
        L('  console.log(`T[${i}].moyenne = ${T[i].moyenne}`);', "lire"),
        L("  somme += T[i].moyenne;", "somme"),
        L("}", "somme"),
        L(`const moyenne = somme / ${n};`, "moyenne"),
        L("console.log(`Moyenne : ${moyenne.toFixed(2)}`);", "moyenne", "end"),
      ],
    };
  },
  counters: ["iterations", "reads", "assignments"],
  inputHint: "les noms et les moyennes",
};
