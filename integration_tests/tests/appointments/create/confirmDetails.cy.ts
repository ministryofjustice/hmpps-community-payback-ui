//  Feature: Confirm details for a new appointment
//    As a case administrator
//    I want to review the entered details before creating a new appointment
//    So that I can confirm everything is correct

// Scenario: shows the entered answers
//    Given I am on the confirm page for a new appointment
//    Then I can see all completed answers

// Scenario: does not show a requirement item when the person has one requirement
//    Given I am on the confirm page for a new appointment for a person with one requirement
//    Then I do not see a requirement item

// Scenario: shows the region question and answer if set in form config
//    Given I am on the confirm page for a new appointment with a region question
//    Then I see the region question and answer

// Scenario: does not show region question if not set in form config
//    Given I am on the confirm page for a new appointment without a region question
//    Then I do not see the region question

// Scenario: shows the person questions if set in form config
//    Given I am on the confirm page for a new appointment for a person with multiple requirements
//    And person questions are set to be shown
//    Then I see the person and requirement questions

// Scenario: does not show the person questions if not set in form config
//    Given I am on the confirm page for a new appointment for a person with multiple requirements
//    And person questions are set to not be shown
//    Then I do not see the person and requirement questions

// Scenario: navigating back from confirm - attended
//    Given I am on the confirm page for a new appointment with an attended outcome
//    When I click back
//    Then I see the log compliance page

// Scenario: navigating back from confirm - not attended
//    Given I am on the confirm page for a new appointment with a non-attended outcome
//    When I click back
//    Then I see the attendance outcome page

// Scenario: navigating back to a given section via a change link
//    Given I am on the confirm page for a new appointment
//    When I click a change link
//    Then I see the corresponding page

// Scenario: navigating back to the date page via the date change link
//    Given I am on the confirm page for a new appointment
//    Then I see the date displayed correctly
//    When I click the date change link
//    Then I see the date page with the entered date

// Scenario: navigating back to the region page via the region change link
//    Given I am on the confirm page for a new appointment with a region question
//    When I click the region change link
//    Then I see the region page with the saved answer

// Scenario: navigating back to the requirement page via the requirement change link
//    Given I am on the confirm page for a new appointment for a person with multiple requirements
//    When I click the requirement change link
//    Then I see the requirement page

// Scenario: navigating back to the find a person page via the person change link
//    Given I am on the confirm page for a new appointment
//    When I click the person change link
//    Then I see the find a person page

// Scenario: submitting a new appointment - attended
//    Given I am on the confirm page for a new appointment
//    When I click confirm
//    Then the appointment is created
//    And I see the session page with a success message

// Scenario: submitting a new appointment - not attended
//    Given I am on the confirm page for a new appointment with a non-attended outcome
//    When I click confirm
//    Then I see the error message
//    And clicking the error focuses the Change link for the outcome

// Scenario: submitting a new appointment that fails validation
//    Given I am on the confirm page for a new appointment
//    And the API returns a 400 error
//    When I click confirm
//    Then I see the error message

// Scenario: submitting a new appointment that fails validation
//    Given I am on the confirm page for a new appointment
//    And I do not choose an option for sending an alert to the practitioner
//    When I click confirm
//    Then I see the error message

import apiResponseIssueFactory from '../../../../server/testutils/factories/apiResponseIssueFactory'
import attendanceDataFactory from '../../../../server/testutils/factories/attendanceDataFactory'
import caseDetailsSummaryFactory from '../../../../server/testutils/factories/caseDetailsSummaryFactory'
import {
  contactOutcomeFactory,
  contactOutcomesFactory,
} from '../../../../server/testutils/factories/contactOutcomeFactory'
import createAppointmentFormFactory from '../../../../server/testutils/factories/createAppointmentFormFactory'
import offenderFullFactory from '../../../../server/testutils/factories/offenderFullFactory'
import projectFactory from '../../../../server/testutils/factories/projectFactory'
import providerSummaryFactory from '../../../../server/testutils/factories/providerSummaryFactory'
import providerTeamSummaryFactory from '../../../../server/testutils/factories/providerTeamSummaryFactory'
import sessionFactory from '../../../../server/testutils/factories/sessionFactory'
import unpaidWorkDetailsFactory from '../../../../server/testutils/factories/unpaidWorkDetailsFactory'
import Offender from '../../../../server/models/offender'
import AttendanceOutcomePage from '../../../pages/appointments/attendanceOutcomePage'
import ChooseProjectPage from '../../../pages/appointments/chooseProjectPage'
import ChooseRegionPage from '../../../pages/appointments/chooseRegionPage'
import ChooseSupervisorPage from '../../../pages/appointments/chooseSupervisorPage'
import ConfirmDetailsPage from '../../../pages/appointments/confirmDetailsPage'
import DatePage from '../../../pages/appointments/datePage'
import FindAPersonPage from '../../../pages/findAPersonPage'
import LogCompliancePage from '../../../pages/appointments/logCompliancePage'
import LogHoursPage from '../../../pages/appointments/logHoursPage'
import Page from '../../../pages/page'
import RequirementPage from '../../../pages/requirementPage'
import ViewSessionPage from '../../../pages/viewSessionPage'
import paths from '../../../../server/paths'
import pagedModelAppointmentSummaryFactory from '../../../../server/testutils/factories/pagedModelAppointmentSummaryFactory'
import appointmentSummaryFactory from '../../../../server/testutils/factories/appointmentSummaryFactory'
import DateTimeFormats from '../../../../server/utils/dateTimeUtils'
import ViewAppointmentsPage from '../../../pages/appointments/viewAppointmentsPage'
import createdAppointmentFactory from '../../../../server/testutils/factories/createdAppointmentFactory'
import pagedModelProjectOutcomeSummaryFactory from '../../../../server/testutils/factories/pagedModelProjectOutcomeSummaryFactory'
import projectOutcomeSummaryFactory from '../../../../server/testutils/factories/projectOutcomeSummaryFactory'
import incentivesSchemeDetailsFactory from '../../../../server/testutils/factories/incentivesSchemeDetailsFactory'
import incentivesSchemeMetadataFactory from '../../../../server/testutils/factories/incentivesSchemeMetadataFactory'

context('Create appointment - Confirm details', () => {
  beforeEach(() => {
    cy.task('reset')
    cy.task('stubSignIn')
    cy.signIn()
    cy.task('stubSaveAppointmentForm')

    const project = projectFactory.build()
    cy.wrap(project).as('project')
    cy.task('stubFindProject', { project })

    const offender = offenderFullFactory.build()
    cy.wrap(offender).as('offender')

    const caseDetailsSummary = caseDetailsSummaryFactory.build({ offender })
    cy.task('stubGetOffenderSummary', { caseDetailsSummary })
  })

  describe('shows the entered answers', function describe() {
    // Scenario: shows the entered answers - attended
    it('attended => shows all completed answers for the current form', function test() {
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        startTime: '09:00',
        endTime: '16:00',
        attendanceData: attendanceDataFactory.build({
          workQuality: 'GOOD',
          behaviour: 'NOT_APPLICABLE',
        }),
        contactOutcome: contactOutcomeFactory.build({ attended: true }),
        notes: 'Test',
        isSensitive: undefined,
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // Then I can see all completed answers
      page.shouldShowCompletedDetails()
      page.shouldShowAttendanceDetails(true)
      page.shouldShowHoursCreditedText('7 hours')
    })

    // Scenario: shows the entered answers - not attended
    it('not attended => shows the completed answers without attendance', function test() {
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        contactOutcome: contactOutcomeFactory.build({ attended: false }),
        isSensitive: undefined,
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // Then I can see all completed answers
      page.shouldShowCompletedDetails()
      page.shouldNotShowAttendanceDetails()
      page.shouldShowHoursCreditedText('0')
    })

    // Scenario: does not show a requirement item when the person has one requirement
    it('does not show a requirement item when the person has one requirement', function test() {
      const caseDetailsSummary = caseDetailsSummaryFactory.build({
        offender: this.offender,
        unpaidWorkDetails: unpaidWorkDetailsFactory.buildList(1),
      })
      cy.task('stubGetOffenderSummary', { caseDetailsSummary })

      const form = createAppointmentFormFactory.build({ crn: this.offender.crn })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment for a person with one requirement
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // Then I do not see a requirement item
      page.shouldNotShowRequirementItem()
    })

    // Scenario: shows the region question and answer if set in form config
    it('shows the region question and answer if set in form config', function test() {
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        options: { showRegionQuestion: true },
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment with a region question
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // Then I see the region question and answer
      page.shouldShowRegionItem(form.provider.name)
    })

    // Scenario: does not show region question if not set in form config
    it('does not show region question if not set in form config', function test() {
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        options: { showRegionQuestion: false },
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment without a region question
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // Then I do not see the region question
      page.shouldNotShowRegionItem()
    })

    // Scenario: shows the person questions if set in form config
    it('shows the person questions if set in form config', function test() {
      const caseDetailsSummary = caseDetailsSummaryFactory.build({
        offender: this.offender,
        unpaidWorkDetails: unpaidWorkDetailsFactory.buildList(2),
      })
      cy.task('stubGetOffenderSummary', { caseDetailsSummary })

      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        deliusEventNumber: caseDetailsSummary.unpaidWorkDetails[0].eventNumber.toString(),
        options: { showPersonQuestions: true },
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment for a person with multiple requirements
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // Then I see the person and requirement questions
      page.shouldShowPersonItem()
      page.shouldShowRequirementItem()
    })

    // Scenario: does not show the person questions if not set in form config
    it('does not show the person questions if not set in form config', function test() {
      const caseDetailsSummary = caseDetailsSummaryFactory.build({
        offender: this.offender,
        unpaidWorkDetails: unpaidWorkDetailsFactory.buildList(2),
      })
      cy.task('stubGetOffenderSummary', { caseDetailsSummary })

      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        options: { showPersonQuestions: false },
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment for a person with multiple requirements
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // Then I do not see the person and requirement questions
      page.shouldNotShowPersonItem()
      page.shouldNotShowRequirementItem()
    })
  })

  describe('navigating back', function describe() {
    // Scenario: navigating back from confirm - attended
    it('attended => returns to the log compliance page', function test() {
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        contactOutcome: contactOutcomeFactory.build({ attended: true }),
        attendanceData: attendanceDataFactory.build({
          workQuality: 'GOOD',
          behaviour: 'NOT_APPLICABLE',
        }),
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment with an attended outcome
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I click back
      page.clickBack()

      // Then I see the log compliance page
      const compliancePage = Page.verifyOnPage(LogCompliancePage, { offender: this.offender })
      compliancePage.shouldShowEnteredAnswers(form.attendanceData)
    })

    // Scenario: navigating back from confirm - not attended
    it('did not attend => returns to the attendance outcome page', function test() {
      const attendedOutcome = contactOutcomeFactory.build({ attended: true })
      const contactOutcomes = contactOutcomesFactory.build({ contactOutcomes: [attendedOutcome] })
      cy.task('stubGetContactOutcomes', { contactOutcomes })

      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        contactOutcome: contactOutcomeFactory.build({ attended: false }),
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment with a non-attended outcome
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I click back
      page.clickBack()

      // Then I see the attendance outcome page
      Page.verifyOnPage(AttendanceOutcomePage, { offender: this.offender })
    })
  })

  // Scenario: navigating back to a given section via a change link
  describe('navigating back to a page from the summary page', function describe() {
    it('navigates to choose supervisor when editing supervising officer', function test() {
      const team = providerTeamSummaryFactory.build()
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        supervisingTeam: { code: team.code, name: team.name },
      })
      cy.task('stubGetAppointmentForm', form)

      cy.task('stubGetTeams', { teams: { providers: [team] }, providerCode: form.provider.code })
      cy.task('stubGetSupervisors', {
        teamCode: team.code,
        providerCode: form.provider.code,
        supervisors: [form.supervisor],
      })

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I click a change link
      page.clickChange('Supervising officer')

      // Then I see the corresponding page
      const supervisorPage = Page.verifyOnPage(ChooseSupervisorPage, { offender: this.offender })
      supervisorPage.teamInput.shouldHaveValue(team.code)
      supervisorPage.supervisorInput.shouldHaveValue(form.supervisor.code)
    })

    it('navigates to choose project when editing project team', function test() {
      const form = createAppointmentFormFactory.build({ crn: this.offender.crn })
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

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I click a change link
      page.clickChange('Project team')

      // Then I see the corresponding page
      const projectPage = Page.verifyOnPage(ChooseProjectPage, { offender: this.offender })
      projectPage.form.teamInput.shouldHaveValue(form.projectTeam.code)
    })

    it('navigates to choose project when editing project', function test() {
      const form = createAppointmentFormFactory.build({ crn: this.offender.crn })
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

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I click a change link
      page.clickChange('Project', { exact: true })

      // Then I see the corresponding page
      const projectPage = Page.verifyOnPage(ChooseProjectPage, { offender: this.offender })
      projectPage.form.projectInput.shouldHaveValue(form.project.code)
    })

    it('navigates to the attendance outcome page when editing outcome', function test() {
      const contactOutcomes = contactOutcomesFactory.build({
        contactOutcomes: [
          contactOutcomeFactory.build({ attended: true }),
          contactOutcomeFactory.build({ attended: true }),
        ],
      })
      const [selected] = contactOutcomes.contactOutcomes

      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        contactOutcome: contactOutcomeFactory.build({ code: selected.code }),
      })
      cy.task('stubGetAppointmentForm', form)
      cy.task('stubGetContactOutcomes', { contactOutcomes })

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I click a change link
      page.clickChange('Outcome')

      // Then I see the corresponding page
      const attendanceOutcomePage = Page.verifyOnPage(AttendanceOutcomePage, { offender: this.offender })
      attendanceOutcomePage.contactOutcomeOptions.shouldHaveSelectedValue(selected.code)
    })

    it('navigates to the attendance outcome page when editing notes', function test() {
      const notes = 'Test note'
      const contactOutcome = contactOutcomeFactory.build({ attended: true })

      const form = createAppointmentFormFactory.build({ crn: this.offender.crn, contactOutcome, notes })
      cy.task('stubGetAppointmentForm', form)

      const contactOutcomes = contactOutcomesFactory.build()
      cy.task('stubGetContactOutcomes', { contactOutcomes })

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I click a change link
      page.clickChange('Notes')

      // Then I see the corresponding page
      const attendanceOutcomePage = Page.verifyOnPage(AttendanceOutcomePage, { offender: this.offender })
      attendanceOutcomePage.notesQuestions.shouldShowNotes(notes)
    })

    it('navigates to the log hours page when editing start and end time', function test() {
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        contactOutcome: contactOutcomeFactory.build({ attended: true }),
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I click a change link
      page.clickChange('Start and end time')

      // Then I see the corresponding page
      const logHoursPage = Page.verifyOnPage(LogHoursPage, { offender: this.offender })
      logHoursPage.shouldShowEnteredTimes({ startTime: form.startTime, endTime: form.endTime })
    })

    it('navigates to the log compliance page when editing compliance', function test() {
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        contactOutcome: contactOutcomeFactory.build({ attended: true }),
        attendanceData: attendanceDataFactory.build(),
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I click a change link
      page.clickChange('Compliance')

      // Then I see the corresponding page
      const logCompliancePage = Page.verifyOnPage(LogCompliancePage, { offender: this.offender })
      logCompliancePage.shouldShowEnteredAnswers(form.attendanceData)
    })

    // Scenario: navigating back to the date page via the date change link
    it('navigates to the date page when editing date', function test() {
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        date: '2025-09-18',
        options: { showPersonQuestions: true },
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // Then I see the date displayed correctly
      page.shouldShowDate('18 September 2025')

      // When I click the date change link
      page.clickChange('Date')

      // Then I see the date page with the entered date
      const datePage = Page.verifyOnPage(DatePage, { offender: this.offender })
      datePage.shouldHaveValue('18/09/2025')
    })

    // Scenario: navigating back to the region page via the region change link
    it('navigates to the region page when editing region', function test() {
      const provider = providerSummaryFactory.build()
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        provider: { code: provider.code, name: provider.name },
        options: { showRegionQuestion: true },
      })
      cy.task('stubGetAppointmentForm', form)
      cy.task('stubGetProviders', { providers: { providers: [provider] } })

      // Given I am on the confirm page for a new appointment with a region question
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I click the region change link
      page.clickChange('Region')

      // Then I see the region page with the saved answer
      const regionPage = Page.verifyOnPage(ChooseRegionPage, { offender: this.offender })
      regionPage.regionInput.shouldHaveValue(provider.code)
    })

    it('navigates to the requirement page when editing requirement', function test() {
      // Given the person has multiple requirements
      const caseDetailsSummary = caseDetailsSummaryFactory.build({
        offender: this.offender,
        unpaidWorkDetails: unpaidWorkDetailsFactory.buildList(2),
      })
      cy.task('stubGetOffenderSummary', { caseDetailsSummary })

      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        date: '2025-09-18',
        options: { showPersonQuestions: true },
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I click the requirement change link
      page.clickChange('Requirement')

      // Then I see the requirement page
      Page.verifyOnPage(RequirementPage, new Offender(this.offender).name)
    })

    it('navigates to the find a person page when editing person', function test() {
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        options: { showPersonQuestions: true },
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I click the person change link
      page.clickChange('Person')

      // Then I see the find a person page
      Page.verifyOnPage(FindAPersonPage)
    })
  })

  describe('submitting the appointment', function describe() {
    // Scenario: submitting a new appointment
    it('creates the appointment for an attended outcome and shows the original page with a success message', function test() {
      const date = '2026-01-02'
      const form = createAppointmentFormFactory.build({
        date,
        crn: this.offender.crn,
        project: { code: this.project.projectCode, name: this.project.projectName },
        contactOutcome: contactOutcomeFactory.build({ attended: true }),
        originalPath: encodeURIComponent(paths.sessions.show({ projectCode: this.project.projectCode, date })),
      })
      cy.task('stubGetAppointmentForm', form)
      cy.task('stubCreateAppointment', { createdAppointment: createdAppointmentFactory.build() })

      const session = sessionFactory.build({
        date,
        projectCode: this.project.projectCode,
        projectName: this.project.projectName,
      })
      cy.task('stubFindSession', { session })

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I choose to send an alert to the practitioner
      page.alertPractitionerQuestion.checkOptionWithValue('yes')

      // When I click confirm
      page.clickSubmit('Confirm')

      // Then the appointment is created
      // And I see the session page with a success message
      const viewSessionPage = Page.verifyOnPage(ViewSessionPage, session)
      viewSessionPage.shouldShowSuccessMessage('Attendance recorded')
    })

    it('creates the appointment for an attended outcome and shows the find a person page with a success message', function test() {
      const date = '2026-01-02'
      const form = createAppointmentFormFactory.build({
        date,
        crn: this.offender.crn,
        project: { code: this.project.projectCode, name: this.project.projectName },
        contactOutcome: contactOutcomeFactory.build({ attended: true }),
        originalPath: encodeURIComponent(
          paths.people.appointments({ crn: this.offender.crn, deliusEventNumber: '1', appointmentSection: 'upcoming' }),
        ),
      })
      cy.task('stubGetAppointmentForm', form)
      cy.task('stubCreateAppointment', { createdAppointment: createdAppointmentFactory.build() })

      const upwDetails = unpaidWorkDetailsFactory.build({ eventNumber: 1 })
      const caseDetailsSummary = caseDetailsSummaryFactory.build({
        offender: this.offender,
        unpaidWorkDetails: [upwDetails, unpaidWorkDetailsFactory.build()], // many requirements
      })

      cy.task('stubGetOffenderSummary', {
        caseDetailsSummary,
      })
      const sortedAppointments = appointmentSummaryFactory
        .buildList(10)
        .sort((a, b) => DateTimeFormats.isoToMilliseconds(b.date) - DateTimeFormats.isoToMilliseconds(a.date))

      sortedAppointments[0].offender.crn = this.offender.crn

      const request = {
        crn: this.offender.crn,
        eventNumber: '1',
        fromDate: DateTimeFormats.dateObjToIsoString(new Date()),
      }

      const noOutcomeRequest = {
        crn: this.offender.crn,
        outcomeCodes: ['NO_OUTCOME'],
        eventNumber: '1',
      }

      const pagedAppointments = pagedModelAppointmentSummaryFactory.build({
        content: sortedAppointments,
      })

      cy.task('stubGetAppointments', { request, pagedAppointments })
      cy.task('stubGetAppointments', { request: noOutcomeRequest, pagedAppointments })
      cy.task('stubGetIncentivesSchemeDetails', {
        details: incentivesSchemeDetailsFactory.build(),
        crn: this.offender.crn,
        deliusEventNumber: '1',
      })
      cy.task('stubGetIncentivesSchemeMetadata', { metadata: incentivesSchemeMetadataFactory.build() })

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I choose to send an alert to the practitioner
      page.alertPractitionerQuestion.checkOptionWithValue('yes')

      // When I click confirm
      page.clickSubmit('Confirm')

      // Then the appointment is created
      // And I see the session page with a success message
      const findAPersonPage = Page.verifyOnPage(ViewAppointmentsPage, new Offender(this.offender))
      findAPersonPage.shouldShowSuccessMessage('Attendance recorded')
    })

    it('shows an error message when the contact outcome is not attended', function test() {
      // No start or end time is entered for a non-attended outcome, so the form has none saved
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        project: { code: this.project.projectCode, name: this.project.projectName },
        contactOutcome: contactOutcomeFactory.build({ attended: false }),
        startTime: undefined,
        endTime: undefined,
      })
      cy.task('stubGetAppointmentForm', form)
      cy.task('stubFindProject', { project: this.project })

      // Given I am on the confirm page for a new appointment with a non-attended outcome
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I choose to send an alert to the practitioner
      page.alertPractitionerQuestion.checkOptionWithValue('yes')

      // When I click confirm
      page.clickSubmit('Confirm')

      // Then I see the error message
      page.shouldShowAttendedOutcomeError()

      // And clicking the error focuses the Change link for the outcome
      page.clickOutcomeError()
      page.formDetails.shouldHaveFocusOnAction('Outcome')
    })

    // Scenario: submitting a new appointment that fails validation
    it('shows an error message when submission fails with a 400 error', function test() {
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        project: { code: this.project.projectCode, name: this.project.projectName },
        contactOutcome: contactOutcomeFactory.build({ attended: true }),
      })
      cy.task('stubGetAppointmentForm', form)

      // And the API returns a 400 error
      const errorMessage = 'Invalid appointment data'
      cy.task('stubCreateAppointmentWithError', {
        errors: [apiResponseIssueFactory.build({ data: { message: errorMessage } })],
      })

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // When I choose to send an alert to the practitioner
      page.alertPractitionerQuestion.checkOptionWithValue('yes')

      // When I click confirm
      page.clickSubmit('Confirm')

      // Then I see the error message
      page.shouldShowAPIError(errorMessage)
    })

    // Scenario: submitting a new appointment that fails validation
    it('shows an error message when submission fails because no option was selected for the alert practitioner options', function test() {
      const form = createAppointmentFormFactory.build({
        crn: this.offender.crn,
        project: { code: this.project.projectCode, name: this.project.projectName },
        contactOutcome: contactOutcomeFactory.build({ attended: true }),
      })
      cy.task('stubGetAppointmentForm', form)

      // Given I am on the confirm page for a new appointment
      const page = ConfirmDetailsPage.visitForCreateAppointment(this.offender, form)

      // And I do not choose an option for sending an alert to the practitioner
      // When I click confirm

      page.clickSubmit('Confirm')

      // Then I see the error message
      page.shouldShowAlertPractitionerError()
    })
  })
})
