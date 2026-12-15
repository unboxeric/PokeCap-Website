import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Reads the CHECK constraints straight out of supabase/migrations, so the
 * form tests compare the zod schemas with the real database rules instead of
 * with a second copy of the numbers.
 */

const MIGRATIONS = join(process.cwd(), "supabase", "migrations");

function allMigrations(): string {
  return readdirSync(MIGRATIONS)
    .filter((file) => file.endsWith(".sql"))
    .sort()
    .map((file) => readFileSync(join(MIGRATIONS, file), "utf8"))
    .join("\n");
}

const sql = allMigrations();

/** The body of `create table public.<table> ( ... );`. */
function tableBody(table: string): string {
  const match = new RegExp(`create table public\\.${table} \\(\\n([\\s\\S]*?)\\n\\);`).exec(sql);
  if (!match) throw new Error(`No "create table public.${table}" found in supabase/migrations`);
  return match[1]!;
}

export interface ColumnLimit {
  /** Smallest allowed length (text) or value (number). 0 when the constraint names no minimum. */
  min: number;
  /** Largest allowed length (text) or value (number). */
  max: number;
}

/** The length limit (text columns) or value range (number columns) the database enforces on a column. */
export function columnLimit(table: string, column: string): ColumnLimit {
  const line = tableBody(table)
    .split("\n")
    .find((candidate) => new RegExp(`^\\s*${column}\\s`).test(candidate));
  if (!line) throw new Error(`No column ${table}.${column} in supabase/migrations`);

  const subject = `(?:char_length\\(${column}\\)|${column})`;
  const between = new RegExp(`check \\(.*${subject} between (\\d+) and (\\d+)`).exec(line);
  if (between) return { min: Number(between[1]), max: Number(between[2]) };

  const atMost = new RegExp(`check \\(.*${subject} <= (\\d+)`).exec(line);
  if (atMost) return { min: 0, max: Number(atMost[1]) };

  throw new Error(`No length or range CHECK found on ${table}.${column}: ${line.trim()}`);
}

/** True if any migration after the table was created changes one of its CHECK constraints on the given column. */
export function hasLaterConstraintOn(table: string, column: string): boolean {
  const altered = new RegExp(
    `alter table public\\.${table}[\\s\\S]*?(?:add constraint|alter column)[^;]*\\b${column}\\b[^;]*;`,
  );
  return altered.test(sql);
}
