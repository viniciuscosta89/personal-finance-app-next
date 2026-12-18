import rawJson from './data.json';
import { normalizeData } from './normalize';

/**
 * Normalized seed for the client store. Only imported by client code (the
 * fate seed); React Server Components never read `data.json`.
 */
export const seedData = normalizeData(rawJson);
