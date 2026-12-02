export type ParseOk<T> = { ok: true; value: T };
export type ParseErr = { ok: false; errors: string[] };
export type Parse<T> = ParseOk<T> | ParseErr;

export const err = (errors: string[]): ParseErr => ({ ok: false, errors });
export const ok = <T>(value: T): ParseOk<T> => ({ ok: true, value });

export interface NumberListOptions {
  label?: string;
  min?: number;
  max?: number;
  minCount?: number;
  maxCount?: number;
  integers?: boolean;
  unique?: boolean;
}

/** Analyse une liste de nombres « 8, 3, 6, 1, 5 » avec messages d'erreur explicites. */
export function parseNumberList(
  raw: string,
  options: NumberListOptions = {},
): Parse<number[]> {
  const label = options.label ?? "les valeurs";
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return err([
      `Saisissez ${label} séparées par des virgules, par exemple : 8, 3, 6, 1, 5.`,
    ]);
  }

  const parts = trimmed
    .split(options.maxCount && options.maxCount > 20 ? /[\s;,]+/ : /[\s,;]+/)
    .filter((p) => p.length > 0);

  const values: number[] = [];
  const errors: string[] = [];

  for (let i = 0; i < parts.length; i++) {
    const token = parts[i].replace(/\s/g, "").replace(",", ".");
    const n = Number(token);
    if (token === "" || Number.isNaN(n)) {
      errors.push(`« ${parts[i]} » n'est pas un nombre valide (position ${i + 1}).`);
      continue;
    }
    if (options.integers && !Number.isInteger(n)) {
      errors.push(`La position ${i + 1} doit être un entier (reçu : ${parts[i]}).`);
      continue;
    }
    if (options.min !== undefined && n < options.min) {
      errors.push(
        `La position ${i + 1} vaut ${n} : minimum autorisé ${options.min}.`,
      );
      continue;
    }
    if (options.max !== undefined && n > options.max) {
      errors.push(
        `La position ${i + 1} vaut ${n} : maximum autorisé ${options.max}.`,
      );
      continue;
    }
    values.push(n);
  }

  if (errors.length > 0) return err(errors);
  if (options.minCount && values.length < options.minCount) {
    return err([
      `Il faut au moins ${options.minCount} valeurs pour observer l'algorithme (vous en avez saisi ${values.length}).`,
    ]);
  }
  if (options.maxCount && values.length > options.maxCount) {
    return err([
      `Trop de valeurs : ${values.length} saisies, maximum ${options.maxCount}.`,
    ]);
  }
  if (options.unique) {
    const seen = new Set<number>();
    for (const v of values) {
      if (seen.has(v)) {
        return err([
          `La valeur ${v} apparaît deux fois : elle doit être unique pour cette simulation.`,
        ]);
      }
      seen.add(v);
    }
  }
  return ok(values);
}

export interface NumberOptions {
  label?: string;
  min?: number;
  max?: number;
  integers?: boolean;
}

export function parseNumber(
  raw: string,
  options: NumberOptions = {},
): Parse<number> {
  const label = options.label ?? "la valeur";
  const token = (raw ?? "").trim().replace(/\s/g, "").replace(",", ".");
  if (!token) return err([`Saisissez ${label}.`]);
  const n = Number(token);
  if (Number.isNaN(n)) return err([`« ${raw} » n'est pas un nombre valide.`]);
  if (options.integers && !Number.isInteger(n)) {
    return err([`${label} doit être un entier (reçu : ${raw}).`]);
  }
  if (options.min !== undefined && n < options.min) {
    return err([`${label} vaut ${n} : minimum autorisé ${options.min}.`]);
  }
  if (options.max !== undefined && n > options.max) {
    return err([`${label} vaut ${n} : maximum autorisé ${options.max}.`]);
  }
  return ok(n);
}

export function parseText(
  raw: string,
  options: { label?: string; min?: number; max?: number } = {},
): Parse<string> {
  const label = options.label ?? "le texte";
  const value = raw ?? "";
  if (value.trim().length === 0) return err([`Saisissez ${label}.`]);
  if (options.min !== undefined && value.length < options.min) {
    return err([`${label} doit contenir au moins ${options.min} caractère(s).`]);
  }
  if (options.max !== undefined && value.length > options.max) {
    return err([`${label} doit contenir au plus ${options.max} caractères.`]);
  }
  return ok(value);
}

/** Nom de variable JavaScript/Python/C conforme : lettre ou _ puis lettres, chiffres, _. */
export function parseIdentifier(
  raw: string,
  options: { label?: string } = {},
): Parse<string> {
  const label = options.label ?? "le nom de variable";
  const value = (raw ?? "").trim();
  if (!value) return err([`Saisissez ${label}.`]);
  if (!/^[A-Za-zÀ-ÿ_][A-Za-z0-9À-ÿ_]*$/.test(value)) {
    return err([
      `« ${value} » n'est pas un nom valide : commencez par une lettre (sans espace ni signe), puis lettres ou chiffres.`,
    ]);
  }
  if (value.length > 16) {
    return err([`Le nom est trop long (16 caractères maximum).`]);
  }
  return ok(value);
}
