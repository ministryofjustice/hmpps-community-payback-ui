import { Page } from '@playwright/test'
import { login as loginDelius } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/login'
import { deliusPerson } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/utils/person'
import { createOffender } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/offender/create-offender'
import { createRequirementForEvent } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/requirement/create-requirement'
import { createCommunityEvent } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/event/create-event'
import { createUpwProject } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/upw/create-upw-project'
import { allocateCurrentCaseToUpwProject } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/upw/allocate-current-case-to-upw-project'
import { slow } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/common/common'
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
 * - if `schedule.dateOfAppointmentToNotAttend` is populated, an automatically scheduled appointment for the person on
 *   probation for this date on the created project
 *
 * Adapted from https://github.com/ministryofjustice/hmpps-probation-integration-e2e-tests/blob/b57d23fe47128c622546a63abf17683414ab1be8/test-data-setup/create-case-with-unpaid-work-allocation/create-case-with-unpaid-work-allocation.spec.ts.
 */
export async function createPersonOnProbationAndProject({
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

  // If we want to be able to mark them as not attended, then we need an automatically-generated appointment and this
  // means we need to create an allocation in Delius.
  const DO_ALLOCATION = false // TODO: Allocation is not working; it submits a page that is, as far as I can tell, properly populated, but then upon submitting it gets a validation error. I need to investigate further.
  if (DO_ALLOCATION && schedule.dateOfAppointmentToNotAttend) {
    await page.locator('a', { hasText: 'Personal Details' }).click()

    await allocateCurrentCaseToUpwProject(page, {
      crn,
      providerName: team.provider,
      teamName: team.name,
      projectName: project.projectName,
      ...getProjectType('individual'),

      // These three together should give us an automatically scheduled appointment for
      // dateOfAppointmentToNotAttend
      day: dayNameForDate(schedule.dateOfAppointmentToNotAttend),
      startDate: dateFromPlainDate(schedule.dateOfAppointmentToNotAttend),
      frequency: 'Weekly',
    })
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
