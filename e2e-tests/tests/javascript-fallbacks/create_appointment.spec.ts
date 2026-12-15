import { expect } from '@playwright/test'
import { login } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/login'
import base from '../../fixtures/test'
import setupProject from '../../fixtures/project.fixture'
import setupPersonOnProbation from '../../fixtures/personOnProbation.fixture'
import signIn from '../../steps/signIn'
import FindAPersonPage from '../../pages/findAPersonPage'
import PersonAppointmentsPage from '../../pages/people/personAppointmentsPage'
import ChooseAppointmentTypePage from '../../pages/appointments/chooseAppointmentTypePage'
import DatePage from '../../pages/appointments/datePage'
import ChooseRegionPage from '../../pages/appointments/chooseRegionPage'
import ChooseSupervisorPage from '../../pages/appointments/chooseSupervisorPage'
import AttendanceOutcomePage from '../../pages/appointments/attendanceOutcomePage'
import ChooseProjectPage from '../../pages/appointments/chooseProjectPage'
import { completeAttendedCompliedOutcome } from '../../steps/completeAttendanceOutcome'
import completeCompliance from '../../steps/completeCompliance'
import ConfirmPage from '../../pages/appointments/confirmPage'

const test = base.extend<{
  setupData: {
    project: Awaited<ReturnType<typeof setupProject>>
    personOnProbation: Awaited<ReturnType<typeof setupPersonOnProbation>>
  }
}>({
  setupData: async ({ browser, team, placementType }, use, testInfo) => {
    const context = await browser.newContext({ javaScriptEnabled: true })
    try {
      const page = await context.newPage()
      await login(page)
      const project = await setupProject({ page, team, placementType, isLoggedInToDelius: true })
      const personOnProbation = await setupPersonOnProbation({ page, team, testInfo, isLoggedInToDelius: true })
      await use({ project, personOnProbation })
    } finally {
      await context.close()
    }
  },
})

test.describe('Without javascript', () => {
  test.use({ javaScriptEnabled: false })

  test(
    'Select a project for an appointment',
    { tag: '@use-induction-placement-type' },
    async ({ page, deliusUser, team, setupData: { project, personOnProbation } }) => {
      await page.goto('/sign-out')
      await expect(page.locator('h1')).toContainText('Sign in')

      const homePage = await signIn(page, deliusUser)
      await homePage.findAPersonLinkLocator.click()

      const findPerson = new FindAPersonPage(page)
      await findPerson.expect.toBeOnThePage()
      await findPerson.search.enterSearchTerm(personOnProbation.crn)
      await findPerson.search.submitForm()
      await findPerson.people.clickPersonLink(personOnProbation.crn)

      const appointments = new PersonAppointmentsPage(page, personOnProbation.getFullName())
      await appointments.expect.toBeOnThePage()
      await appointments.clickAddAppointment()

      const appointmentType = new ChooseAppointmentTypePage(page)
      await appointmentType.expect.toBeOnThePage()
      await appointmentType.chooseInduction()
      await appointmentType.continue()

      const date = new DatePage(page)
      await date.expect.toBeOnThePage()
      await date.datePickerComponent.enterDate(new Date())
      await date.continue()

      const region = new ChooseRegionPage(page)
      await region.expect.toBeOnThePage()
      await region.chooseRegion(team.provider)
      await region.continue()

      const supervisor = new ChooseSupervisorPage(page)
      await supervisor.expect.toBeOnThePage()
      await supervisor.supervisingTeamInputLocator.selectOption({ label: team.name })
      await supervisor.selectTeamLocator.click()
      await expect(supervisor.supervisorInputLocator).toBeVisible()
      await supervisor.supervisorInputLocator.selectOption({ label: team.supervisor })
      await supervisor.continue()

      const chooseProject = await new ChooseProjectPage(page)
      await chooseProject.expect.toBeOnThePage()

      await chooseProject.form.selectTeam(team)
      await chooseProject.form.applyTeamButtonLocator.click()
      await chooseProject.form.selectProject(project.name)
      await chooseProject.continue()

      const attendanceOutcomePage = new AttendanceOutcomePage(page)

      const logHoursPage = await completeAttendedCompliedOutcome(page, attendanceOutcomePage, true)
      // strictNullChecks-todo -- From initial strictNullChecks audit
      await logHoursPage.enterStartAndEndTime(project.availability)
      await logHoursPage.continue()

      await completeCompliance(page)

      const confirmPage = new ConfirmPage(page)
      await confirmPage.expect.toBeOnThePage()

      // strictNullChecks-todo -- From initial strictNullChecks audit
      await confirmPage.expect.toShowAnswers(team.supervisor, project.availability)
      await confirmPage.expect.toShowOutcome('Attended \u2013 complied')
      await confirmPage.expect.toShowComplianceAnswer()
      await confirmPage.selectAlertPractitioner()

      await confirmPage.confirmButtonLocator.click()

      await appointments.expect.toBeOnThePage()
    },
  )
})
