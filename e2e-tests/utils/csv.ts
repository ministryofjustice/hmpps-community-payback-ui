import { stringify } from 'csv-stringify/sync'

/**
 * Formats a single CSV row (including the trailing newline), suitable for appending to a CSV file.
 */
// eslint-disable-next-line import/prefer-default-export
export function csvRow(fields: unknown[]): string {
  return stringify([fields], {
    // By default, csv-stringify writes `true` as "1" and `false` as an empty string
    cast: { boolean: value => String(value) },
  })
}
