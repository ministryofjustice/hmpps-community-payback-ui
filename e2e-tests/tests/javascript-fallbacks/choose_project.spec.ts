import { expect } from '@playwright/test'
import test from '../../fixtures/test'
import signIn from '../../steps/signIn'
import completeChooseSupervisor from '../../steps/completeChooseSupervisor'
import FindAPersonPage from '../../pages/findAPersonPage'
import PersonAppointmentsPage from '../../pages/people/personAppointmentsPage'
import ChooseAppointmentTypePage from '../../pages/appointments/chooseAppointmentTypePage'
import DatePage from '../../pages/appointments/datePage'
import ChooseRegionPage from '../../pages/appointments/chooseRegionPage'
import ChooseSupervisorPage from '../../pages/appointments/chooseSupervisorPage'
import AttendanceOutcomePage from '../../pages/appointments/attendanceOutcomePage'

test.describe('Without javascript', () => {
  test.use({ javaScriptEnabled: false })

  test(
    'Select a project for an appointment',
    { tag: '@use-induction-placement-type' },
    async ({ page, deliusUser, team, project, personOnProbation }) => {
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

      const chooseProject = await completeChooseSupervisor(page, new ChooseSupervisorPage(page), team)
      await chooseProject.expect.toBeOnThePage()

      await page.getByLabel('Choose project team').selectOption({ label: team.name })
      await page.getByRole('button', { name: 'Select team', exact: true }).click()

      const projectSelect = page.getByLabel('Choose project', { exact: true })
      await expect(projectSelect).toBeEnabled()
      await projectSelect.selectOption({ label: project.name })
      await expect(projectSelect).toHaveValue(project.code)

      await chooseProject.continue()
      await new AttendanceOutcomePage(page).expect.toBeOnThePage()
    },
  )
})
