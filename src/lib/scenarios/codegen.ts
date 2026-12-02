import { L, type CodeLine } from "./types";

/** Indente chaque ligne en conservant ses ancrages. */
export function indent(lines: CodeLine[], spaces = 4): CodeLine[] {
  const pad = " ".repeat(spaces);
  return lines.map((l) => ({
    text: l.text.length > 0 ? pad + l.text : l.text,
    keys: l.keys,
  }));
}

/** Enveloppe un corps dans un programme Java complet (class Main + main). */
export function javaMain(body: CodeLine[]): CodeLine[] {
  return [
    L("public class Main {"),
    L("    public static void main(String[] args) {"),
    ...indent(body, 8),
    L("    }"),
    L("}"),
  ];
}
