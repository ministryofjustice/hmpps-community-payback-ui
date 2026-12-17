//  Feature: Update a session appointment
//    As a case administrator
//    I want to update an individual appointment for an offender
//    So that I can track progress for an unpaid work order

//  Scenario: Confirming an appointment update
//    Given I am on the confirm page of an in progress update
//    Then I can see all completed answers

//  Scenario: Confirming an appointment update - not attended
//    Given I am on the confirm page of an in progress update
//    Then I can see my completed answers without attendance

//  Scenario: alerting the probation practitioner
//    Scenario: Can also alert if selected contact outcome already sends an alert
//      Given I am on the confirm page
//      And I have selected a contact outcome which will alert the enforcement diary
//      Then I also see a question asking if I want to alert the probation practitioner
//    Scenario: Can alert if selected contact outcome does not send an alert
//      Given I am on the confirm page
//      And I have selected a contact outcome which will not alert the enforcement diary
//      Then I can answer yes or no to question asking if I want to alert the probation practitioner

// Scenario: navigating back from confirm - attended
//    Given I am on the confirm page of an in progress update
//    And I click back
//    Then I can see the log compliance questions

// Scenario: navigating back from confirm - not attended
//    Given I am on the confirm page of an in progress update
//    And I click back
//    Then I can see the attendance outcome page
//
// Scenario: navigating back to a given section
//    Given I am on the confirm page of an in progress update
//    And I click change
//    Then I can see the corresponding page
//
// Scenario: submitting appointment update for a group placement
//    Given I am on the confirm page of an in progress update
//    And I click confirm
//    Then I can see the session page with success message
//    And when can navigate back to my previous search
//    Then I see the original search results
//
// Scenario: submitting appointment update for individual placement
//    Given I am on the confirm page of an in progress update
//    And I click confirm
//    Then I can see the project page with success message
//    And when I navigate back to my previous search
//    Then I see the original search results
//
// Scenario: submitting appointment update that has been changed in Delius
//    Given the appointment version and the version saved on the form do not match
//    And I am on the confirm page of an in progress update
//    And I click confirm
//    Then I can see the session page with error message
//
// Scenario: Should show any API validation errors
//    Given I am on the confirm page of an in progress update
//    And the API returns a 400 error with several errors
//    And I click confirm
//    Then I can see every error message
//
// Scenario: Should show a message built from the code of an API validation error without a message
//    Given I am on the confirm page of an in progress update
//    And the API returns a 400 error with a validation error code and no message
//    And I click confirm
//    Then I can see a message built from the error code
//
// Scenario: Should show any API validation warnings
//    Given I am on the confirm page of an in progress update
//    And the API returns a 400 error with several warnings
//    And I click confirm
//    Then I can see every warning message
//
// Scenario: Should be able to confirm API validation warnings and continue
//    Given I am on the confirm page of an in progress update
//    And the API returns a 400 error with a warning
//    And I click confirm
//    Then I can see the warning message
//    When I click confirm
//    Then I can see the session page with success message

// Scenario: submitting a new appointment that fails validation
//    Given I am on the confirm page for a new appointment
//    And I do not choose an option for sending an alert to the practitioner
//    When I click confirm
//    Then I see the error message

import { AppointmentDto } from '../../../server/@types/shared'
import apiResponseIssueFactory from '../../../server/testutils/factories/apiResponseIssueFactory'
import appointmentFactory from '../../../server/testutils/factories/appointmentFactory'
import appointmentOutcomeFormFactory from '../../../server/testutils/factories/appointmentOutcomeFormFactory'
import attendanceDataFactory from '../../../server/testutils/factories/attendanceDataFactory'
import {
  contactOutcomeFactory,
  contactOutcomesFactory,
} from '../../../server/testutils/factories/contactOutcomeFactory'
import pagedModelAppointmentSummaryFactory from '../../../server/testutils/factories/pagedModelAppointmentSummaryFactory'
import pagedModelProjectOutcomeSummaryFactory from '../../../server/testutils/factories/pagedModelProjectOutcomeSummaryFactory'
import projectFactory from '../../../server/testutils/factories/projectFactory'
import providerSummaryFactory from '../../../server/testutils/factories/providerSummaryFactory'
import providerTeamSummaryFactory from '../../../server/testutils/factories/providerTeamSummaryFactory'
import sessionFactory from '../../../server/testutils/factories/sessionFactory'
import sessionSummaryFactory from '../../../server/testutils/factories/sessionSummaryFactory'
import supervisorSummaryFactory from '../../../server/testutils/factories/supervisorSummaryFactory'
import projectTypeFactory from '../../../server/testutils/factories/projectTypeFactory'
import { pathWithQuery, properCase } from '../../../server/utils/utils'
import { baseProjectAppointmentRequest } from '../../mockApis/projects'
import AttendanceOutcomePage from '../../pages/appointments/attendanceOutcomePage'
import ChooseProjectPage from '../../pages/appointments/chooseProjectPage'
import ChooseSupervisorPage from '../../pages/appointments/chooseSupervisorPage'
import ConfirmDetailsPage from '../../pages/appointments/confirmDetailsPage'
import LogCompliancePage from '../../pages/appointments/logCompliancePage'
import LogHoursPage from '../../pages/appointments/logHoursPage'
import FindASessionPage from '../../pages/findASessionPage'
import Page from '../../pages/page'
import FindIndividualPlacementPage from '../../pages/projects/findIndividualPlacementPage'
import ProjectPage from '../../pages/projects/projectPage'
import ViewSessionPage from '../../pages/viewSessionPage'
import Utils from '../../utils'
import paths from '../../../server/paths'
import pagedModelSessionSummaryFactory from '../../../server/testutils/factories/pagedModelSessionSummaryFactory'
import projectOutcomeSummaryFactory from '../../../server/testutils/factories/projectOutcomeSummaryFactory'

context('Confirm appointment details page', () => {
  beforeEach(() => {
    cy.task('reset')
    cy.task('stubSignIn')
    cy.signIn()
    cy.task('stubSaveAppointmentForm')

    const appointment = appointmentFactory.build({ id: 1001, sensitive: undefined })
    cy.wrap(appointment).as('appointment')

    Utils.stubOffenderFromAppointment(appointment)
  })

  // Scenario: Confirming an appointment update - attended
  it('attended => shows all completed answers for the current form', function test() {
    const form = appointmentOutcomeFormFactory.build({
      startTime: '09:00',
      endTime: '16:00',
      attendanceData: attendanceDataFactory.build({
        workQuality: 'GOOD',
        behaviour: 'NOT_APPLICABLE',
      }),
      contactOutcome: contactOutcomeFactory.build({
        attended: true,
      }),
      notes: 'Test',
      isSensitive: undefined,
    })

    // Given I am on the confirm page of an in progress update
    cy.task('stubFindAppointment', { appointment: this.appointment })
    cy.task('stubGetAppointmentForm', form)

    const page = ConfirmDetailsPage.visit(this.appointment, form)
    page.checkOnPage()

    // Then I can see my submitted answers
    page.shouldShowCompletedDetails()
    page.shouldShowAttendanceDetails(true)
    page.shouldShowHoursCreditedText('7 hours')
  })

  // Scenario: Confirming an appointment update - not attended
  it('not attended => shows my completed answers for the current form', function test() {
    const form = appointmentOutcomeFormFactory.build({
      startTime: '09:00',
      endTime: '16:00',
      attendanceData: attendanceDataFactory.build({
        workedIntensively: false,
      }),
      contactOutcome: contactOutcomeFactory.build({
        attended: false,
      }),
      isSensitive: undefined,
    })

    // Given I am on the confirm page of an in progress update
    cy.task('stubFindAppointment', { appointment: this.appointment })
    cy.task('stubGetAppointmentForm', form)

    const page = ConfirmDetailsPage.visit(this.appointment, form)
    page.checkOnPage()

    // Then I can see my completed answers without attendance
    page.shouldShowCompletedDetails()
    page.shouldNotShowAttendanceDetails()
    page.shouldShowHoursCreditedText('0')
  })

  // Scenario: alerting the probation practitioner
  describe('alert practitioner question', function describe() {
    //  Scenario: Can also alert if selected contact outcome already sends an alert
    it('selected contact outcome sends alert => does not display alert practitioner question', function test() {
      //  Given I am on the confirm page
      //  And I have selected a contact outcome which will alert the enforcement diary
      const form = appointmentOutcomeFormFactory.build({
        contactOutcome: contactOutcomeFactory.build({
          willAlertEnforcementDiary: true,
        }),
      })

      cy.task('stubFindAppointment', { appointment: this.appointment })
      cy.task('stubGetAppointmentForm', form)

      const page = ConfirmDetailsPage.visit(this.appointment, form)
      page.shouldShowCompletedDetails()

      //  Then I also see a question asking if I want to alert the probation practitioner
      page.alertPractitionerQuestion.shouldBeVisible()
      page.shouldShowAlertPractitionerMessage()
    })

    //  Scenario: Can alert if selected contact outcome does not send an alert
    it('selected contact outcome does not send alert => displays alert practitioner question', function test() {
      //  Given I am on the confirm page
      //  And I have selected a contact outcome which will not alert the enforcement diary
      const form = appointmentOutcomeFormFactory.build({
        contactOutcome: contactOutcomeFactory.build({
          willAlertEnforcementDiary: false,
        }),
      })

      cy.task('stubFindAppointment', { appointment: this.appointment })
      cy.task('stubGetAppointmentForm', form)

      const page = ConfirmDetailsPage.visit(this.appointment, form)
      page.shouldShowCompletedDetails()

      //  Then I can answer yes or no to question asking if I want to alert the probation practitioner
      page.alertPractitionerQuestion.checkOptionWithValue('yes')
      page.alertPractitionerQuestion.checkOptionWithValue('no')
      page.shouldNotShowAlertPractitionerMessage()
    })
  })

  describe('showing sensitivity', () => {
    it('shows appointment sensitive value if true and does not have a change link', () => {
      const appointmentWithSensitive = appointmentFactory.build({
        sensitive: true,
      })

      Utils.stubOffenderFromAppointment(appointmentWithSensitive)
      cy.task('stubFindAppointment', { appointment: appointmentWithSensitive })

      const form = appointmentOutcomeFormFactory.build()
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page of an in progress update
      const page = ConfirmDetailsPage.visit(appointmentWithSensitive, form)
      page.shouldShowSensitiveValue('Yes')
      page.shouldNotShowChangeLink('Sensitive')
    })

    it('shows form sensitive value if appointment sensitive value is not true', () => {
      const appointmentWithoutSensitive = appointmentFactory.build({
        sensitive: false,
      })

      Utils.stubOffenderFromAppointment(appointmentWithoutSensitive)
      cy.task('stubFindAppointment', { appointment: appointmentWithoutSensitive })

      const form = appointmentOutcomeFormFactory.build()
      cy.task('stubGetAppointmentForm', form)

      const contactOutcomes = contactOutcomesFactory.build()
      cy.task('stubGetContactOutcomes', { contactOutcomes })

      // Given I am on the confirm page of an in progress update
      const page = ConfirmDetailsPage.visit(appointmentWithoutSensitive, form)
      page.shouldShowSensitiveValue(properCase(form.isSensitive))
      page.clickChange('Sensitive')
      Page.verifyOnPage(AttendanceOutcomePage, appointmentWithoutSensitive)
    })
  })

  describe('navigating back', function action() {
    // Scenario: navigating back from confirm
    it('attended => returns to compliance page', function test() {
      const form = appointmentOutcomeFormFactory.build({
        contactOutcome: contactOutcomeFactory.build({
          attended: true,
        }),
      })

      // Given I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment: this.appointment })
      cy.task('stubGetAppointmentForm', form)

      const page = ConfirmDetailsPage.visit(this.appointment, form)

      // And I click back
      page.clickBack()

      // Then I can see the log compliance questions with my entered answers
      const compliancePage = Page.verifyOnPage(LogCompliancePage, this.appointment)
      compliancePage.shouldShowEnteredAnswers(form.attendanceData)
    })

    // Scenario: navigating back from confirm - not attended
    it('did not attend => returns to attendance outcome page', function test() {
      const attendedOutcome = contactOutcomeFactory.build({ attended: true })
      const contactOutcomes = contactOutcomesFactory.build({ contactOutcomes: [attendedOutcome] })
      cy.task('stubGetContactOutcomes', { contactOutcomes })

      // Given I am on the confirm page of an in progress update not attended
      const form = appointmentOutcomeFormFactory.build({
        contactOutcome: contactOutcomeFactory.build({
          attended: false,
        }),
      })

      cy.task('stubFindAppointment', { appointment: this.appointment })
      cy.task('stubGetAppointmentForm', form)

      const page = ConfirmDetailsPage.visit(this.appointment, form)

      // And I click back
      page.clickBack()

      // Then I can see the attendance outcome page
      Page.verifyOnPage(AttendanceOutcomePage, this.appointment)
    })
  })

  // Scenario: navigating back to a given section
  describe('navigating back to a page from the summary page', function describe() {
    const contactOutcomes = contactOutcomesFactory.build()

    it('navigates back to supervisor page', function test() {
      const form = appointmentOutcomeFormFactory.build()

      // Given I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment: this.appointment })
      cy.task('stubGetAppointmentForm', form)

      const provider = providerSummaryFactory.build({ code: form.provider.code })
      cy.task('stubGetProviders', { providers: { providers: [provider] } })

      const page = ConfirmDetailsPage.visit(this.appointment, form)

      const supervisors = [
        ...supervisorSummaryFactory.buildList(2),
        supervisorSummaryFactory.build({ code: form.supervisor.code }),
      ]
      cy.task('stubGetSupervisors', {
        teamCode: this.appointment.supervisingTeamCode,
        providerCode: form.provider.code,
        supervisors,
      })

      const teams = providerTeamSummaryFactory.buildList(2)
      cy.task('stubGetTeams', { teams: { providers: teams }, providerCode: form.provider.code })

      // And I click change
      page.clickChange('Supervising officer')

      // Then I can see the choose supervisor page
      Page.verifyOnPage(ChooseSupervisorPage, this.appointment)
    })

    it('navigates back to project page via project team', function test() {
      const form = appointmentOutcomeFormFactory.build()

      // Given I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment: this.appointment })
      cy.task('stubGetAppointmentForm', form)

      const team = providerTeamSummaryFactory.build({ code: form.projectTeam.code })
      cy.task('stubGetTeams', { teams: { providers: [team] }, providerCode: form.provider.code })

      const projects = pagedModelProjectOutcomeSummaryFactory.build({
        content: projectOutcomeSummaryFactory.buildList(1, { projectCode: form.project.code }),
      })
      cy.task('stubGetProjects', { projects, teamCode: form.projectTeam.code, providerCode: form.provider.code })

      const page = ConfirmDetailsPage.visit(this.appointment, form)

      // And I click change
      page.clickChange('Project team')

      // Then I can see the project page
      const projectPage = Page.verifyOnPage(ChooseProjectPage, this.appointment)
      projectPage.form.teamInput.shouldHaveValue(form.projectTeam.code)
    })

    it('navigates back to project page via project', function test() {
      const form = appointmentOutcomeFormFactory.build()

      // Given I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment: this.appointment })
      cy.task('stubGetAppointmentForm', form)

      const team = providerTeamSummaryFactory.build({ code: form.projectTeam.code })
      cy.task('stubGetTeams', { teams: { providers: [team] }, providerCode: form.provider.code })

      const projects = pagedModelProjectOutcomeSummaryFactory.build({
        content: projectOutcomeSummaryFactory.buildList(1, { projectCode: form.project.code }),
      })
      cy.task('stubGetProjects', {
        projects,
        teamCode: form.projectTeam.code,
        providerCode: form.provider.code,
      })

      const page = ConfirmDetailsPage.visit(this.appointment, form)

      // And I click change
      page.clickChange('Project', { exact: true })

      // Then I can see the project page
      const projectPage = Page.verifyOnPage(ChooseProjectPage, this.appointment)
      projectPage.form.projectInput.shouldHaveValue(form.project.code)
    })

    it('navigates back to the log attendance page', function test() {
      const [selected] = contactOutcomes.contactOutcomes
      const form = appointmentOutcomeFormFactory.build({
        contactOutcome: contactOutcomeFactory.build({ code: selected.code }),
      })

      // Given I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment: this.appointment })
      cy.task('stubGetAppointmentForm', form)

      const page = ConfirmDetailsPage.visit(this.appointment, form)

      cy.task('stubGetContactOutcomes', { contactOutcomes })

      // And I click change
      page.clickChange('Outcome')

      // Then I can see the log attendance page
      const attendanceOutcomePage = Page.verifyOnPage(AttendanceOutcomePage, this.appointment)
      attendanceOutcomePage.contactOutcomeOptions.shouldHaveSelectedValue(selected.code)
    })

    it('navigates back to the log attendance page via notes section', function test() {
      const notes = 'Test note'
      const contactOutcome = contactOutcomeFactory.build({ attended: true })
      const form = appointmentOutcomeFormFactory.build({ contactOutcome, notes })

      // Given I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment: this.appointment })
      cy.task('stubGetAppointmentForm', form)

      const page = ConfirmDetailsPage.visit(this.appointment, form)

      cy.task('stubGetContactOutcomes', { contactOutcomes })

      // And I click change
      page.clickChange('Notes')

      // Then I can see the log compliance page
      const attendanceOutcomePage = Page.verifyOnPage(AttendanceOutcomePage, this.appointment)
      attendanceOutcomePage.notesQuestions.shouldShowNotes(notes)
    })

    it('navigates back to the log attendance page via sensitive section', function test() {
      const notes = 'Test note'
      const contactOutcome = contactOutcomeFactory.build({ attended: true })
      const form = appointmentOutcomeFormFactory.build({ contactOutcome, notes, isSensitive: 'yes' })

      // Given I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment: this.appointment })
      cy.task('stubGetAppointmentForm', form)

      const page = ConfirmDetailsPage.visit(this.appointment, form)

      cy.task('stubGetContactOutcomes', { contactOutcomes })

      // And I click change
      page.clickChange('Sensitive')

      // Then I can see the log compliance page
      const attendanceOutcomePage = Page.verifyOnPage(AttendanceOutcomePage, this.appointment)
      attendanceOutcomePage.notesQuestions.shouldShowNotes(notes)
      attendanceOutcomePage.notesQuestions.shouldShowIsSensitiveValue()
    })

    it('navigates back to the log hours page via start and end time section', function test() {
      const contactOutcome = contactOutcomeFactory.build({ attended: true })
      const form = appointmentOutcomeFormFactory.build({ contactOutcome })

      // Given I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment: this.appointment })
      cy.task('stubGetAppointmentForm', form)

      const page = ConfirmDetailsPage.visit(this.appointment, form)

      // And I click change
      page.clickChange('Start and end time')

      // Then I can see the log hours page
      Page.verifyOnPage(LogHoursPage, this.appointment)
    })

    it('navigates back to the log compliance page via compliance section', function test() {
      const contactOutcome = contactOutcomeFactory.build({ attended: true })
      const form = appointmentOutcomeFormFactory.build({ contactOutcome })

      // Given I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment: this.appointment })
      cy.task('stubGetAppointmentForm', form)

      const page = ConfirmDetailsPage.visit(this.appointment, form)

      // And I click change
      page.clickChange('Compliance')

      // Then I can see the log compliance page
      const compliancePage = Page.verifyOnPage(LogCompliancePage, this.appointment)
      compliancePage.shouldShowEnteredAnswers(form.attendanceData)
    })
  })

  describe('submitting appointment update', function describe() {
    //  Scenario: submitting appointment update for a group placement
    it('Group placement appointment => submits update to application and shows success message on session page', function test() {
      const provider = providerSummaryFactory.build()
      const team = providerTeamSummaryFactory.build()
      const appointment = appointmentFactory.build({ version: '1', alertActive: null })

      const originalSearch = {
        date: '18/09/2025',
        provider: provider.code,
        team: team.code,
      }
      const originalPath = pathWithQuery(
        paths.sessions.show({ projectCode: appointment.projectCode, date: appointment.date }),
        originalSearch,
      )
      const form = appointmentOutcomeFormFactory.build({
        deliusVersion: '1',
        originalPath: encodeURIComponent(originalPath),
      })
      const project = projectFactory.build({
        projectCode: appointment.projectCode,
      })
      const projectType = projectTypeFactory.build({
        group: 'GROUP',
      })

      Utils.stubOffenderFromAppointment(appointment)
      cy.task('stubFindProject', { project })

      // Given I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment })
      cy.task('stubGetAppointmentForm', form)

      const page = ConfirmDetailsPage.visit(appointment, form)

      const session = sessionFactory.build({
        date: appointment.date,
        projectCode: appointment.projectCode,
      })

      cy.task('stubFindSession', { session })

      const supervisors = supervisorSummaryFactory.buildList(2)
      cy.task('stubGetSupervisors', {
        providerCode: appointment.providerCode,
        teamCode: appointment.supervisingTeamCode,
        supervisors,
      })

      cy.task('stubUpdateAppointmentOutcome', { appointment })

      // When I choose to send an alert to the practitioner
      page.alertPractitionerQuestion.checkOptionWithValue('yes')

      // And I click confirm
      page.clickSubmit('Confirm')

      // Then I can see the session page with success message
      const viewSessionPage = Page.verifyOnPage(ViewSessionPage, session)
      viewSessionPage.shouldShowSuccessMessage('Attendance recorded')

      // And when I navigate back to my previous search

      cy.task('stubGetProviders', { providers: { providers: [provider] } })
      cy.task('stubGetTeams', { teams: { providers: [team] }, providerCode: provider.code })
      const sessionSummary = sessionSummaryFactory.build()
      cy.task('stubGetSessions', {
        request: {
          providerCode: provider.code,
          teamCode: team.code,
          startDate: '2025-09-18',
          endDate: '2025-09-18',
          username: 'some-name',
        },
        sessions: pagedModelSessionSummaryFactory.build({ content: [sessionSummary] }),
      })

      cy.task('stubGetProjectTypes', { projectTypes: { projectTypes: [projectType] } })

      viewSessionPage.clickBack()

      // Then I see the original search results
      const searchPage = Page.verifyOnPage(FindASessionPage)
      searchPage.shouldShowSearchResults(sessionSummary)
    })

    // Scenario: submitting appointment update for an individual placement
    it('Individual placement appointment => submits update to application and shows success message on project page', function test() {
      const appointment = appointmentFactory.build({ version: '1', alertActive: null })

      const provider = providerSummaryFactory.build({ code: appointment.providerCode })
      const team = providerTeamSummaryFactory.build({ code: appointment.supervisingTeamCode })
      const originalSearch = {
        provider: provider.code,
        team: team.code,
      }
      const originalPath = encodeURIComponent(
        pathWithQuery(
          paths.projects.showTab({ projectCode: appointment.projectCode, appointmentSection: 'missing-outcomes' }),
          originalSearch,
        ),
      )
      const form = appointmentOutcomeFormFactory.build({
        deliusVersion: '1',
        originalPath,
        project: { code: appointment.projectCode, name: appointment.projectName },
      })

      // Given I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment })
      cy.task('stubGetAppointmentForm', form)
      const project = projectFactory.build({
        projectCode: appointment.projectCode,
        projectType: { group: 'INDIVIDUAL' },
      })

      Utils.stubOffenderFromAppointment(appointment)
      cy.task('stubFindProject', { project })

      const page = ConfirmDetailsPage.visit(appointment, form)

      const pagedAppointments = pagedModelAppointmentSummaryFactory.build()

      const request = {
        ...baseProjectAppointmentRequest(),
        projectCodes: [project.projectCode],
      }
      cy.task('stubGetAppointments', { request, pagedAppointments })

      const supervisors = supervisorSummaryFactory.buildList(2)
      cy.task('stubGetSupervisors', {
        providerCode: appointment.providerCode,
        teamCode: appointment.supervisingTeamCode,
        supervisors,
      })

      cy.task('stubUpdateAppointmentOutcome', { appointment })

      // When I choose to send an alert to the practitioner
      page.alertPractitionerQuestion.checkOptionWithValue('yes')

      // And I click confirm
      page.clickSubmit('Confirm')

      // Then I can see the project page with success message
      const viewProjectPage = Page.verifyOnPage(ProjectPage, project)
      viewProjectPage.shouldShowSuccessMessage('Attendance recorded')

      // And when I navigate back to my previous search
      cy.task('stubGetProviders', { providers: { providers: [provider] } })
      cy.task('stubGetTeams', { teams: { providers: [team] }, providerCode: provider.code })
      const projects = pagedModelProjectOutcomeSummaryFactory.build()
      cy.task('stubGetProjects', {
        teamCode: appointment.supervisingTeamCode,
        providerCode: appointment.providerCode,
        projects,
      })

      viewProjectPage.clickBack()

      // Then I see the original search results
      const searchPage = Page.verifyOnPage(FindIndividualPlacementPage, projects.content)
      searchPage.shouldShowIndividualPlacements()
    })
  })

  describe('submitting appointment update with errors', function describe() {
    it('redirects to original path with error message if delius version has changed', function test() {
      // Given the appointment version and the version saved on the form do not match

      const appointment = appointmentFactory.build({ version: '2' })
      const project = projectFactory.build({
        projectCode: appointment.projectCode,
      })
      const form = appointmentOutcomeFormFactory.build({
        deliusVersion: '1',
        originalPath: encodeURIComponent(
          paths.sessions.show({ projectCode: appointment.projectCode, date: appointment.date }),
        ),
      })

      // And I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment })
      cy.task('stubGetAppointmentForm', form)

      Utils.stubOffenderFromAppointment(appointment)
      cy.task('stubFindProject', { project })

      const page = ConfirmDetailsPage.visit(appointment, form)

      const session = sessionFactory.build({
        date: appointment.date,
        projectCode: appointment.projectCode,
      })

      cy.task('stubFindSession', { session })

      const supervisors = supervisorSummaryFactory.buildList(2)
      cy.task('stubGetSupervisors', {
        providerCode: appointment.providerCode,
        teamCode: appointment.supervisingTeamCode,
        supervisors,
      })

      cy.task('stubUpdateAppointmentOutcome', { appointment })

      // When I choose to send an alert to the practitioner
      page.alertPractitionerQuestion.checkOptionWithValue('yes')

      // And I click confirm
      page.clickSubmit('Confirm')

      // Then I can see the session page with error message
      const viewSessionPage = Page.verifyOnPage(ViewSessionPage, session)
      viewSessionPage.shouldShowErrorMessage(
        'The arrival time has already been updated in the database, try again.',
        false,
      )
    })

    context('API validation', () => {
      let appointment: AppointmentDto
      let page: ConfirmDetailsPage

      beforeEach(() => {
        appointment = appointmentFactory.build({ version: '1', alertActive: null })
        const form = appointmentOutcomeFormFactory.build({ deliusVersion: '1' })
        const project = projectFactory.build({
          projectCode: appointment.projectCode,
        })

        Utils.stubOffenderFromAppointment(appointment)
        cy.task('stubFindProject', { project })

        // Given I am on the confirm page of an in progress update
        cy.task('stubFindAppointment', { appointment })
        cy.task('stubGetAppointmentForm', form)

        page = ConfirmDetailsPage.visit(appointment, form)
      })

      // Scenario: Should show any API validation errors
      it('displays every error message when submission fails with a 400 error', () => {
        // And the API returns a 400 error with several errors
        cy.task('stubUpdateAppointmentOutcomeWithError', {
          appointment,
          errors: [
            apiResponseIssueFactory.build({ data: { message: 'First error' } }),
            apiResponseIssueFactory.build({ data: { message: 'Second error' } }),
          ],
        })

        // And I click confirm
        page.alertPractitionerQuestion.checkOptionWithValue('yes')
        page.clickSubmit('Confirm')

        // Then I can see every error message
        page.shouldShowAPIError('First error')
        page.shouldShowAPIError('Second error')
      })

      // Scenario: Should show a message built from the code of an API validation error without a message
      it('displays a message built from the error code when the API does not provide one', () => {
        // And the API returns a 400 error with a validation error code and no message
        cy.task('stubUpdateAppointmentOutcomeWithError', {
          appointment,
          errors: [
            {
              field: '$.endTime',
              code: 'END_TIME_NOT_AFTER_START_TIME',
              data: { startTime: '13:00:00', endTime: '12:00:00' },
            },
          ],
        })

        // And I click confirm
        page.alertPractitionerQuestion.checkOptionWithValue('yes')
        page.clickSubmit('Confirm')

        // Then I can see a message built from the error code
        page.shouldShowAPIError('End time 12:00 must be after start time 13:00')
      })

      // Scenario: Should show any API validation warnings
      it('displays every warning message when submission returns warnings', () => {
        // And the API returns a 400 error with several warnings
        cy.task('stubUpdateAppointmentOutcomeWithError', {
          appointment,
          warnings: [
            apiResponseIssueFactory.build({ data: { message: 'First warning' } }),
            apiResponseIssueFactory.build({ data: { message: 'Second warning' } }),
          ],
        })

        // And I click confirm
        page.alertPractitionerQuestion.checkOptionWithValue('yes')
        page.clickSubmit('Confirm')

        // Then I can see every warning message
        page.shouldShowWarnings(['First warning', 'Second warning'])
      })

      // Scenario: Should be able to confirm API validation warnings and continue
      it('submits the update when the user confirms the warnings', () => {
        // And the API returns a 400 error with a warning
        cy.task('stubUpdateAppointmentOutcomeWithError', {
          appointment,
          warnings: [
            {
              field: '$..["startTime", "endTime", "penaltyMinutes"]',
              code: 'CREDITED_TIME_EXCEEDS_REMAINING_REQUIREMENT_TIME',
              data: { timeToCredit: 'PT8H', remainingRequirementTime: 'PT2H' },
            },
          ],
        })

        // And the form will hold my alert selection once it is saved
        const session = sessionFactory.build({ date: appointment.date, projectCode: appointment.projectCode })
        const sessionPath = paths.sessions.show({ projectCode: appointment.projectCode, date: appointment.date })
        cy.task(
          'stubGetAppointmentForm',
          appointmentOutcomeFormFactory.build({
            deliusVersion: '1',
            originalPath: encodeURIComponent(sessionPath),
            alertActive: true,
          }),
        )

        // And I click confirm
        page.alertPractitionerQuestion.checkOptionWithValue('yes')
        page.clickSubmit('Confirm')

        // Then I can see the warning message
        page.shouldShowWarnings([
          'You have entered more hours than this person has left. Check this is correct before continuing.',
        ])

        // And my alert selection is kept
        page.alertPractitionerQuestion.shouldHaveSelectedValue('yes')

        // When I click confirm
        cy.task('stubFindSession', { session })
        cy.task('stubGetSupervisors', {
          providerCode: appointment.providerCode,
          teamCode: appointment.supervisingTeamCode,
          supervisors: supervisorSummaryFactory.buildList(2),
        })
        cy.task('stubUpdateAppointmentOutcome', { appointment, confirmWarnings: true })

        page.clickSubmit('Confirm')

        // Then I can see the session page with success message
        Page.verifyOnPage(ViewSessionPage, session).shouldShowSuccessMessage('Attendance recorded')
      })
    })

    // Scenario: submitting a new appointment that fails validation
    it('shows an error message when submission fails because no option was selected for the alert practitioner options', function test() {
      const appointment = appointmentFactory.build({ version: '1', alertActive: null })
      const form = appointmentOutcomeFormFactory.build({ deliusVersion: '1' })
      const project = projectFactory.build({
        projectCode: appointment.projectCode,
      })

      Utils.stubOffenderFromAppointment(appointment)
      cy.task('stubFindProject', { project })

      // Given I am on the confirm page of an in progress update
      cy.task('stubFindAppointment', { appointment })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visit(appointment, form)

      // And I do not choose an option for sending an alert to the practitioner
      // When I click confirm

      page.clickSubmit('Confirm')

      // Then I see the error message
      page.shouldShowAlertPractitionerError()
    })
  })
})
