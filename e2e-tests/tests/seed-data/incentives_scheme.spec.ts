// Test cases from the "Incentive Scheme - draft data views" spreadsheet

export interface IncentivesSchemeExpectedResult {
  qualifyingHours: number
  maximumDiscount: number
  earning: boolean
  currentCredit: number
  // undefined where the spreadsheet says N/A
  finalAdjustment?: number
}

export type IncentivesSchemeCase = {
  spreadsheetRowNumber: number
  rationale: string
  sentenceDate: Temporal.PlainDate
  hoursOrdered: number
  transferredHours: number
  hoursWorkedInEnglandAndWales: number
} & (
  | { eligibleRequirement: false }
  | { eligibleRequirement: true; nonCompliance: boolean; expected: IncentivesSchemeExpectedResult }
)

export const existingCases: IncentivesSchemeCase[] = [
  {
    spreadsheetRowNumber: 4,
    rationale: 'Requirement given before start of the scheme. Not eligible therefore all scheme parameters irrelevant',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: false,
    hoursOrdered: 100,
    transferredHours: 0,
    hoursWorkedInEnglandAndWales: 0,
  },
  {
    spreadsheetRowNumber: 5,
    rationale:
      'Transfer. Requirement given before start of the scheme. Not eligible therefore all scheme parameters irrelevant',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: false,
    hoursOrdered: 100,
    transferredHours: 50,
    hoursWorkedInEnglandAndWales: 10,
  },
  {
    spreadsheetRowNumber: 6,
    rationale:
      'Requirement given before start of the scheme. Eligible. Person has worked zero hours - must complete qualifying period',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 0,
    hoursWorkedInEnglandAndWales: 0,
    nonCompliance: false,
    expected: { qualifyingHours: 25, maximumDiscount: 25, earning: false, currentCredit: 0 },
  },
  {
    spreadsheetRowNumber: 7,
    rationale:
      'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - has not completed qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 0,
    hoursWorkedInEnglandAndWales: 20,
    nonCompliance: false,
    expected: { qualifyingHours: 25, maximumDiscount: 25, earning: false, currentCredit: 0 },
  },
  {
    spreadsheetRowNumber: 8,
    rationale:
      'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 0,
    hoursWorkedInEnglandAndWales: 20,
    nonCompliance: true,
    expected: { qualifyingHours: 20, maximumDiscount: 20, earning: false, currentCredit: 0 },
  },
  {
    spreadsheetRowNumber: 9,
    rationale:
      'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - completed qualifying hours and accrued discount',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 0,
    hoursWorkedInEnglandAndWales: 50,
    nonCompliance: false,
    expected: { qualifyingHours: 25, maximumDiscount: 25, earning: true, currentCredit: 12.5 },
  },
  {
    spreadsheetRowNumber: 10,
    rationale:
      'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 0,
    hoursWorkedInEnglandAndWales: 50,
    nonCompliance: true,
    expected: { qualifyingHours: 12.5, maximumDiscount: 12.5, earning: false, currentCredit: 0 },
  },
  {
    spreadsheetRowNumber: 11,
    rationale:
      'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - completed qualifying hours and accrued discount',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 0,
    hoursWorkedInEnglandAndWales: 70,
    nonCompliance: false,
    expected: { qualifyingHours: 25, maximumDiscount: 25, earning: true, currentCredit: 22.5 },
  },
  {
    spreadsheetRowNumber: 12,
    rationale:
      'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 0,
    hoursWorkedInEnglandAndWales: 70,
    nonCompliance: true,
    expected: { qualifyingHours: 7.5, maximumDiscount: 7.5, earning: false, currentCredit: 0 },
  },
  {
    spreadsheetRowNumber: 13,
    rationale:
      'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - hours complete due to retrospective discount',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 0,
    hoursWorkedInEnglandAndWales: 80,
    nonCompliance: false,
    expected: { qualifyingHours: 25, maximumDiscount: 25, earning: true, currentCredit: 27.5, finalAdjustment: 20 },
  },
  {
    spreadsheetRowNumber: 14,
    rationale:
      'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 0,
    hoursWorkedInEnglandAndWales: 80,
    nonCompliance: true,
    expected: { qualifyingHours: 5, maximumDiscount: 5, earning: false, currentCredit: 0 },
  },
  {
    spreadsheetRowNumber: 15,
    rationale:
      'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - hours complete due to retrospective discount',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 0,
    hoursWorkedInEnglandAndWales: 95,
    nonCompliance: false,
    expected: { qualifyingHours: 25, maximumDiscount: 25, earning: true, currentCredit: 35, finalAdjustment: 5 },
  },
  {
    spreadsheetRowNumber: 16,
    rationale:
      'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 0,
    hoursWorkedInEnglandAndWales: 95,
    nonCompliance: true,
    expected: { qualifyingHours: 1.25, maximumDiscount: 1.25, earning: false, currentCredit: 0 },
  },
  {
    spreadsheetRowNumber: 17,
    rationale:
      'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - has not completed qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 20,
    hoursWorkedInEnglandAndWales: 10,
    nonCompliance: false,
    expected: { qualifyingHours: 20, maximumDiscount: 20, earning: false, currentCredit: 0 },
  },
  {
    spreadsheetRowNumber: 18,
    rationale:
      'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 20,
    hoursWorkedInEnglandAndWales: 10,
    nonCompliance: true,
    expected: { qualifyingHours: 17.5, maximumDiscount: 17.5, earning: false, currentCredit: 0 },
  },
  {
    spreadsheetRowNumber: 19,
    rationale:
      'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - completed qualifying hours and accrued discount',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 20,
    hoursWorkedInEnglandAndWales: 50,
    nonCompliance: false,
    expected: { qualifyingHours: 20, maximumDiscount: 20, earning: true, currentCredit: 15 },
  },
  {
    spreadsheetRowNumber: 20,
    rationale:
      'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 20,
    hoursWorkedInEnglandAndWales: 50,
    nonCompliance: true,
    expected: { qualifyingHours: 7.5, maximumDiscount: 7.5, earning: false, currentCredit: 0 },
  },
  {
    spreadsheetRowNumber: 21,
    rationale:
      'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - hours complete due to retrospective discount',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 20,
    hoursWorkedInEnglandAndWales: 70,
    nonCompliance: false,
    expected: { qualifyingHours: 20, maximumDiscount: 20, earning: true, currentCredit: 25, finalAdjustment: 10 },
  },
  {
    spreadsheetRowNumber: 22,
    rationale:
      'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    eligibleRequirement: true,
    hoursOrdered: 100,
    transferredHours: 20,
    hoursWorkedInEnglandAndWales: 70,
    nonCompliance: true,
    expected: { qualifyingHours: 2.5, maximumDiscount: 2.5, earning: false, currentCredit: 0 },
  },
]

// TODO: Decide the right way to do this
const seedIncentivesSchemeTestCases = process.env.SEED_INCENTIVES_SCHEME_TEST_CASES === 'true'

if (seedIncentivesSchemeTestCases) {
  test.describe('Seed Incentives Scheme test cases', async () => {
    // TODO
  })
} else {
  test.describe('Seed Data', () => {
    test('Seed Incentives Scheme test cases (skipped)', async () => {
      test.skip(true, 'SEED_INCENTIVES_SCHEME_TEST_CASES environment variable is not "true"')
    })
  })
}
