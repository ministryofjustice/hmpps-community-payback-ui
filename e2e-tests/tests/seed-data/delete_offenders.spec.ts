/* eslint no-console: "off" -- we want to print out the deleted CRNs */

import { login as deliusLogin } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/login'
import { deleteOffender } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/offender/delete-offender'
import fs from 'fs'
import test from '../../fixtures/test'

/**
 * Deletes offenders from Delius. This is destructive, so it only runs via the
 * `delete-offenders` Playwright project and only when CRNs are supplied:
 *
 *   DELETE_OFFENDER_CRNS="X123456,X654321"   comma, space or newline separated
 *   DELETE_OFFENDER_CRNS_FILE=path/to/file   one CRN per line, or a CSV with a "CRN" column
 *                                            (e.g. the offenders.csv written by project_allocations.spec.ts)
 */

const CRN_PATTERN = /^[A-Z]\d{6}$/

const crnsFromFile = (filePath: string): string[] => {
  if (!fs.existsSync(filePath)) {
    throw new Error(`CRN file not found at ${filePath}`)
  }
  const lines = fs
    .readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)

  if (lines.length === 0) {
    return []
  }
  const header = lines[0].split(',').map(column => column.trim().toUpperCase())
  const crnColumn = header.indexOf('CRN')
  if (crnColumn === -1) {
    return lines
  }
  return lines.slice(1).map(line => line.split(',')[crnColumn]?.trim() ?? '')
}

const loadCrns = (): string[] => {
  const crns = [
    ...(process.env.DELETE_OFFENDER_CRNS ?? '').split(/[\s,]+/),
    ...(process.env.DELETE_OFFENDER_CRNS_FILE ? crnsFromFile(process.env.DELETE_OFFENDER_CRNS_FILE) : []),
  ]
    .map(crn => crn.trim().toUpperCase())
    .filter(Boolean)

  const invalid = crns.filter(crn => !CRN_PATTERN.test(crn))
  if (invalid.length > 0) {
    throw new Error(`Invalid CRN(s): ${invalid.join(', ')}`)
  }
  return [...new Set(crns)]
}

const crns = loadCrns()

if (crns.length > 0) {
  test.describe('Delete offenders from Delius', () => {
    // Each CRN is independent, so run them across workers (each logs in to Delius separately)
    test.describe.configure({ mode: 'parallel' })

    test.beforeEach(async ({ page }) => {
      await deliusLogin(page)
    })

    for (const crn of crns) {
      test(`Deleting ${crn}`, async ({ page }) => {
        await deleteOffender(page, crn)
        console.log(`Deleted ${crn}`)
      })
    }
  })
} else {
  test.describe('Delete offenders from Delius', () => {
    test('Delete offenders (skipped)', async () => {
      test.skip(true, 'DELETE_OFFENDER_CRNS or DELETE_OFFENDER_CRNS_FILE is not configured')
    })
  })
}
