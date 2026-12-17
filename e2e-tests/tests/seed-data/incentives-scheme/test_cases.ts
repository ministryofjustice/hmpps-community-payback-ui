/**
 * A test case from the [Incentives Scheme test cases spreadsheet](https://justiceuk.sharepoint.com/:x:/r/sites/CommunityPayback502/Shared%20Documents/Community%20Payback/Beta/Incentive%20Scheme/Data%20points/Incentive%20Scheme%20-%20draft%20data%20views.xlsx?d=w69f04603f4ab4736bb324a76c0321d0a&csf=1&web=1&e=lUC6s5&nav=MTVfezNFQUI1MTZCLUUwQzYtNDQxNi1BNkMzLTg3NDNDOUYxNjk0OH0).
 */
export type IncentivesSchemeTestCase = {
  /** The row number in the spreadsheet */
  spreadsheetRowNumber: number
  /** Column "Sentence date" */
  sentenceDate: Temporal.PlainDate
  /** Column "Order" */
  order: string
  /** Column "Requirement" */
  requirement: string
  /** Column "Requirement sub-type" */
  requirementSubType: string
  /** Column "Length (Hours)" */
  lengthHours: number
  /** Column "Adjustment: Transfer from Another" */
  transferFromAnotherAdjustmentHours: number
  /** Column "Hours worked (England & Wales)" */
  hoursWorkedInEnglandAndWales: number
  /** Column "Non-compliance" (undefined when "N/A" in the spreadsheet) */
  nonCompliance?: boolean
  /** The columns under "Expected result" */
  expectedResult: IncentivesSchemeTestCaseExpectedResult
}

/**
 * The "Expected result" columns of an {@link IncentivesSchemeTestCase}.
 *
 * This type reflects the fact that, in the spreadsheet, all these columns are "N/A" if and only if the requirement is
 * not eligible.
 */
export type IncentivesSchemeTestCaseExpectedResult = (
  | {
      /** Column "Eligible requirement" */
      eligibleRequirement: false
    }
  | {
      /** Column "Eligible requirement" */
      eligibleRequirement: true
      /** Column "Qualifying hours" */
      qualifyingHours: number
      /** Column "Maximum discount" */
      maximumDiscountHours: number
      /** Column "Earning" */
      earning: boolean
      /** Column "Current credit" */
      currentCreditHours: number
      /** Column "Final adjustment" (undefined when "N/A" in the spreadsheet) */
      finalAdjustmentHours?: number
    }
) & {
  /** Column "Rationale" */
  rationale: string
}

/**
 * The test cases from the [Incentives Scheme test cases spreadsheet](https://justiceuk.sharepoint.com/:x:/r/sites/CommunityPayback502/Shared%20Documents/Community%20Payback/Beta/Incentive%20Scheme/Data%20points/Incentive%20Scheme%20-%20draft%20data%20views.xlsx?d=w69f04603f4ab4736bb324a76c0321d0a&csf=1&web=1&e=lUC6s5&nav=MTVfezNFQUI1MTZCLUUwQzYtNDQxNi1BNkMzLTg3NDNDOUYxNjk0OH0).
 */
export const testCases: IncentivesSchemeTestCase[] = [
  {
    spreadsheetRowNumber: 4,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'CJA - Youth Rehabilitation Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 0,
    expectedResult: {
      eligibleRequirement: false,
      rationale:
        'Requirement given before start of the scheme. Not eligible therefore all scheme parameters irrelevant',
    },
  },
  {
    spreadsheetRowNumber: 5,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Youth Rehab Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 50,
    hoursWorkedInEnglandAndWales: 10,
    expectedResult: {
      eligibleRequirement: false,
      rationale:
        'Transfer. Requirement given before start of the scheme. Not eligible therefore all scheme parameters irrelevant',
    },
  },
  {
    spreadsheetRowNumber: 6,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 0,
    nonCompliance: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumDiscountHours: 25,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Person has worked zero hours - must complete qualifying period',
    },
  },
  {
    spreadsheetRowNumber: 7,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 20,
    nonCompliance: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumDiscountHours: 25,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - has not completed qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 8,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 20,
    nonCompliance: true,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumDiscountHours: 20,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 9,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 50,
    nonCompliance: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumDiscountHours: 25,
      earning: true,
      currentCreditHours: 12.5,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - completed qualifying hours and accrued discount',
    },
  },
  {
    spreadsheetRowNumber: 10,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 50,
    nonCompliance: true,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 12.5,
      maximumDiscountHours: 12.5,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 11,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 70,
    nonCompliance: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumDiscountHours: 25,
      earning: true,
      currentCreditHours: 22.5,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - completed qualifying hours and accrued discount',
    },
  },
  {
    spreadsheetRowNumber: 12,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 70,
    nonCompliance: true,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 7.5,
      maximumDiscountHours: 7.5,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 13,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 80,
    nonCompliance: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumDiscountHours: 25,
      earning: true,
      currentCreditHours: 27.5,
      finalAdjustmentHours: 20,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - hours complete due to retrospective discount',
    },
  },
  {
    spreadsheetRowNumber: 14,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 80,
    nonCompliance: true,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 5,
      maximumDiscountHours: 5,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 15,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 95,
    nonCompliance: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumDiscountHours: 25,
      earning: true,
      currentCreditHours: 35,
      finalAdjustmentHours: 5,
      rationale:
        'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - hours complete due to retrospective discount',
    },
  },
  {
    spreadsheetRowNumber: 16,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 95,
    nonCompliance: true,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 1.25,
      maximumDiscountHours: 1.25,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 17,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'Scottish Community Order (CPA95)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWales: 10,
    nonCompliance: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumDiscountHours: 20,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - has not completed qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 18,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'Scottish Comm Payback (CJLA2010)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWales: 10,
    nonCompliance: true,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 17.5,
      maximumDiscountHours: 17.5,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 19,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWales: 50,
    nonCompliance: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumDiscountHours: 20,
      earning: true,
      currentCreditHours: 15,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - completed qualifying hours and accrued discount',
    },
  },
  {
    spreadsheetRowNumber: 20,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'Scottish Community Order (CPA95)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWales: 50,
    nonCompliance: true,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 7.5,
      maximumDiscountHours: 7.5,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - must complete qualifying hours',
    },
  },
  {
    spreadsheetRowNumber: 21,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'Scottish Comm Payback (CJLA2010)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWales: 70,
    nonCompliance: false,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumDiscountHours: 20,
      earning: true,
      currentCreditHours: 25,
      finalAdjustmentHours: 10,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - hours complete due to retrospective discount',
    },
  },
  {
    spreadsheetRowNumber: 22,
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWales: 70,
    nonCompliance: true,
    expectedResult: {
      eligibleRequirement: true,
      qualifyingHours: 2.5,
      maximumDiscountHours: 2.5,
      earning: false,
      currentCreditHours: 0,
      rationale:
        'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - must complete qualifying hours',
    },
  },
]
