/**
 * SQL for reads that span every part of a store or of the site and must stay about phones.
 *
 * The US also tracks Apple HomeView and Apple TV 4K (catalog-core GEAR). Their rows sit in the same tables, are
 * checked on a slower lane (sweep.ts buildGearTasks: about once a minute), and belong to their own pages. A read
 * that names no parts would count them as phone stock, phone restocks, or stale phone data, so it adds this.
 */
import { sql, type SQL } from "drizzle-orm";
import { GEAR_PART_NUMBERS } from "../apple/catalog";

/** `part_number not in (…those products' parts…)`; pass the column when the table has an alias. */
export function notGear(column: SQL = sql`part_number`): SQL {
  if (GEAR_PART_NUMBERS.length === 0) return sql`true`;
  return sql`${column} not in (${sql.join(GEAR_PART_NUMBERS.map((p) => sql`${p}`), sql`, `)})`;
}
