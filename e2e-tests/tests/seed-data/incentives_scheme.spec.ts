import test from '../../fixtures/test'
import { login as loginDelius } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/login'
import { deliusPerson } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/utils/person'
import { createOffender } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/offender/create-offender'
import { createRequirementForEvent } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/requirement/create-requirement'
import { createCommunityEvent } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/event/create-event'
import { createUpwProject } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/upw/create-upw-project'
// TODO I don't think this is right, I think we need to get the data from somewhere else
import { data } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/test-data/test-data'

import { slow } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/common/common'
import { Page } from '@playwright/test'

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
    // TODO copy across the looping stuff from project_allocations.spec.ts once I've got these working

    test('TODO test', async ({ page }) => {
    // TODO write the test
    // TODO output the stuff we created
    // TODO do we need a new person per test case or can we make loads of requirements for a single person? Liz said
    // it's worth looking into
    //
    // Tests Liz showed me:
    // tests/people/create_appointment.spec.ts — this clicks through our UI and records a new appointment
    // hmpps-probation-integration-e2e-tests create-case-with-unpaid-work-allocation.ts — this, in delius, creates an
    // offender and an unpaid work project and then allocates them to this project (I don't think this last part is
    // necessary since we're going to do the appointments through our service)
    //
    //
      // TODO use the seed data
    await createOffenderWithUnpaidWorkRequirement(page)


      /*
         // I don't think we need this allocation to a project; we're going to do the appointments ourselves within our
         // service
      await page.locator('a', { hasText: 'Personal Details' }).click()

      await allocateCurrentCaseToUpwProject(page, {
        crn: crn,
        providerName: data.teams.unpaidWorkTestTeam.provider,
        teamName: data.teams.unpaidWorkTestTeam.name,
        projectName: project.projectName,
      })
      */

     // OK, now we've got a CRN and a project and a requirement. Now let's try recording some time
    })

  })
} else {
  test.describe('Seed Data', () => {
    test('Seed Incentives Scheme test cases (skipped)', async () => {
      test.skip(true, 'SEED_INCENTIVES_SCHEME_TEST_CASES environment variable is not "true"')
    })
  })
}

// Copied from https://github.com/ministryofjustice/hmpps-probation-integration-e2e-tests/blob/b57d23fe47128c622546a63abf17683414ab1be8/test-data-setup/create-case-with-unpaid-work-allocation/create-case-with-unpaid-work-allocation.spec.ts
async function createOffenderWithUnpaidWorkRequirement(page: Page) {

      slow()
      await loginDelius(page)


      const project = await createUpwProject(page, {
        providerName: data.teams.unpaidWorkTestTeam.provider,
        teamName: data.teams.unpaidWorkTestTeam.name,
      })

      const person = deliusPerson()
      const crn: string = await createOffender(page, {
        person,
        providerName: data.teams.unpaidWorkTestTeam.provider,
      })

      await createCommunityEvent(page, { crn, allocation: { team: data.teams.unpaidWorkTestTeam } })

      await createRequirementForEvent(page, {
        crn,
        requirement: data.requirements.unpaidWork,
        team: data.teams.unpaidWorkTestTeam,
      })

      return { project, person, crn }
}
