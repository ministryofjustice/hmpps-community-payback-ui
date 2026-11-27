//  Feature: Confirm the project to process a course completion against
//    As a case admin
//    I want to select the project
//    So that I can process the completion for the right project

//  Scenario: Selecting project team
//    Given I am on the form page
//    Then I should see the available project teams

//  Scenario: Navigating back
//    Given I am on the form page
//    When I click back
//    Then I should see the previous page

//  Scenario: Navigating back to history page if only one requirement
//    Given I am on the form page
//    When I click back
//    Then I should see the history page

//  Scenario: Navigating to unable to credit time page
//    Given I am on the form page
//    When I click the unable to credit time link
//    Then I should see the unable to credit time page

import appointmentSummaryFactory from '../../../../server/testutils/factories/appointmentSummaryFactory'
import caseDetailsSummaryFactory from '../../../../server/testutils/factories/caseDetailsSummaryFactory'
import courseCompletionFactory from '../../../../server/testutils/factories/courseCompletionFactory'
import courseCompletionFormFactory from '../../../../server/testutils/factories/courseCompletionFormFactory'
import pagedModelAppointmentSummaryFactory from '../../../../server/testutils/factories/pagedModelAppointmentSummaryFactory'
import pagedModelProjectOutcomeSummaryFactory from '../../../../server/testutils/factories/pagedModelProjectOutcomeSummaryFactory'
import providerTeamSummaryFactory from '../../../../server/testutils/factories/providerTeamSummaryFactory'
import unpaidWorkDetailsFactory from '../../../../server/testutils/factories/unpaidWorkDetailsFactory'
import AppointmentPage from '../../../pages/courseCompletions/process/appointmentPage'
import HistoryPage from '../../../pages/courseCompletions/process/historyPage'
import ProjectPage from '../../../pages/courseCompletions/process/projectPage'
import RequirementPage from '../../../pages/courseCompletions/process/requirementPage'
import UnableToCreditTimePage from '../../../pages/courseCompletions/process/unableToCreditTimePage'
import Page from '../../../pages/page'
import Utils from '../../../utils'

context('Project Page', () => {
  const courseCompletion = courseCompletionFactory.build({ region: 'code' })
  const teams = providerTeamSummaryFactory.buildList(2)
  const [team] = teams
  const projects = pagedModelProjectOutcomeSummaryFactory.build()
  const { providerCode } = courseCompletion.pdu
  const form = courseCompletionFormFactory.build({ team: undefined, project: undefined })

  beforeEach(() => {
    cy.task('reset')
    cy.task('stubSignIn')
    cy.signIn()
    cy.task('stubFindCourseCompletion', { courseCompletion })
    cy.task('stubGetCourseCompletionForm', form)
    cy.task('stubSaveCourseCompletionForm')
    cy.task('stubGetTeams', { teams: { providers: teams }, providerCode })
  })

  // Scenario: Selecting project
  it('enables selection of project team and project', () => {
    const [project] = projects.content
    cy.task('stubGetProjects', { teamCode: team.code, providerCode, projects })

    const pagedAppointments = pagedModelAppointmentSummaryFactory.build()
    cy.task('stubGetAppointments', {
      request: {},
      pagedAppointments,
    })

    //  Given I am on the form page
    const page = ProjectPage.visit(courseCompletion)

    // When I select a project team
    page.form.selectTeam(team)
    page.form.clickTeamSelect()
    page.form.teamInput.shouldHaveValue(team.code)

    // And I select a project and click continue
    page.form.selectProject(project)
    page.clickSubmit()

    // Then I see the next page
    Page.verifyOnPage(AppointmentPage)
  })

  it('displays any answered previously saved', () => {
    const [project] = projects.content
    const formWithTeamAndProject = courseCompletionFormFactory.build({ team: team.code, project: project.projectCode })
    cy.task('stubGetProjects', { teamCode: team.code, providerCode, projects })

    cy.task('stubGetCourseCompletionForm', formWithTeamAndProject)

    //  Given I am on the form page
    const page = ProjectPage.visit(courseCompletion)

    // Then I see the previously entered answers
    page.form.teamInput.shouldHaveValue(team.code)
    page.form.projectInput.shouldHaveValue(project.projectCode)
  })

  describe('validation', () => {
    // Scenario: displays team error
    it('displays error for team', () => {
      //  Given I am on the form page
      const page = ProjectPage.visit(courseCompletion)

      // When I click continue
      page.clickSubmit()

      // Then I see errors
      Page.verifyOnPage(ProjectPage)
      page.form.shouldShowTeamError()
    })

    // Scenario: displays project error
    it('displays error for project', () => {
      cy.task('stubGetProjects', { teamCode: team.code, providerCode, projects })

      //  Given I am on the form page
      const page = ProjectPage.visit(courseCompletion)

      // When I select a project team
      page.form.selectTeam(team)
      page.form.clickTeamSelect()
      page.form.teamInput.shouldHaveValue(team.code)

      // And I click continue
      page.clickSubmit()

      // Then I see errors
      Page.verifyOnPage(ProjectPage)
      page.form.shouldShowProjectError()
    })
  })

  // Scenario: Navigating back
  it('navigates back', () => {
    const caseDetailsSummary = caseDetailsSummaryFactory.build({ offender: { crn: form.crn } })

    cy.task('stubGetOffenderSummary', {
      caseDetailsSummary,
    })

    //  Given I am on the form page
    const page = ProjectPage.visit(courseCompletion)

    //  When I click back
    page.clickBack()

    // Then I should see the previous page
    Page.verifyOnPage(RequirementPage, courseCompletion)
  })

  // Scenario: Navigating back to history page if only one requirement
  it('navigates back', () => {
    const caseDetailsSummary = caseDetailsSummaryFactory.build({
      offender: { crn: form.crn },
      unpaidWorkDetails: [unpaidWorkDetailsFactory.build()],
    })

    cy.task('stubGetProjects', { teamCode: team.code, providerCode, projects })

    const appointments = appointmentSummaryFactory.buildList(3)

    cy.task('stubGetAppointments', {
      request: Utils.getEteAppointmentRequest(form.crn),
      pagedAppointments: pagedModelAppointmentSummaryFactory.build({ content: appointments }),
    })

    cy.task('stubGetOffenderSummary', {
      caseDetailsSummary,
    })

    // Given I am on the form page
    const page = ProjectPage.visit(courseCompletion)

    // When I click back
    page.clickBack()

    // Then I should see the history page
    Page.verifyOnPage(HistoryPage, courseCompletion)
  })

  // Scenario: Navigating to unable to credit time page
  it('navigates to unable to credit time page', () => {
    const caseDetailsSummary = caseDetailsSummaryFactory.build({ offender: { crn: form.crn } })

    cy.task('stubGetOffenderSummary', {
      caseDetailsSummary,
    })

    //  Given I am on the form page
    const page = ProjectPage.visit(courseCompletion)

    // When I click the unable to credit time link
    page.clickUnableToCreditTimeLink()

    // Then I should see the unable to credit time page
    Page.verifyOnPage(UnableToCreditTimePage, courseCompletion)
  })
})
