/** Mirror Next `admin.ts` — migration 113 gom schema về `fbtraffic`. */
export function schemaOf(legacy: string): string {
  return process.env.DB_SCHEMA?.trim() || legacy;
}