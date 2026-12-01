/**
 * Counts the dictionaries say in words ("the other 20 countries", "the US and 19 other countries"). They were
 * literals (18 and 17) in every language and went stale when Mexico and Turkey joined (2026-11-21): read them here.
 * Client-safe: no data imports.
 */
import { INTL_CODES } from "@/lib/apple/countries";

/** Countries besides the US. */
export const OTHER_COUNTRIES = INTL_CODES.length;
/** On another country's page: the countries besides that one and the US ("the US and 19 other countries"). */
export const OTHER_COUNTRIES_BESIDES_US = INTL_CODES.length - 1;
