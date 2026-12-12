/**
 * SQL for reads that span every part of a store or of the site and must stay about phones.
 *
 * Every country also tracks Apple TV 4K and Mac Studio, and five of them Apple HomeView (catalog-core GEAR). Their rows sit in
 * the same tables and belong to their own pages. A read that names no parts would count them as phone stock or
 * phone restocks, so it adds this: every country's parts of those products.
 */
import { sql, type SQL } from "drizzle-orm";
import { ALL_GEAR_PART_NUMBERS } from "../apple/catalog";

/** `part_number not in (…those products' parts…)`; pass the column when the table has an alias. */
export function notGear(column: SQL = sql`part_number`): SQL {
  if (ALL_GEAR_PART_NUMBERS.length === 0) return sql`true`;
  return sql`${column} not in (${sql.join(ALL_GEAR_PART_NUMBERS.map((p) => sql`${p}`), sql`, `)})`;
}
