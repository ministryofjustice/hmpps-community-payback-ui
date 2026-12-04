import test from '../../fixtures/test'
import ConfirmPage from '../../pages/appointments/confirmPage'
import viewAppointmentFromList from '../../steps/viewAppointmentFromList'
import { completeAttendedCompliedOutcome } from '../../steps/completeAttendanceOutcome'
import completeCheckAppointmentDetails from '../../steps/completeCheckAppointmentDetails'
import completeChooseSupervisor from '../../steps/completeChooseSupervisor'
import completeCompliance from '../../steps/completeCompliance'
import { checkAppointmentOnDelius } from '../../steps/delius'
import searchForAnIndividualPlacement from '../../steps/searchForAnIndividualPlacement'
import selectAnIndividualPlacement from '../../steps/selectAnIndividualPlacement'
import signIn from '../../steps/signIn'
import completeChooseProject from '../../steps/completeChooseProject'

test('Update an individual placement appointment with attended complied', async ({
  page,
  deliusUser,
  team,
  project,
  personOnProbation,
  appointment,
}) => {
  const homePage = await signIn(page, deliusUser)

  const findIndividualPlacementsPage = await searchForAnIndividualPlacement(page, homePage, team)

  await findIndividualPlacementsPage.expect.toSeeResults()

  const projectPage = await selectAnIndividualPlacement(page, findIndividualPlacementsPage, project.name)

  await projectPage.expect.toSeeAppointmentForCrn(personOnProbation.crn, appointment.date)

  const checkAppointmentDetailsPage = await viewAppointmentFromList(page, projectPage, personOnProbation.crn)
  const chooseSupervisorPage = await completeCheckAppointmentDetails(page, checkAppointmentDetailsPage)

  const chooseProjectPage = await completeChooseSupervisor(page, chooseSupervisorPage, team)
  const attendanceOutcomePage = await completeChooseProject(page, chooseProjectPage)

  const logHoursPage = await completeAttendedCompliedOutcome(page, attendanceOutcomePage)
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

  await projectPage.expect.toBeOnThePage()

  await checkAppointmentOnDelius({
    page,
    team,
    person: personOnProbation,
    project,
    contactOutcome: { outcome: 'Attended - Complied' },
    hoursCredited: '4:00',
    outStanding: '0:00',
  })
})
