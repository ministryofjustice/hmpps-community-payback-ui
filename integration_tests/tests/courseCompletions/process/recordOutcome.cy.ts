//  Feature: Complete appointment details
//    As a case admin
//    I want to record an outcome for a person
//    So that I can process the completion for the right person

//  Scenario: Submitting the form
//    Given I am on the form page
//    When I complete the form
//    Then I should see the next page of the form

//  Scenario: Validating the form
//    Given I am on the form page
//    When I submit an invalid form
//    Then I should see the page with errors

//  Scenario: Navigating back
//    Given I am on the form page
//    When I click back
//    Then I should see the previous page

//  Scenario: Navigating back to project page if no existing appointments
//    Given I am on the form page
//    And there are no existing appointments
//    When I click back
//    Then I should see the project page

//  Scenario: Navigating to unable to credit time page
//    Given I am on the form page
//    When I click the unable to credit time link
//    Then I should see the unable to credit time page

import appointmentFactory from '../../../../server/testutils/factories/appointmentFactory'
import caseDetailsSummaryFactory from '../../../../server/testutils/factories/caseDetailsSummaryFactory'
import courseCompletionFactory from '../../../../server/testutils/factories/courseCompletionFactory'
import courseCompletionFormFactory from '../../../../server/testutils/factories/courseCompletionFormFactory'
import offenderFullFactory from '../../../../server/testutils/factories/offenderFullFactory'
import pagedModelAppointmentSummaryFactory from '../../../../server/testutils/factories/pagedModelAppointmentSummaryFactory'
import pagedModelProjectOutcomeSummaryFactory from '../../../../server/testutils/factories/pagedModelProjectOutcomeSummaryFactory'
import providerTeamSummaryFactory from '../../../../server/testutils/factories/providerTeamSummaryFactory'
import unpaidWorkDetailsFactory from '../../../../server/testutils/factories/unpaidWorkDetailsFactory'
import DateTimeFormats from '../../../../server/utils/dateTimeUtils'
import AppointmentPage from '../../../pages/courseCompletions/process/appointmentPage'
import ConfirmDetailsPage from '../../../pages/courseCompletions/process/confirmDetailsPage'
import OutcomePage from '../../../pages/courseCompletions/process/outcomePage'
import UnableToCreditTimePage from '../../../pages/courseCompletions/process/unableToCreditTimePage'
import Page from '../../../pages/page'
import ProjectPage from '../../../pages/courseCompletions/process/projectPage'

context('Outcome Page', () => {
  const courseCompletion = courseCompletionFactory.build()
  const upwDetails = unpaidWorkDetailsFactory.build()
  const caseDetailsSummary = caseDetailsSummaryFactory.build({
    offender: offenderFullFactory.build(),
    unpaidWorkDetails: [upwDetails],
  })
  const emptyFields = {
    timeToCredit: undefined,
    'date-day': undefined,
    'date-month': undefined,
    'date-year': undefined,
    notes: undefined,
    isSensitive: undefined,
  }

  const courseCompletionForm = courseCompletionFormFactory.build({
    ...emptyFields,
    deliusEventNumber: upwDetails.eventNumber,
    crn: caseDetailsSummary.offender.crn,
  })

  beforeEach(() => {
    cy.task('reset')
    cy.task('stubSignIn')
    cy.signIn()
    cy.task('stubFindCourseCompletion', { courseCompletion })

    cy.task('stubGetCourseCompletionForm', courseCompletionForm)
    cy.task('stubSaveCourseCompletionForm')
    cy.task('stubGetOffenderSummary', {
      caseDetailsSummary,
    })
    const appointment = appointmentFactory.build({
      sensitive: undefined,
      projectCode: courseCompletionForm.project,
      id: courseCompletionForm.appointmentIdToUpdate,
    })
    cy.task('stubGetCourseCompletionHistory', {
      id: courseCompletion.id,
      courseCompletions: [courseCompletion],
    })

    cy.task('stubFindAppointment', { appointment })
  })

  // Scenario: Submitting the form
  it('continues to the next page on submit', () => {
    const teams = providerTeamSummaryFactory.buildList(2)
    const [team] = teams
    const projects = pagedModelProjectOutcomeSummaryFactory.build()
    const [project] = projects.content
    const { providerCode } = courseCompletion.pdu
    const request = {
      outcomeCodes: ['NO_OUTCOME'],
      projectTypeGroup: 'ETE',
      projectCodes: [project.projectCode],
      crn: caseDetailsSummary.offender.crn,
      fromDate: DateTimeFormats.dateObjToIsoString(new Date()),
    }

    cy.task(
      'stubGetCourseCompletionForm',
      courseCompletionFormFactory.build({
        ...emptyFields,
        deliusEventNumber: upwDetails.eventNumber,
        crn: caseDetailsSummary.offender.crn,
        project: project.projectCode,
        team: team.code,
        appointmentIdToUpdate: undefined,
      }),
    )
    cy.task('stubGetProjects', { teamCode: team.code, providerCode, projects })
    cy.task('stubGetTeams', { teams: { providers: teams }, providerCode })
    cy.task('stubGetAppointments', { request, pagedAppointments: pagedModelAppointmentSummaryFactory.build() })

    //  Given I am on the form page
    const page = OutcomePage.visit(courseCompletion)
    page.courseDetails.shouldShowCourseDetails()
    page.shouldShowRequirementDetails(upwDetails)
    page.completionDetails.shouldShowCompletionDetails(courseCompletion)

    //  When I complete the form
    page.timeInput.enterTime()
    page.clearAppointmentDate()
    page.enterAppointmentDate('15', '03', '2026')
    page.notesQuestions.completeForm()
    page.clickSubmit()

    // Then I should see the next page of the form
    Page.verifyOnPage(ConfirmDetailsPage, courseCompletion)
  })

  // Scenario: Validating the form
  it('validates the form', () => {
    const notes = 'Test note'

    //  Given I am on the form page
    const page = OutcomePage.visit(courseCompletion)
    page.clearAppointmentDate()

    //  When I submit an invalid form
    // And I enter notes
    page.notesQuestions.notesField().type(notes)
    page.notesQuestions.checkIsSensitive()
    page.clickSubmit()

    // Then I should see the page with errors
    Page.verifyOnPage(OutcomePage, courseCompletion)
    page.shouldShowErrors()
    page.notesQuestions.shouldShowNotes(notes)
    page.notesQuestions.shouldShowIsSensitiveValue()
  })

  // Scenario: Navigating back
  it('navigates back', () => {
    const teams = providerTeamSummaryFactory.buildList(2)
    const [team] = teams
    const projects = pagedModelProjectOutcomeSummaryFactory.build()
    const [project] = projects.content
    const request = {
      outcomeCodes: ['NO_OUTCOME'],
      projectTypeGroup: 'ETE',
      projectCodes: [project.projectCode],
      crn: caseDetailsSummary.offender.crn,
      fromDate: DateTimeFormats.dateObjToIsoString(new Date()),
    }

    cy.task(
      'stubGetCourseCompletionForm',
      courseCompletionFormFactory.build({
        ...emptyFields,
        deliusEventNumber: upwDetails.eventNumber,
        crn: caseDetailsSummary.offender.crn,
        project: project.projectCode,
        team: team.code,
        appointmentIdToUpdate: undefined,
      }),
    )
    cy.task('stubGetAppointments', { request, pagedAppointments: pagedModelAppointmentSummaryFactory.build() })
    //  Given I am on the form page
    const page = OutcomePage.visit(courseCompletion)

    //  When I click back
    page.clickBack()

    // Then I should see the previous page
    Page.verifyOnPage(AppointmentPage)
  })

  // Scenario: Navigating back to project page if no existing appointments
  it('navigates back to project page if no existing appointment', () => {
    // Given I am on the form page
    const page = OutcomePage.visit(courseCompletion)

    // And there are no existing appointments
    const pagedAppointments = pagedModelAppointmentSummaryFactory.build({
      content: [],
    })

    cy.task('stubGetAppointments', {
      request: {},
      pagedAppointments,
    })

    const teams = providerTeamSummaryFactory.buildList(1)
    const [team] = teams
    const { providerCode } = courseCompletion.pdu
    const projects = pagedModelProjectOutcomeSummaryFactory.build()

    cy.task('stubGetTeams', { teams: { providers: teams }, providerCode })
    cy.task('stubGetProjects', { teamCode: team.code, providerCode, projects })
    cy.task(
      'stubGetCourseCompletionForm',
      courseCompletionFormFactory.build({
        team: team.code,
        crn: caseDetailsSummary.offender.crn,
        appointmentIdToUpdate: undefined,
      }),
    )

    // When I click back
    page.clickBack()

    // Then I should see the project page
    Page.verifyOnPage(ProjectPage, courseCompletion)
  })

  // Scenario: Navigating to unable to credit time page
  it('navigates to unable to credit time page', () => {
    const pagedAppointments = pagedModelAppointmentSummaryFactory.build()

    cy.task('stubGetAppointments', {
      request: {},
      pagedAppointments,
    })

    // Given I am on the form page
    const page = OutcomePage.visit(courseCompletion)

    // When I click the unable to credit time link
    page.clickUnableToCreditTimeLink()

    // Then I should see the unable to credit time page
    Page.verifyOnPage(UnableToCreditTimePage, courseCompletion)
  })

  describe('Is sensitive questions', () => {
    it('does not show sensitivity options if appointment already has sensitive value', function test() {
      const appointment = appointmentFactory.build({
        sensitive: true,
        projectCode: courseCompletionForm.project,
        id: courseCompletionForm.appointmentIdToUpdate,
      })
      cy.task('stubFindAppointment', { appointment })

      // Given I am on the attendance outcome page for an appointment
      const page = OutcomePage.visit(courseCompletion)

      // Then I should not see the is sensitive question
      page.notesQuestions.shouldNotShowIsSensitiveQuestion()
    })

    it('shows unchecked sensitivity options if no selected appointment', function test() {
      const form = courseCompletionFormFactory.build({
        ...emptyFields,
        appointmentIdToUpdate: undefined,
        deliusEventNumber: upwDetails.eventNumber,
        crn: caseDetailsSummary.offender.crn,
      })
      cy.task('stubGetCourseCompletionForm', form)

      // Given I am on the attendance outcome page for an appointment
      const page = OutcomePage.visit(courseCompletion)

      // Then I should not see the is sensitive question is checked
      page.notesQuestions.shouldShowUncheckedSensitiveQuestion()
    })
  })
})
