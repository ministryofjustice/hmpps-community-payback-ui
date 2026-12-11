import { expect } from '@playwright/test'
import { login as deliusLogin } from '@ministryofjustice/hmpps-probation-integration-e2e-tests/steps/delius/login'
import base from '../../fixtures/test'
import setupProject from '../../fixtures/project.fixture'
import setupPersonOnProbation from '../../fixtures/personOnProbation.fixture'
import signIn from '../../steps/signIn'
import sendCourseCompletionMessage from '../../steps/sendCourseCompletionMessage'
import SearchCourseCompletionsPage from '../../pages/courseCompletions/searchCourseCompletionsPage'
import CourseCompletionDetailsPage from '../../pages/courseCompletions/courseCompletionDetailsPage'
import CourseCompletionFormPage from '../../pages/courseCompletions/courseCompletionFormPage'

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
      await deliusLogin(page)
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

  test('Search for projects', async ({
    eteExternalApiClient,
    page,
    deliusUser,
    e2eProjects,
    team,
    setupData: { personOnProbation },
  }) => {
    await page.goto('/sign-out')
    await expect(page.locator('h1')).toContainText('Sign in')

    const personName = personOnProbation.getFullName()
    await sendCourseCompletionMessage({ eteExternalApiClient, team, personOnProbation })

    const homePage = await signIn(page, deliusUser)
    await homePage.courseCompletionsLink.click()

    const searchCourseCompletionsPage = new SearchCourseCompletionsPage(
      page,
      'Process Community Campus course completions',
    )

    await searchCourseCompletionsPage.pduFilter.selectRegion(team.provider)
    await searchCourseCompletionsPage.applyRegion()
    await searchCourseCompletionsPage.pduFilter.selectPdu(team.pdu)
    await searchCourseCompletionsPage.submitForm()

    await searchCourseCompletionsPage.expect.toSeeSearchResults()

    await searchCourseCompletionsPage.clickCourseCompletion(personName)

    const courseCompletionsDetailsPage = new CourseCompletionDetailsPage(page, personName)
    await courseCompletionsDetailsPage.expect.toBeOnThePage()
    await courseCompletionsDetailsPage.clickProcess()

    const courseCompletionFormPage = new CourseCompletionFormPage(page)

    await courseCompletionFormPage.expect.toBeOnThePage('crn')
    await courseCompletionFormPage.search.enterSearchTerm(personOnProbation.crn)
    await courseCompletionFormPage.search.submitForm()
    await courseCompletionFormPage.people.clickPersonLink(personOnProbation.crn)

    await courseCompletionFormPage.expect.toBeOnThePage('person')
    await courseCompletionFormPage.continue()

    await courseCompletionFormPage.expect.toBeOnThePage('history')
    await courseCompletionFormPage.continue()

    const [projectName] = e2eProjects
    await courseCompletionFormPage.expect.toBeOnThePage('project')
    await courseCompletionFormPage.projectQuestions.selectTeam(team)
    await courseCompletionFormPage.projectQuestions.applyTeamButtonLocator.click()
    await courseCompletionFormPage.projectQuestions.selectProject(projectName)
    await courseCompletionFormPage.continue()

    await courseCompletionFormPage.expect.toBeOnThePage('outcome')
    const timeCredited = { hours: '1', minutes: '10' }
    const date = new Date()
    await courseCompletionFormPage.completeOutcomeForm(timeCredited, date)
    await courseCompletionFormPage.continue()

    await courseCompletionFormPage.expect.toBeOnThePage('confirm')
    await courseCompletionFormPage.selectAlertPractitioner()
    await courseCompletionFormPage.continue()

    await searchCourseCompletionsPage.expect.toBeOnThePage()
    await searchCourseCompletionsPage.expect.toSeeSearchResults()
    await searchCourseCompletionsPage.courseCompletions.expect.notToHaveRowWithContent(personName)
  })
})
