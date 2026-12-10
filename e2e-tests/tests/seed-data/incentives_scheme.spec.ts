import { Page } from '@playwright/test'
import { login as loginDelius } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/login'
import { deliusPerson } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/utils/person'
import { createOffender } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/offender/create-offender'
import { createRequirementForEvent } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/requirement/create-requirement'
import { createCommunityEvent } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/event/create-event'
import { createUpwProject } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/upw/create-upw-project'
import { slow } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/common/common'
import test from '../../fixtures/test'
import { Team } from '../../fixtures/testOptions'
import DeliusUser from '../../delius/deliusUser'
import Project, { ProjectAvailability } from '../../delius/project'
import PersonOnProbation from '../../delius/personOnProbation'
import ConfirmPage from '../../pages/appointments/confirmPage'
import ChooseRegionPage from '../../pages/appointments/chooseRegionPage'
import DatePage from '../../pages/appointments/datePage'
import ChooseSupervisorPage from '../../pages/appointments/chooseSupervisorPage'
import ChooseAppointmentTypePage from '../../pages/appointments/chooseAppointmentTypePage'
import FindAPersonPage from '../../pages/findAPersonPage'
import PersonAppointmentsPage from '../../pages/people/personAppointmentsPage'
import { completeAttendedCompliedOutcome } from '../../steps/completeAttendanceOutcome'
import completeChooseSupervisor from '../../steps/completeChooseSupervisor'
import completeChooseProject from '../../steps/completeChooseProject'
import completeCompliance from '../../steps/completeCompliance'
import { checkAppointmentOnDelius } from '../../steps/delius'
import signIn from '../../steps/signIn'
import getProjectType from '../../delius/projectType'
import Appointment from '../../delius/appointment'
import AppointmentUtils from '../../../server/utils/appointmentUtils'

// Test cases from the "Incentive Scheme - draft data views" spreadsheet

export interface IncentivesSchemeEligibleExpectedResult {
  /** Column "Eligible requirement" */
  eligibleRequirement: true
  /** Column "Qualifying hours" */
  qualifyingHours: number
  /** Column "Maximum discount" */
  maximumDiscount: number
  /** Column "Earning" */
  earning: boolean
  /** Column "Current credit" */
  currentCredit: number
  /** Column "Final adjustment" (undefined where the spreadsheet says N/A) */
  finalAdjustment?: number
}

export type IncentivesSchemeCase = {
  /** The row number in the spreadsheet */
  spreadsheetRowNumber: number
  /** Column "Rationale" */
  rationale: string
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
} & (
  | {
      /** Column "Non-compliance" (N/A in the spreadsheet when the requirement is not eligible) */
      nonCompliance?: undefined
      expected: {
        /** Column "Eligible requirement" */
        eligibleRequirement: false
      }
    }
  | {
      /** Column "Non-compliance" */
      nonCompliance: boolean
      expected: IncentivesSchemeEligibleExpectedResult
    }
)

export const existingCases: IncentivesSchemeCase[] = [
  {
    spreadsheetRowNumber: 4,
    rationale: 'Requirement given before start of the scheme. Not eligible therefore all scheme parameters irrelevant',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'CJA - Youth Rehabilitation Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 0,
    expected: { eligibleRequirement: false },
  },
  {
    spreadsheetRowNumber: 5,
    rationale:
      'Transfer. Requirement given before start of the scheme. Not eligible therefore all scheme parameters irrelevant',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Youth Rehab Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 50,
    hoursWorkedInEnglandAndWales: 10,
    expected: { eligibleRequirement: false },
  },
  {
    spreadsheetRowNumber: 6,
    rationale:
      'Requirement given before start of the scheme. Eligible. Person has worked zero hours - must complete qualifying period',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 0,
    nonCompliance: false,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumDiscount: 25,
      earning: false,
      currentCredit: 0,
    },
  },
  {
    spreadsheetRowNumber: 7,
    rationale:
      'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - has not completed qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 20,
    nonCompliance: false,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumDiscount: 25,
      earning: false,
      currentCredit: 0,
    },
  },
  {
    spreadsheetRowNumber: 8,
    rationale:
      'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 20,
    nonCompliance: true,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumDiscount: 20,
      earning: false,
      currentCredit: 0,
    },
  },
  {
    spreadsheetRowNumber: 9,
    rationale:
      'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - completed qualifying hours and accrued discount',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 50,
    nonCompliance: false,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumDiscount: 25,
      earning: true,
      currentCredit: 12.5,
    },
  },
  {
    spreadsheetRowNumber: 10,
    rationale:
      'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 50,
    nonCompliance: true,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 12.5,
      maximumDiscount: 12.5,
      earning: false,
      currentCredit: 0,
    },
  },
  {
    spreadsheetRowNumber: 11,
    rationale:
      'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - completed qualifying hours and accrued discount',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 70,
    nonCompliance: false,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumDiscount: 25,
      earning: true,
      currentCredit: 22.5,
    },
  },
  {
    spreadsheetRowNumber: 12,
    rationale:
      'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 70,
    nonCompliance: true,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 7.5,
      maximumDiscount: 7.5,
      earning: false,
      currentCredit: 0,
    },
  },
  {
    spreadsheetRowNumber: 13,
    rationale:
      'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - hours complete due to retrospective discount',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 80,
    nonCompliance: false,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumDiscount: 25,
      earning: true,
      currentCredit: 27.5,
      finalAdjustment: 20,
    },
  },
  {
    spreadsheetRowNumber: 14,
    rationale:
      'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 80,
    nonCompliance: true,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 5,
      maximumDiscount: 5,
      earning: false,
      currentCredit: 0,
    },
  },
  {
    spreadsheetRowNumber: 15,
    rationale:
      'Requirement given before start of the scheme. Eligible. No non-compliance - scheme applied retrospectively - hours complete due to retrospective discount',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Suspended Sentence Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 95,
    nonCompliance: false,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 25,
      maximumDiscount: 25,
      earning: true,
      currentCredit: 35,
      finalAdjustment: 5,
    },
  },
  {
    spreadsheetRowNumber: 16,
    rationale:
      'Requirement given before start of the scheme. Eligible. Previous non-compliance - fresh start - scheme applied to remaining hours - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 0,
    hoursWorkedInEnglandAndWales: 95,
    nonCompliance: true,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 1.25,
      maximumDiscount: 1.25,
      earning: false,
      currentCredit: 0,
    },
  },
  {
    spreadsheetRowNumber: 17,
    rationale:
      'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - has not completed qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'Scottish Community Order (CPA95)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWales: 10,
    nonCompliance: false,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumDiscount: 20,
      earning: false,
      currentCredit: 0,
    },
  },
  {
    spreadsheetRowNumber: 18,
    rationale:
      'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'Scottish Comm Payback (CJLA2010)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWales: 10,
    nonCompliance: true,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 17.5,
      maximumDiscount: 17.5,
      earning: false,
      currentCredit: 0,
    },
  },
  {
    spreadsheetRowNumber: 19,
    rationale:
      'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - completed qualifying hours and accrued discount',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWales: 50,
    nonCompliance: false,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumDiscount: 20,
      earning: true,
      currentCredit: 15,
    },
  },
  {
    spreadsheetRowNumber: 20,
    rationale:
      'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'Scottish Community Order (CPA95)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWales: 50,
    nonCompliance: true,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 7.5,
      maximumDiscount: 7.5,
      earning: false,
      currentCredit: 0,
    },
  },
  {
    spreadsheetRowNumber: 21,
    rationale:
      'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. No non-compliance - scheme applied retrospectively (hours worked in E&W) - hours complete due to retrospective discount',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'Scottish Comm Payback (CJLA2010)',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWales: 70,
    nonCompliance: false,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 20,
      maximumDiscount: 20,
      earning: true,
      currentCredit: 25,
      finalAdjustment: 10,
    },
  },
  {
    spreadsheetRowNumber: 22,
    rationale:
      'Transfer. Requirement given before start of scheme. Eligible on portion of hours worked in England and Wales. Non-compliance - fresh start (hours worked in E&W) - must complete qualifying hours',
    sentenceDate: Temporal.PlainDate.from('2027-01-01'),
    order: 'SA2020 Community Order',
    requirement: 'Unpaid Work',
    requirementSubType: 'Regular',
    lengthHours: 100,
    transferFromAnotherAdjustmentHours: 20,
    hoursWorkedInEnglandAndWales: 70,
    nonCompliance: true,
    expected: {
      eligibleRequirement: true,
      qualifyingHours: 2.5,
      maximumDiscount: 2.5,
      earning: false,
      currentCredit: 0,
    },
  },
]

// TODO: Decide the right way to do this
const seedIncentivesSchemeTestCases = process.env.SEED_INCENTIVES_SCHEME_TEST_CASES === 'true'

if (seedIncentivesSchemeTestCases) {
  test.describe('Seed Incentives Scheme test cases', async () => {
    // TODO copy across the looping stuff from project_allocations.spec.ts once I've got these working

    test('TODO test', async ({ page, deliusUser, team }) => {
      // TODO looping; for now we'll just try with one
      const testCase = existingCases[0]

      // TODO explain
      const adjustedTestCase: IncentivesSchemeCase = { ...testCase, sentenceDate: adjustedSentenceDate(testCase.sentenceDate) }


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
    const { personOnProbation, project } = await createOffenderWithUnpaidWorkRequirement({ page, team, testCase: adjustedTestCase })

    const homePage = await signIn(page, deliusUser)

    await homePage.findAPersonLinkLocator.click()

    const findAPersonPage = new FindAPersonPage(page)
    await findAPersonPage.expect.toBeOnThePage()
    await findAPersonPage.search.enterSearchTerm(personOnProbation.crn)
    await findAPersonPage.search.submitForm()
    await findAPersonPage.people.clickPersonLink(personOnProbation.crn)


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

    const appointmentsToRecord = calculateAppointmentsToRecord({ hoursToHaveWorked: testCase.hoursWorkedInEnglandAndWales, sentenceDate: adjustedTestCase.sentenceDate })
     console.log("appointmentsToRecord", appointmentsToRecord)

     for (const appointmentToRecord of appointmentsToRecord) {
       // OK, now we've got a CRN and a project and a requirement. Now let's try recording some time
       await createAppointmentAndRecordOutcome({ page, deliusUser, team, personOnProbation, project, appointmentToRecord })
     }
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
// event with that sentence date
async function createOffenderWithUnpaidWorkRequirement({ page, team, testCase } : { page: Page, team: Team, testCase: IncentivesSchemeCase }) {

      slow()
      await loginDelius(page)


      const project = await createUpwProject(page, {
        providerName: team.provider,
        teamName: team.name,
        ...getProjectType('individual'), // TODO: This gives { projectType: 'Individual Placement - ICP (Individual Community Placement)' }
        projectAvailability: {
          // This allows us to record appointments for this project for any time, any day, starting from the sentence
          // date.
          //day: '[Please Select]', // This is a bit iffy, but it defaults to showing the day of the week even once you choose Weekly and this is how you unselect it
          frequency: 'Daily',
          // TODO rename
          startDate: dateForCreateCommunityEventFromPlainDate(testCase.sentenceDate),
          startTime: "00:00",
          endTime: "23:59"
        }
      })

      const person = deliusPerson()
      const crn: string = await createOffender(page, {
        person,
        providerName: team.provider,
      })

      await createCommunityEvent(page, { crn, allocation: { team: team },

                                 event: {
                                   // TODO: Sentence seems to be what it does if you don't provide `event` here and if
                                   // you just provide outcome then it picks "DRR Review" as the appearance type which doesn't give you our testCase.order as an outcome
                                   // and length comes from just again seeing what it puts if you put nothing
                                   appearanceType: "Sentence", plea: "Guilty", length: "6",
                                   outcome: testCase.order },
                                 date: dateForCreateCommunityEventFromPlainDate(testCase.sentenceDate)
      })

      await createRequirementForEvent(page, {
        crn,
        requirement: {
          category: testCase.requirement,
          subCategory: testCase.requirementSubType,
          length: testCase.lengthHours.toString()
        },
        team: team,
      })

      if (!project.projectAvailability.startTime || !project.projectAvailability.endTime) {
        // TODO
        throw new Error("project doesn't have projectAvailability")
      }

      return {
        crn,
        personOnProbation: new PersonOnProbation(person.firstName, person.lastName, crn, person.dob),
        // TODO sort out this cast, it's because of startTime and endTime and for some reason my check above isn't
        // satisfying the compiler
        project: new Project(project.projectName, project.projectCode, project.projectAvailability as ProjectAvailability)
      }
}

// Copied from e2e-tests/tests/people/create_appointment.spec.ts
// adjusted, now expects you to be on the PersonAppointmentsPage
async function createAppointmentAndRecordOutcome({ page, deliusUser, team, project, personOnProbation, appointmentToRecord }: { page: Page, deliusUser: DeliusUser, team: Team, project: Project, personOnProbation: PersonOnProbation, appointmentToRecord: AppointmentToRecord }) {
    const personAppointmentsPage = new PersonAppointmentsPage(page, personOnProbation.getFullName())
    await personAppointmentsPage.expect.toBeOnThePage()
    await personAppointmentsPage.clickAddAppointment()

    const appointmentTypePage = new ChooseAppointmentTypePage(page)
    await appointmentTypePage.expect.toBeOnThePage()
    await appointmentTypePage.chooseIndividual()
    await appointmentTypePage.continue()

    const datePage = new DatePage(page)
    await datePage.expect.toBeOnThePage()
    // TODO give this function a broader name
    await datePage.datePickerComponent.enterDate(dateForCreateCommunityEventFromPlainDate(appointmentToRecord.date))
    await datePage.continue()

    const chooseRegionPage = new ChooseRegionPage(page)
    await chooseRegionPage.expect.toBeOnThePage()
    await chooseRegionPage.chooseRegion(team.provider)
    await chooseRegionPage.continue()

    const chooseSupervisorPage = new ChooseSupervisorPage(page)

    const chooseProjectPage = await completeChooseSupervisor(page, chooseSupervisorPage, team)
    await chooseProjectPage.form.selectProject(team, project.name)
    const attendanceOutcomePage = await completeChooseProject(page, chooseProjectPage)

    const logHoursPage = await completeAttendedCompliedOutcome(page, attendanceOutcomePage)
    await logHoursPage.enterStartAndEndTime(startAndEndTimeForLogHoursPageFromPlainTimes(appointmentToRecord))
    await logHoursPage.continue()

    await completeCompliance(page)

    const confirmPage = new ConfirmPage(page)
    await confirmPage.expect.toBeOnThePage()

    // TODO this is a bit of a hack, it expects availability but really that assumes that availability is same as what
    // we're scheduling
    await confirmPage.expect.toShowAnswers(team.supervisor, startAndEndTimeForLogHoursPageFromPlainTimes(appointmentToRecord))
    await confirmPage.expect.toShowOutcome('Attended \u2013 complied')
    await confirmPage.expect.toShowComplianceAnswer()

    await confirmPage.selectAlertPractitioner()

    await confirmPage.confirmButtonLocator.click()

    await personAppointmentsPage.expect.toBeOnThePage()

    // TODO if we want to do a check like this, do it at the end
    /*
    await checkAppointmentOnDelius({
      page,
      team,
      person: personOnProbation,
      project,
      contactOutcome: { outcome: 'Attended - Complied' },
      hoursCredited: '4:00',
      outStanding: '0:00',
    })
    */
}

// TODO explain that createCommunityEvent expects a date although I don't really know how that works, we'll just do 9am
// for now
function dateForCreateCommunityEventFromPlainDate(plainDate: Temporal.PlainDate) {
  return new Date(plainDate.toPlainDateTime('09:00').toZonedDateTime('Europe/London').epochMilliseconds)
}

function startAndEndTimeForLogHoursPageFromPlainTimes({ startTime, endTime }: { startTime: Temporal.PlainTime, endTime: Temporal.PlainTime }) {
  return {
    startTime: startTime.toString(),
    endTime: endTime.toString()
  }
}

// TODO how should we handle this? if you do "Create new event" with Jan 1 2027 Delius tells you "This date cannot be
// later than today". This will probably need to actually have awareness of the scheme start date
function adjustedSentenceDate(testCaseSentenceDate: Temporal.PlainDate) {
  const today = Temporal.Now.plainDateISO('Europe/London')

  if (Temporal.PlainDate.compare(today, testCaseSentenceDate) < 0) {
    // If the test case's sentence date is in the future, return today instead
    // TODO this subtraction of days is to give ourselves some headroom for scheduling appointments that are after the
    // sentence date but not in the future — put this constraint into calculateAppointmentsToRecord and don't pull 10
    // days number out of thin air
    return today.subtract({ days: 10 })
  }

  return testCaseSentenceDate
}

interface AppointmentToRecord {
  date: Temporal.PlainDate
  startTime: Temporal.PlainTime
  endTime: Temporal.PlainTime
}

// TODO for appointments:
// "Appointment Date of 09/12/2026 must be on or after sentence date of 10/12/2026"
// TODO are there any constraints about when these hours must have happened relative to the scheme start date?
function calculateAppointmentsToRecord({ hoursToHaveWorked, sentenceDate }: { hoursToHaveWorked: number, sentenceDate: Temporal.PlainDate }): AppointmentToRecord[] {
  // I haven't thought through whether the algorithm below works with non-integer number of hours so let's just forbid
  // it for now
  if (!Number.isInteger(hoursToHaveWorked)) {
    throw new Error("Expected an integer hoursToHaveWorked")
  }

  /*
   * Constraints:
   *
   * 1. The appointment date must be on or after the sentence date.
   * 2. The longest an appointment can be is 00:00 to 23:59 on a single day; appointments cannot span multiple days.
   */

  const FULL_DAY_START_TIME = Temporal.PlainTime.from("00:00")
  const FULL_DAY_END_TIME = Temporal.PlainTime.from("23:59")
  const FULL_DAY_DURATION = FULL_DAY_START_TIME.until(FULL_DAY_END_TIME)

  const hoursToHaveWorkedDuration = Temporal.Duration.from({ hours: hoursToHaveWorked })

  // Break hoursToHaveWorked down into a number of full days (i.e. 00:00 to 23:59) and then a final non-full day.

  const fullDaysToHaveWorked = Math.floor(hoursToHaveWorkedDuration.total({ unit: 'second' }) / FULL_DAY_DURATION.total({ unit: 'second' }))
  const durationToHaveWorkedOnNonFullDay = hoursToHaveWorkedDuration.subtract(
    Temporal.Duration.from({
      seconds: fullDaysToHaveWorked * FULL_DAY_DURATION.total({ unit: 'second' })
    })
  )

  // Turn fullDaysToHaveWorked and durationToHaveWorkedOnNonFullDay into a list of appointments to record.
  let result: AppointmentToRecord[] = []
  let appointmentDate = sentenceDate

  // First, full days...
  for (let fullDayNumber = 1; fullDayNumber <= fullDaysToHaveWorked; fullDayNumber++) {
    result.push({ date: appointmentDate, startTime: FULL_DAY_START_TIME, endTime: FULL_DAY_END_TIME })
    //TODO: if we start from the sentence date and move forwards by days then we'll end up recording attended for
    //appointments in the future, so for simplicity's sake let's start by recording multiple appointments all on the
    //sentence date and see if it works 🤞
    //Hmm, no, it doesn't seem to, with appointmentDate advancement commented out API is giving
    /*
    Request To: POST /admin/appointments
Request Body: {"notes":"There were some issues","sensitive":null,"alertActive":true,"startTime":"00:00","endTime":"23:59","contactOutcomeCode":"ATTC","attendanceData":{"workQuality":"GOOD","behaviour":"POOR"},"supervisorOfficerCode":"N56A243","date":"2026-12-10","crn":"Y107131","deliusEventNumber":1,"projectCode":"N56iSNeWH"}
Response Code: 500
Response Body: {"status":500,"errors":[{"field":"","code":"UNKNOWN_ERROR","data":{"message":"409 Conflict from POST https://community-payback-and-delius-dev.hmpps.service.justice.gov.uk/projects/N56iSNeWH/appointments"}}],"warnings":[],"userMessage":"Unexpected error: 409 Conflict from POST https://community-payback-and-delius-dev.hmpps.service.justice.gov.uk/projects/N56iSNeWH/appointments","developerMessage":"409 Conflict from POST https://community-payback-and-delius-dev.hmpps.service.justice.gov.uk/projects/N56iSNeWH/appointments","content":null,"hasContent":false,"hasErrors":true,"hasWarnings":false,"success":false}
*/
    appointmentDate = appointmentDate.add({ days: 1 })
  }

  // ...then the remaining time.
  if (durationToHaveWorkedOnNonFullDay.sign !== 0) {
    result.push({ date: appointmentDate, startTime: FULL_DAY_START_TIME, endTime: FULL_DAY_START_TIME.add(durationToHaveWorkedOnNonFullDay) })
  }

  return result
}

