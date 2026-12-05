import { sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

/** `column <@ array['a', 'b']`: every element of an array column is one of the values. */
export function arrayWithin(column: AnyPgColumn, values: readonly string[]): SQL {
    return sql`${column} <@ ARRAY[${sql.join(
        values.map((value) => sql.raw(`'${value}'`)),
        sql`, `,
    )}]::text[]`;
}

/** `column in ('a', 'b')` for CHECK constraints; the values are code constants, never user input. */
export function oneOf(column: AnyPgColumn, values: readonly string[]): SQL {
    return sql`${column} in (${sql.join(
        values.map((value) => sql.raw(`'${value}'`)),
        sql`, `,
    )})`;
}
