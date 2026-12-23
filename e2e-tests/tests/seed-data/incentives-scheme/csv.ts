import fs from 'fs'
import path from 'path'
import { parse } from 'csv-parse/sync'
import { csvRow } from '../../../utils/csv'
import { IncentivesSchemeTestCase, IncentivesSchemeTestCaseExpectedResult } from './test_cases'
import { IncentivesSchemeActualResult } from './steps'
import { compareResults, IncentivesSchemeFieldComparisonResult } from './comparison'

/**
 * A row of a CSV file previously output by seeding the test cases.
 */
export type SeededTestCase = {
  spreadsheetRowNumber: number
  crn: string
  name: string
  sentenceDate: string
  projectName: string
  projectCode: string
}

/**
 * Reads a CSV file previously output by seeding the test cases (i.e. by {@link appendOutputFileRow}).
 */
export function readSeededTestCases(file: string): SeededTestCase[] {
  const rows: Record<string, string>[] = parse(fs.readFileSync(file), { columns: true })

  return rows.map(row => {
    const value = (column: string) => {
      const result = row[column]
      if (result === undefined) {
        throw new Error(`${file} has no column "${column}"`)
      }
      return result
    }

    return {
      spreadsheetRowNumber: Number(value('Spreadsheet row')),
      crn: value('CRN'),
      name: value('Name'),
      sentenceDate: value('Sentence date'),
      projectName: value('Project name'),
      projectCode: value('Project code'),
    }
  })
}

function yesNo(value: boolean): string {
  return value ? 'Yes' : 'No'
}

function hours(duration: Temporal.Duration): number {
  return duration.total({ unit: 'hours' })
}

const expectedResultHeaders = [
  'Expected: Eligible requirement',
  'Expected: Qualifying hours',
  'Expected: Maximum possible discount',
  'Expected: Earning',
  'Expected: Current credit',
  'Expected: Final adjustment',
]

function expectedResultFields(expectedResult: IncentivesSchemeTestCaseExpectedResult) {
  if (!expectedResult.eligibleRequirement) {
    return [yesNo(false), 'N/A', 'N/A', 'N/A', 'N/A', 'N/A']
  }
  return [
    yesNo(true),
    expectedResult.qualifyingHours,
    expectedResult.maximumPossibleDiscountHours,
    yesNo(expectedResult.earning),
    expectedResult.currentCreditHours,
    expectedResult.finalAdjustmentHours ?? 'N/A',
  ]
}

const actualResultHeaders = [
  'Actual: Status',
  'Actual: Current discount (hours)',
  'Actual: Maximum discount (hours)',
  'Actual: Projected discount (hours)',
  'Actual: Qualifying threshold (hours)',
  'Actual: Qualifying time worked (hours)',
  'Actual: Total requirement (hours)',
  'Actual: Total time worked (hours)',
]

function actualResultFields(actualResult: IncentivesSchemeActualResult) {
  return [
    actualResult.status,
    hours(actualResult.currentDiscount),
    hours(actualResult.maximumDiscount),
    hours(actualResult.projectedDiscount),
    hours(actualResult.qualifyingThreshold),
    hours(actualResult.qualifyingTimeWorked),
    hours(actualResult.totalRequirement),
    hours(actualResult.totalTimeWorked),
  ]
}

/**
 * One column per expected result column, saying whether the actual result matches it.
 */
const comparisonHeaders = expectedResultHeaders.map(header => header.replace(/^Expected: /, 'Matches: '))

function formatComparisonResult(result: IncentivesSchemeFieldComparisonResult): string {
  return typeof result === 'boolean' ? yesNo(result) : result
}

function comparisonFields(
  expectedResult: IncentivesSchemeTestCaseExpectedResult,
  actualResult: IncentivesSchemeActualResult,
) {
  const comparison = compareResults(expectedResult, actualResult)
  return [
    comparison.eligibleRequirement,
    comparison.qualifyingHours,
    comparison.maximumPossibleDiscountHours,
    comparison.earning,
    comparison.currentCreditHours,
    comparison.finalAdjustmentHours,
  ].map(formatComparisonResult)
}

/**
 * Creates the output file (replacing any existing one) and writes its header row.
 *
 * @param includeActualResult Whether to include the columns that describe the actual result and how it compares to the
 * expected result. If `true`, you must pass an actual result to {@link appendOutputFileRow}; if `false`, you must not.
 */
export function writeOutputFileHeader(outputFile: string, { includeActualResult }: { includeActualResult: boolean }) {
  if (!fs.existsSync(path.dirname(outputFile))) {
    fs.mkdirSync(path.dirname(outputFile), { recursive: true })
  }
  fs.writeFileSync(
    outputFile,
    csvRow([
      'Spreadsheet row',
      'CRN',
      'Name',
      'Sentence date',
      'Project name',
      'Project code',
      ...expectedResultHeaders,
      ...(includeActualResult ? [...actualResultHeaders, ...comparisonHeaders] : []),
      'Rationale',
    ]),
  )
}

export function appendOutputFileRow(
  outputFile: string,
  {
    testCase,
    seededTestCase,
    actualResult,
  }: {
    testCase: IncentivesSchemeTestCase
    seededTestCase: SeededTestCase
    /** `null` if we're not checking the seeded data (see {@link writeOutputFileHeader}) */
    actualResult: IncentivesSchemeActualResult | null
  },
) {
  fs.appendFileSync(
    outputFile,
    csvRow([
      testCase.spreadsheetRowNumber,
      seededTestCase.crn,
      seededTestCase.name,
      seededTestCase.sentenceDate,
      seededTestCase.projectName,
      seededTestCase.projectCode,
      ...expectedResultFields(testCase.expectedResult),
      ...(actualResult
        ? [...actualResultFields(actualResult), ...comparisonFields(testCase.expectedResult, actualResult)]
        : []),
      testCase.expectedResult.rationale,
    ]),
  )
}
