import { Page, test } from '@playwright/test'
import { login as loginDelius } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/login'
import { deliusPerson } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/utils/person'
import { createOffender } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/offender/create-offender'
import { createRequirementForEvent } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/requirement/create-requirement'
import { createCommunityEvent } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/event/create-event'
import { createUpwProject } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/upw/create-upw-project'
import { slow } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/common/common'
import createUpwAppointment from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/upw/create-upw-appointment'
import { Team } from '../../../fixtures/testOptions'
import Project from '../../../delius/project'
import PersonOnProbation from '../../../delius/personOnProbation'
import ConfirmPage from '../../../pages/appointments/confirmPage'
import ChooseRegionPage from '../../../pages/appointments/chooseRegionPage'
import AdjustHoursPage from '../../../pages/people/adjustHoursPage'
import AdjustHoursConfirmPage from '../../../pages/people/adjustHoursConfirmPage'
import DatePage from '../../../pages/appointments/datePage'
import ChooseSupervisorPage from '../../../pages/appointments/chooseSupervisorPage'
import ChooseAppointmentTypePage from '../../../pages/appointments/chooseAppointmentTypePage'
import PersonAppointmentsPage from '../../../pages/people/personAppointmentsPage'
import HomePage from '../../../pages/homePage'
import FindAPersonPage from '../../../pages/findAPersonPage'
import { completeAttendedCompliedOutcome } from '../../../steps/completeAttendanceOutcome'
import completeChooseSupervisor from '../../../steps/completeChooseSupervisor'
import completeChooseProject from '../../../steps/completeChooseProject'
import completeCompliance from '../../../steps/completeCompliance'
import getProjectType from '../../../delius/projectType'
import { IncentivesSchemeTestCase } from './test_cases'
import { AdjustmentToRecord, AppointmentToRecord, IncentivesSchemeTestCaseSchedule } from './scheduling'

/**
 * Orders for which Delius requires the "Second Length" field (which is displayed conditionally depending on the order) when creating an event.
 *
 * (Not exhaustive, just those that I've come across in our test cases.)
 */
const ordersRequiringSecondLength = new Set(['SA2020 Suspended Sentence Order'])

/**
 * Uses Delius to create:
 *
 * - a person on probation with a community event and unpaid work requirement as described by `schedule` and `testCase`
 *
 * - an unpaid work project which allows the recording of appointments for any time and any day, starting from
 *  `schedule.sentenceDate` until `schedule.scheduleEndDate`
 *
 * - for each date in `schedule.dateOfAppointmentToNotAttend` (if any), an appointment for the person on probation for this date
 *   on the created project, with a recorded outcome of unacceptable absence
 *
 * Adapted from https://github.com/ministryofjustice/hmpps-probation-integration-e2e-tests/blob/b57d23fe47128c622546a63abf17683414ab1be8/test-data-setup/create-case-with-unpaid-work-allocation/create-case-with-unpaid-work-allocation.spec.ts.
 */
export async function createPersonOnProbationAndProjectAndRecordNonCompliance({
  page,
  team,
  testCase,
  schedule,
}: {
  page: Page
  team: Team
  testCase: Pick<IncentivesSchemeTestCase, 'order' | 'requirement' | 'requirementSubType' | 'lengthHours'>
  schedule: IncentivesSchemeTestCaseSchedule
}) {
  slow()
  await loginDelius(page)

  const project = await createUpwProject(page, {
    providerName: team.provider,
    teamName: team.name,
    ...getProjectType('individual'),
    endDate: dateFromPlainDate(schedule.scheduleEndDate),
    projectAvailability: {
      // The values here allow us to record appointments for this project for any time, any day, starting from the
      // sentence date.

      frequency: 'Daily',
      startDate: dateFromPlainDate(schedule.sentenceDate),
      endDate: dateFromPlainDate(schedule.scheduleEndDate),
      startTime: '00:00',
      endTime: '23:59',
    },
  })

  const person = deliusPerson()
  const crn: string = await createOffender(page, {
    person,
    providerName: team.provider,
  })

  await createCommunityEvent(page, {
    crn,
    allocation: { team },

    event: {
      appearanceType: 'Sentence',
      plea: 'Guilty',
      length: '6', // Arbitrary, copied from a default I saw
      outcome: testCase.order,
      secondLength: ordersRequiringSecondLength.has(testCase.order)
        ? { value: '6', unit: 'Months' } /* Arbitrary */
        : undefined,
    },
    date: dateFromPlainDate(schedule.sentenceDate),
  })

  await createRequirementForEvent(page, {
    crn,
    requirement: {
      category: testCase.requirement,
      subCategory: testCase.requirementSubType,
      length: testCase.lengthHours.toString(),
    },
    team,
  })

  for (const dateOfAppointmentToNotAttend of schedule.datesOfAppointmentsToNotAttend) {
    // eslint-disable-next-line no-await-in-loop -- These need to happen in serial
    await (async () => {
      await page.locator('a', { hasText: 'Personal Details' }).click()

      // Adapted from our appointment.fixture.ts; I was having a lot of issues getting createUpwAppointment to work (when I
      // use the page in Delius, selecting the project automatically populates start time / end time / availability but for
      // some reason when Playwright selects it it's not happening, so I've just copied a known-good incantation)
      await createUpwAppointment(page, {
        crn,
        projectName: project.projectName,
        date: dateFromPlainDate(dateOfAppointmentToNotAttend),
        providerName: team.provider,
        teamName: team.name,
        startTime: '0:00', // Arbitrary
        endTime: '06:00', // Arbitrary
        ...getProjectType('individual'),
        allocation: `${dayNameForDate(dateOfAppointmentToNotAttend)}(00:00 - 23:59)`,
        contactOutcome: 'Unacceptable Absence (CP Only)',
      })
    })()
  }

  return {
    personOnProbation: new PersonOnProbation(person.firstName, person.lastName, crn, person.dob),
    project: (() => {
      if (!project.projectAvailability.startTime || !project.projectAvailability.endTime) {
        throw new Error("project doesn't have projectAvailability")
      }

      return new Project(project.projectName, project.projectCode, {
        ...project.projectAvailability,
        startTime: project.projectAvailability.startTime,
        endTime: project.projectAvailability.endTime,
      })
    })(),
  }
}

/**
 * Uses our service to navigate to the person on probation's page.
 *
 * Precondition: You must be on the `HomePage`.
 * Postcondition: When this method returns, you will be on the `PersonAppointmentsPage`.
 */
export async function navigateToPersonOnProbation({ page, crn }: { page: Page; crn: string }) {
  const homePage = new HomePage(page)
  await homePage.findAPersonLinkLocator.click()

  const findAPersonPage = new FindAPersonPage(page)
  await findAPersonPage.expect.toBeOnThePage()
  await findAPersonPage.search.enterSearchTerm(crn)
  await findAPersonPage.search.submitForm()
  await findAPersonPage.people.clickPersonLink(crn)
}

/**
 * Uses our service to add a new appointment as described by `appointmentToRecord`, recording an 'Attended – Complied'
 * outcome.
 *
 * Precondition: You must be on the `PersonAppointmentsPage`.
 * Postcondition: When this method returns, you will be on the `PersonAppointmentsPage` again.
 *
 * Adapted from e2e-tests/tests/people/create_appointment.spec.ts.
 */
export async function createAppointmentAndRecordOutcome({
  page,
  team,
  project,
  personOnProbation,
  appointmentToRecord,
}: {
  page: Page
  team: Team
  project: Project
  personOnProbation: PersonOnProbation
  appointmentToRecord: AppointmentToRecord
}) {
  const personAppointmentsPage = new PersonAppointmentsPage(page, personOnProbation.getFullName())
  await personAppointmentsPage.expect.toBeOnThePage()
  await personAppointmentsPage.clickAddAppointment()

  const appointmentTypePage = new ChooseAppointmentTypePage(page)
  await appointmentTypePage.expect.toBeOnThePage()
  await appointmentTypePage.chooseIndividual()
  await appointmentTypePage.continue()

  const datePage = new DatePage(page)
  await datePage.expect.toBeOnThePage()
  await datePage.datePickerComponent.enterDate(dateFromPlainDate(appointmentToRecord.date))
  await datePage.continue()

  const chooseRegionPage = new ChooseRegionPage(page)
  await chooseRegionPage.expect.toBeOnThePage()
  await chooseRegionPage.chooseRegion(team.provider)
  await chooseRegionPage.continue()

  const chooseSupervisorPage = new ChooseSupervisorPage(page)

  const chooseProjectPage = await completeChooseSupervisor(page, chooseSupervisorPage, team)
  await chooseProjectPage.form.selectTeam(team)
  await chooseProjectPage.form.selectProject(project.name)
  const attendanceOutcomePage = await completeChooseProject(page, chooseProjectPage)

  const logHoursPage = await completeAttendedCompliedOutcome(page, attendanceOutcomePage)
  await logHoursPage.enterStartAndEndTime(startAndEndTimeForLogHoursPageFromPlainTimes(appointmentToRecord))
  await logHoursPage.continue()

  await completeCompliance(page)

  const confirmPage = new ConfirmPage(page)
  await confirmPage.expect.toBeOnThePage()

  await confirmPage.expect.toShowAnswers(
    team.supervisor,
    startAndEndTimeForLogHoursPageFromPlainTimes(appointmentToRecord),
  )
  await confirmPage.expect.toShowOutcome('Attended \u2013 complied')
  await confirmPage.expect.toShowComplianceAnswer()

  await confirmPage.selectAlertPractitioner()

  await confirmPage.confirmButtonLocator.click()

  await personAppointmentsPage.expect.toBeOnThePage()
}

/**
 * Uses our service to record an adjustment as described by `adjustmentToRecord`, with reason 'Transfer from Another
 * Provider'.
 *
 * Precondition: You must be on the `PersonAppointmentsPage`.
 *
 * Adapted from e2e-tests/tests/people/add_adjustment.spec.ts.
 */
export async function addTimeTransferredFromAnotherProviderAdjustment({
  page,
  personOnProbation,
  adjustmentToRecord,
}: {
  page: Page
  personOnProbation: PersonOnProbation
  adjustmentToRecord: AdjustmentToRecord
}) {
  // Precondition
  const personAppointmentsPage = new PersonAppointmentsPage(page, personOnProbation.getFullName())
  await personAppointmentsPage.expect.toBeOnThePage()

  await personAppointmentsPage.clickAdjustHours()

  const adjustHoursPage = new AdjustHoursPage(page, personOnProbation.getFullName())
  await adjustHoursPage.expect.toBeOnThePage()
  await adjustHoursPage.datePickerComponent.enterDate(dateFromPlainDate(adjustmentToRecord.date))
  await adjustHoursPage.setReason('Transfer from another provider')
  await adjustHoursPage.hoursAndMinutesComponent.enterHours(
    adjustmentToRecord.duration.hours.toString(),
    adjustmentToRecord.duration.minutes.toString(),
  )
  await adjustHoursPage.continue()

  const adjustHoursConfirmPage = new AdjustHoursConfirmPage(page, personOnProbation.getFullName())
  await adjustHoursConfirmPage.expect.toBeOnThePage()
  await adjustHoursConfirmPage.submit()
}

/**
 * The Incentives Scheme details that our service displays for a person on probation.
 *
 * Example of the summary list these are read from:
 *
 * ```
 * Current discount                 0 minutes
 * Maximum discount                 25 hours
 * Projected discount               0 minutes
 * Qualifying threshold             25 hours
 * Qualifying time worked           0 minutes
 * Status                           INELIGIBLE
 * Total requirement                100 hours
 * Total time worked                0 minutes
 * Discount percentage              50%
 * Maximum discount percentage      25%
 * Qualifying threshold percentage  25%
 * ```
 */
export type IncentivesSchemeActualResult = {
  currentDiscount: Temporal.Duration
  maximumDiscount: Temporal.Duration
  projectedDiscount: Temporal.Duration
  qualifyingThreshold: Temporal.Duration
  qualifyingTimeWorked: Temporal.Duration
  status: string
  totalRequirement: Temporal.Duration
  totalTimeWorked: Temporal.Duration
  discountPercentage: string
  maximumDiscountPercentage: string
  qualifyingThresholdPercentage: string
}

/**
 * Uses our service to fetch the Incentives Scheme details displayed for the person on probation, and adds them to the
 * current test's annotations.
 *
 * Precondition: You must be on the `PersonAppointmentsPage`.
 */
export async function getAndAnnotateActualResult({
  page,
  personFullName,
}: {
  page: Page
  personFullName: string
}): Promise<IncentivesSchemeActualResult> {
  // Precondition
  const personAppointmentsPage = new PersonAppointmentsPage(page, personFullName)
  await personAppointmentsPage.expect.toBeOnThePage()

  const details = await personAppointmentsPage.getIncentivesSchemeDetails()

  const value = (label: string) => {
    const result = details[label]
    if (result === undefined) {
      throw new Error(`Incentives Scheme details has no row "${label}"`)
    }
    return result
  }

  const durationValue = (label: string) => durationFromHumanReadable(value(label))

  const actualResult: IncentivesSchemeActualResult = {
    currentDiscount: durationValue('Current discount'),
    maximumDiscount: durationValue('Maximum discount'),
    projectedDiscount: durationValue('Projected discount'),
    qualifyingThreshold: durationValue('Qualifying threshold'),
    qualifyingTimeWorked: durationValue('Qualifying time worked'),
    status: value('Status'),
    totalRequirement: durationValue('Total requirement'),
    totalTimeWorked: durationValue('Total time worked'),
    discountPercentage: value('Discount percentage'),
    maximumDiscountPercentage: value('Maximum discount percentage'),
    qualifyingThresholdPercentage: value('Qualifying threshold percentage'),
  }

  test.info().annotations.push({ type: 'Actual result', description: JSON.stringify(actualResult, null, 2) })

  return actualResult
}

/**
 * Parses a duration formatted by the server's `DateTimeFormats.durationToHumanReadable` (e.g. "12 hours 30 minutes",
 * "1 hour", "0 minutes") back into a `Temporal.Duration`.
 */
function durationFromHumanReadable(text: string): Temporal.Duration {
  const units = {
    hour: 'hours',
    minute: 'minutes',
    second: 'seconds',
    millisecond: 'milliseconds',
    microsecond: 'microseconds',
    nanosecond: 'nanoseconds',
  } as const

  const tokens = text.trim().split(/\s+/)
  if (tokens.length === 0 || tokens.length % 2 !== 0) {
    throw new Error(`Unable to parse duration "${text}"`)
  }

  const durationLike: Partial<Record<(typeof units)[keyof typeof units], number>> = {}

  for (let i = 0; i < tokens.length; i += 2) {
    const [valueText, unitText] = [tokens[i], tokens[i + 1]]
    const unit = units[unitText.replace(/s$/, '') as keyof typeof units]
    if (!/^\d+$/.test(valueText) || unit === undefined || durationLike[unit] !== undefined) {
      throw new Error(`Unable to parse duration "${text}"`)
    }
    durationLike[unit] = Number(valueText)
  }

  return Temporal.Duration.from(durationLike)
}

/**
 * Converts a `PlainDate` into a `Date` that can be passed to E2E test methods that use a `Date` to represent a calendar
 * day (for which `PlainDate` is really the more appropriate type).
 */
function dateFromPlainDate(plainDate: Temporal.PlainDate) {
  return new Date(plainDate.toPlainDateTime('09:00').toZonedDateTime('Europe/London').epochMilliseconds)
}

/**
 * Formats `startTime` and `endTime` to use as inputs on `LogHoursPage`.
 */
function startAndEndTimeForLogHoursPageFromPlainTimes({
  startTime,
  endTime,
}: {
  startTime: Temporal.PlainTime
  endTime: Temporal.PlainTime
}) {
  return {
    startTime: startTime.toString(),
    endTime: endTime.toString(),
  }
}

/**
 * Returns one of "Monday", "Tuesday", etc.
 */
function dayNameForDate(date: Temporal.PlainDate) {
  return date.toLocaleString('en-GB', { weekday: 'long' })
}
