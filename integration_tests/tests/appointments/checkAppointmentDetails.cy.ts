//  Feature: Update a session appointment
//    As a case administrator
//    I want to update an individual appointment for an offender
//    So that I can track progress for an unpaid work order

//  Scenario: Accessing the update appointment form
//    Given I am on a session details page
//    When I click update next for a particular session
//    Then I see the check appointment details page

//  Scenario: Accessing the view appointment form
//    Given I am on the view session page
//    When I click view for a particular session
//    Then I see the check appointment details page

//  Scenario: Viewing a session with Limited Access Offenders
//    Given I am viewing a session details page with limited access offenders
//    Then I see limited offender details and no option to update

//  Scenario: Navigating back => group session
//    Scenario: Returning to a session page if group placement
//      Given I am on an appointment 'check appointment details' page
//      When I click back
//      Then I see the details of the session for that appointment
//    Scenario: Returning to session search from appointment details
//      Given I am on an appointment 'check appointment details' page
//      When I click back
//      And I click back again
//      Then I see the original search results

//  Scenario: Navigating back => individual placement
//    Scenario: Returning to a session page if individual placement
//      Given I am on an appointment 'check appointment details' page
//      When I click back
//      Then I see the details of the project for that appointment
//    Scenario: Returning to project search from appointment details
//      Given I am on an appointment 'check appointment details' page
//      When I click back
//      And I click back again
//      Then I see the original search results

//  Scenario: Navigating back => person page
//    Given I am on an appointment 'check appointment details' page reached from a person's appointments page
//    When I click back
//    Then I see the person's appointments page

//  Scenario: Viewing the appointment details page with an existing outcome
//    Given I am on the appointment details page
//    And an outcome has previously been recorded
//    Then I should see the update appointment link
//    And I should see outcome details

//  Scenario: Completing the check appointment details page
//    Given I am on an appointment 'check appointment details' page
//    Then I should not see compliance details
//    When I submit the form
//    Then I see the choose supervisor page

//  Scenario: Displaying a call to action for missing outcome
//    Given I am on an appointment 'check appointment details' page for an appointment in the past
//    When I click the call to action
//    Then I see the choose supervisor page

//  Scenario: Viewing an Other ETE appointment with no documents
//    Given I am on an Other ETE appointment page
//    And the appointment has no documents uploaded
//    Then I do not see a 'Files' section
//    And I see a warning that evidence has not yet been provided
//    When I click the call to action
//    Then I see the upload file page

//  Scenario: Viewing a non Other ETE appointment with no documents
//    Given I am on a group session appointment page
//    And the appointment has no documents uploaded
//    Then I do not see a warning that evidence has not yet been provided

//  Scenario: Viewing an appointment with documents
//    Given I am on an Other ETE appointment page
//    And the appointment has documents uploaded
//    Then I see a Files section with a list of uploaded documents
//    And I do not see a warning that evidence has not yet been provided

//  Scenario: Deleting a document
//    Given I am on an appointment page
//    And the appointment has documents uploaded
//    Then I see a Files section with a list of uploaded documents
//    When I click on 'Delete' for any document
//    Then I see the delete file page for that document
//    When I confirm the deletion
//    Then I should see a success banner
//    And the document should disappear from the list

//  Scenario: Cancelling deleting a document
//    Given I am on the delete file page for a document
//    When I click cancel
//    Then I see the appointment page with the document still listed
import CheckAppointmentDetailsPage from '../../pages/appointments/checkAppointmentDetailsPage'
import Page from '../../pages/page'
import ViewSessionPage from '../../pages/viewSessionPage'
import DeleteFilePage from '../../pages/appointments/deleteFilePage'
import UploadFilePage from '../../pages/appointments/uploadFilePage'
import appointmentFactory from '../../../server/testutils/factories/appointmentFactory'
import appointmentDocumentFactory from '../../../server/testutils/factories/appointmentDocumentFactory'
import supervisorSummaryFactory from '../../../server/testutils/factories/supervisorSummaryFactory'
import {
  contactOutcomeFactory,
  contactOutcomesFactory,
} from '../../../server/testutils/factories/contactOutcomeFactory'
import sessionFactory from '../../../server/testutils/factories/sessionFactory'
import appointmentSummaryFactory from '../../../server/testutils/factories/appointmentSummaryFactory'
import offenderLimitedFactory from '../../../server/testutils/factories/offenderLimitedFactory'
import offenderFullFactory from '../../../server/testutils/factories/offenderFullFactory'
import caseDetailsSummaryFactory from '../../../server/testutils/factories/caseDetailsSummaryFactory'
import ProjectPage from '../../pages/projects/projectPage'
import ViewAppointmentsPage from '../../pages/appointments/viewAppointmentsPage'
import Offender from '../../../server/models/offender'
import pagedModelAppointmentSummaryFactory from '../../../server/testutils/factories/pagedModelAppointmentSummaryFactory'
import projectFactory from '../../../server/testutils/factories/projectFactory'
import { baseProjectAppointmentRequest } from '../../mockApis/projects'
import locationFactory from '../../../server/testutils/factories/locationFactory'
import providerSummaryFactory from '../../../server/testutils/factories/providerSummaryFactory'
import providerTeamSummaryFactory from '../../../server/testutils/factories/providerTeamSummaryFactory'
import projectTypeFactory from '../../../server/testutils/factories/projectTypeFactory'
import FindASessionPage from '../../pages/findASessionPage'
import FindIndividualPlacementPage from '../../pages/projects/findIndividualPlacementPage'
import pagedModelProjectOutcomeSummaryFactory from '../../../server/testutils/factories/pagedModelProjectOutcomeSummaryFactory'
import sessionSummaryFactory from '../../../server/testutils/factories/sessionSummaryFactory'
import ChooseSupervisorPage from '../../pages/appointments/chooseSupervisorPage'
import { pickupLocationFactory } from '../../../server/testutils/factories/pickupDataFactory'
import attendanceDataFactory from '../../../server/testutils/factories/attendanceDataFactory'
import DateTimeFormats from '../../../server/utils/dateTimeUtils'
import appointmentOutcomeFormFactory from '../../../server/testutils/factories/appointmentOutcomeFormFactory'
import Utils from '../../utils'
import paths from '../../../server/paths'
import { pathWithQuery } from '../../../server/utils/utils'
import unpaidWorkDetailsFactory from '../../../server/testutils/factories/unpaidWorkDetailsFactory'
import pagedModelSessionSummaryFactory from '../../../server/testutils/factories/pagedModelSessionSummaryFactory'
import incentivesSchemeDetailsFactory from '../../../server/testutils/factories/incentivesSchemeDetailsFactory'
import incentivesSchemeMetadataFactory from '../../../server/testutils/factories/incentivesSchemeMetadataFactory'

context('Session details', () => {
  beforeEach(() => {
    cy.task('reset')
    cy.task('stubSignIn')
    cy.signIn()

    const project = projectFactory.build()
    cy.wrap(project).as('project')
    const time = '09:00:30'
    const firstAppointment = appointmentFactory.build({
      id: 1001,
      projectCode: project.projectCode,
      providerCode: project.providerCode,
      pickUpData: { time, pickupLocation: pickupLocationFactory.build() },
      contactOutcomeCode: undefined,
      attendanceData: undefined,
    })
    cy.wrap(firstAppointment).as('appointment')

    const secondAppointment = appointmentFactory.build({
      id: 1002,
      projectCode: project.projectCode,
      contactOutcomeCode: undefined,
    })

    Utils.stubOffenderFromAppointment(firstAppointment)

    const firstAppointmentSummary = appointmentSummaryFactory.build({
      id: firstAppointment.id,
      contactOutcome: undefined,
    })
    const secondAppointmentSummary = appointmentSummaryFactory.build({
      id: secondAppointment.id,
      contactOutcome: undefined,
    })

    const session = sessionFactory.build({
      ...project,
      date: firstAppointment.date,
      appointmentSummaries: [firstAppointmentSummary, secondAppointmentSummary],
    })
    cy.wrap(session).as('session')

    const supervisors = supervisorSummaryFactory.buildList(2)
    cy.wrap(supervisors).as('supervisors')

    const provider = providerSummaryFactory.build({ code: firstAppointment.providerCode })
    cy.wrap(provider).as('provider')

    cy.task('stubGetProviders', { providers: { providers: [provider] } })
  })

  beforeEach(function test() {
    cy.task('stubFindSession', { session: this.session })
    cy.task('stubFindAppointment', { appointment: this.appointment })
    cy.task('stubGetSupervisors', {
      teamCode: this.appointment.supervisingTeamCode,
      providerCode: this.appointment.providerCode,
      supervisors: this.supervisors,
    })
    cy.task('stubSaveAppointmentForm')
  })

  //  Scenario: Accessing the view appointment form
  it('shows an option to view an appointment on a session', function test() {
    const appointment = appointmentFactory.build({
      projectCode: this.project.projectCode,
      pickUpData: { time: '09:00:30', location: locationFactory.build() },
    })

    const appointmentSummaries = appointmentSummaryFactory.buildList(1, {
      id: appointment.id,
      contactOutcome: undefined,
      projectCode: appointment.projectCode,
    })

    const session = sessionFactory.build({
      ...this.project,
      appointmentSummaries,
      projectCode: this.project.projectCode,
    })

    const contactOutcomes = [
      ...contactOutcomeFactory.buildList(2),
      contactOutcomeFactory.build({ code: appointment.contactOutcomeCode }),
    ]

    const { unpaidWorkDetails } = Utils.stubOffenderFromAppointment(appointment)
    const [unpaidWorkDetail] = unpaidWorkDetails

    cy.task('stubFindSession', { session })
    // Given I am on the view session page
    const page = ViewSessionPage.visit(session)
    page.shouldShowAppointmentsList()

    // When I click view for a particular session
    const provider = providerSummaryFactory.build({ code: appointment.providerCode })
    cy.task('stubFindAppointment', { appointment })
    cy.task('stubGetProviders', { providers: { providers: [provider] } })
    cy.task('stubGetSupervisors', {
      teamCode: appointment.supervisingTeamCode,
      providerCode: appointment.providerCode,
      supervisors: this.supervisors,
    })
    cy.task('stubGetContactOutcomes', { contactOutcomes: { contactOutcomes } })
    page.clickViewAnAppointment()

    // Then I see the check appointment details page
    const checkAppointmentDetailsPage = Page.verifyOnPage(CheckAppointmentDetailsPage, appointment)
    checkAppointmentDetailsPage.shouldContainProjectDetails(appointment, this.project)
    checkAppointmentDetailsPage.shouldContainNotesDetails(appointment)
    checkAppointmentDetailsPage.unpaidWorkHours.shouldShowFormattedHoursDetails(unpaidWorkDetail)
  })

  //  Scenario: Viewing a session with Limited Access Offenders
  it('does not enable appointment update for a limited access offender', function test() {
    const session = sessionFactory.build({
      appointmentSummaries: appointmentSummaryFactory.buildList(2, {
        offender: offenderLimitedFactory.build(),
      }),
    })

    // Given I am on the view session page
    cy.task('stubFindSession', { session })
    const page = ViewSessionPage.visit(session)

    // Then I see limited information about offenders and cannot update
    page.shouldShowOffendersWithNoNames()
    page.shouldNotHaveUpdateLinksForOffenders()
  })

  describe('navigating back => group session', () => {
    // Scenario: Returning to a session page
    it('enables navigation back to session page', function test() {
      // Given I am on an appointment 'check your details' page
      const page = CheckAppointmentDetailsPage.visit(
        this.appointment,
        paths.sessions.show({ projectCode: this.session.projectCode, date: this.session.date }),
      )

      // When I click back
      cy.task('stubFindSession', { session: this.session })
      page.clickBack()

      // Then I see the details of the session for that appointment
      Page.verifyOnPage(ViewSessionPage, this.session)
    })

    // Scenario: Returning to session search from appointment details
    it('enables navigation back to session page', function test() {
      const provider = providerSummaryFactory.build()
      const team = providerTeamSummaryFactory.build()
      const originalSearch = {
        provider: provider.code,
        team: team.code,
        date: '18/09/2025',
      }
      const originalPath = pathWithQuery(
        paths.sessions.show({ projectCode: this.session.projectCode, date: this.session.date }),
        originalSearch,
      )
      const projectType = projectTypeFactory.build({ group: 'GROUP' })
      // Given I am on an appointment 'check your details' page
      const page = CheckAppointmentDetailsPage.visit(this.appointment, originalPath)

      // When I click back
      cy.task('stubFindSession', { session: this.session })
      page.clickBack()
      const sessionPage = Page.verifyOnPage(ViewSessionPage, this.session)

      // And I click back again
      // And I search for sessions
      cy.task('stubGetProviders', { providers: { providers: [provider] } })
      cy.task('stubGetTeams', { teams: { providers: [team] }, providerCode: provider.code })
      const session = sessionSummaryFactory.build()
      cy.task('stubGetSessions', {
        request: {
          providerCode: provider.code,
          teamCode: team.code,
          startDate: '2025-09-18',
          endDate: '2025-09-18',
          username: 'some-name',
        },
        sessions: pagedModelSessionSummaryFactory.build({ content: [session] }),
      })

      cy.task('stubGetProjectTypes', { projectTypes: { projectTypes: [projectType] } })

      sessionPage.clickBack()

      // Then I see the original search results
      const searchPage = Page.verifyOnPage(FindASessionPage)
      searchPage.shouldShowSearchResults(session)
    })
  })

  describe('navigating back => individual placement', () => {
    // Scenario: Returning to a project page if individual placement
    it('enables navigation back to project page', function test() {
      // Given I am on an appointment 'check your details' page
      const project = projectFactory.build({
        projectType: { group: 'INDIVIDUAL' },
      })
      const appointment = appointmentFactory.build({
        // match the supervisor request
        supervisingTeamCode: this.appointment.supervisingTeamCode,
        providerCode: this.appointment.providerCode,
        projectCode: project.projectCode,
        contactOutcomeCode: undefined,
      })

      Utils.stubOffenderFromAppointment(appointment)
      cy.task('stubFindAppointment', { appointment })
      cy.task('stubFindProject', { project })

      const page = CheckAppointmentDetailsPage.visit(
        appointment,
        paths.projects.show({ projectCode: project.projectCode }),
      )

      // When I click back
      const pagedAppointments = pagedModelAppointmentSummaryFactory.build()

      const request = {
        ...baseProjectAppointmentRequest(),
        projectCodes: [project.projectCode],
      }
      cy.task('stubGetAppointments', { request, pagedAppointments })
      page.clickBack()

      // Then I see the details of the project for that appointment
      Page.verifyOnPage(ProjectPage, project)
    })

    // Scenario: Returning to project search from appointment details
    it('enables navigation back to original project search', function test() {
      // Given I am on an appointment 'check your details' page
      const project = projectFactory.build({
        projectType: { group: 'INDIVIDUAL' },
      })
      const appointment = appointmentFactory.build({
        // match the supervisor request
        supervisingTeamCode: this.appointment.supervisingTeamCode,
        providerCode: this.appointment.providerCode,
        projectCode: project.projectCode,
        contactOutcomeCode: undefined,
      })

      Utils.stubOffenderFromAppointment(appointment)
      cy.task('stubFindAppointment', { appointment })
      cy.task('stubFindProject', { project })

      const originalPath = pathWithQuery(paths.projects.show({ projectCode: project.projectCode }), {
        provider: this.appointment.providerCode,
        team: this.appointment.supervisingTeamCode,
      })

      const page = CheckAppointmentDetailsPage.visit(appointment, originalPath)

      // When I click back
      const pagedAppointments = pagedModelAppointmentSummaryFactory.build()

      const request = {
        ...baseProjectAppointmentRequest(),
        projectCodes: [project.projectCode],
      }
      cy.task('stubGetAppointments', { request, pagedAppointments })
      page.clickBack()

      // And I click back again
      cy.task('stubGetTeams', {
        teams: { providers: [providerTeamSummaryFactory.build({ code: this.appointment.supervisingTeamCode })] },
        providerCode: this.appointment.providerCode,
      })
      const projects = pagedModelProjectOutcomeSummaryFactory.build()
      cy.task('stubGetProjects', {
        teamCode: this.appointment.supervisingTeamCode,
        providerCode: this.appointment.providerCode,
        projects,
      })
      const projectPage = Page.verifyOnPage(ProjectPage, project)
      projectPage.clickBack()

      // Then I see the original search results
      const searchPage = Page.verifyOnPage(FindIndividualPlacementPage, projects.content)
      searchPage.shouldShowIndividualPlacements()
    })
  })

  describe('navigating back => person page', () => {
    // Scenario: Returning to a person's appointments page
    it('enables navigation back to the person appointments page', function test() {
      // Given I am on an appointment 'check your details' page reached from a person's appointments page
      const offender = offenderFullFactory.build()
      const appointment = appointmentFactory.build({
        supervisingTeamCode: this.appointment.supervisingTeamCode,
        providerCode: this.appointment.providerCode,
        contactOutcomeCode: undefined,
        offender,
      })
      const project = projectFactory.build({
        projectType: { group: 'INDIVIDUAL' },
        projectCode: appointment.projectCode,
      })
      cy.task('stubFindProject', { project })

      const unpaidWorkDetail = unpaidWorkDetailsFactory.build()
      const caseDetailsSummary = caseDetailsSummaryFactory.build({ offender, unpaidWorkDetails: [unpaidWorkDetail] })
      cy.task('stubGetOffenderSummary', { caseDetailsSummary })
      cy.task('stubFindAppointment', { appointment })

      const originalPath = paths.people.appointments({
        crn: offender.crn,
        deliusEventNumber: unpaidWorkDetail.eventNumber.toString(),
        appointmentSection: 'upcoming',
      })

      const page = CheckAppointmentDetailsPage.visit(appointment, originalPath)

      // When I click back
      const pagedAppointments = pagedModelAppointmentSummaryFactory.build()
      cy.task('stubGetAppointments', {
        request: { crn: offender.crn, eventNumber: '1', fromDate: DateTimeFormats.dateObjToIsoString(new Date()) },
        pagedAppointments,
      })
      cy.task('stubGetAppointments', {
        request: { crn: offender.crn, outcomeCodes: ['NO_OUTCOME'], eventNumber: '1' },
        pagedAppointments,
      })
      cy.task('stubGetIncentivesSchemeDetails', {
        details: incentivesSchemeDetailsFactory.build(),
        crn: offender.crn,
        deliusEventNumber: unpaidWorkDetail.eventNumber.toString(),
      })
      cy.task('stubGetIncentivesSchemeMetadata', { metadata: incentivesSchemeMetadataFactory.build() })
      page.clickBack()

      // Then I see the person's appointments page
      Page.verifyOnPage(ViewAppointmentsPage, new Offender(offender))
    })
  })

  describe('Contact outcome status', () => {
    // Scenario: Viewing the appointment details page with an existing outcome
    it('shows outcome details and shows the update appointment button if a contact outcome exists', function test() {
      const contactOutcome = contactOutcomeFactory.build({ name: 'Attended - complied' })

      const appointmentWithContactOutcome = appointmentFactory.build({
        contactOutcomeCode: contactOutcome.code,
        projectCode: this.project.projectCode,
        attendanceData: attendanceDataFactory.build({ penaltyMinutes: 30 }),
        minutesCredited: 60,
      })
      cy.task('stubFindAppointment', { appointment: appointmentWithContactOutcome })
      Utils.stubOffenderFromAppointment(appointmentWithContactOutcome)

      const contactOutcomes = [...contactOutcomeFactory.buildList(2), contactOutcome]
      cy.task('stubGetContactOutcomes', { contactOutcomes: { contactOutcomes } })

      cy.task('stubGetSupervisors', {
        teamCode: appointmentWithContactOutcome.supervisingTeamCode,
        providerCode: appointmentWithContactOutcome.providerCode,
        supervisors: this.supervisors,
      })

      // Given I am on the appointment details page
      const page = CheckAppointmentDetailsPage.visit(appointmentWithContactOutcome, this.provider)

      // And an outcome has previously been recorded

      // Then I should see the update appointment button
      page.shouldShowUpdateAppointmentLink()

      // And I should see outcome details
      page.shouldContainComplianceDetails(appointmentWithContactOutcome)
      page.shouldContainTimeDetails({ worked: '1 hour 30 minutes', penalty: '30 minutes', credited: '1 hour' })
      page.shouldContainNotesDetails(appointmentWithContactOutcome)
      page.shouldShowSharedInformation(appointmentWithContactOutcome)
      page.shouldShowTagWith(contactOutcome.name)
      page.warningMessage.shouldNotBeVisible()
    })

    //  Scenario: Completing the check appointment details page
    it('does not show compliance details and allows user to continue to the next page', function test() {
      const contactOutcomes = contactOutcomesFactory.build()

      const appointmentWithoutContactOutcome = appointmentFactory.build({
        contactOutcomeCode: undefined,
        projectCode: this.project.projectCode,
        providerCode: this.project.providerCode,
        attendanceData: undefined,
        minutesCredited: undefined,
        enforcementData: undefined,
        alertActive: undefined,
        notes: undefined,
        sensitive: undefined,
      })

      cy.task('stubFindAppointment', { appointment: appointmentWithoutContactOutcome })
      Utils.stubOffenderFromAppointment(appointmentWithoutContactOutcome)
      cy.task('stubGetSupervisors', {
        teamCode: appointmentWithoutContactOutcome.supervisingTeamCode,
        providerCode: appointmentWithoutContactOutcome.providerCode,
        supervisors: this.supervisors,
      })

      const teams = providerTeamSummaryFactory.buildList(2)
      cy.task('stubGetTeams', {
        teams: { providers: teams },
        providerCode: appointmentWithoutContactOutcome.providerCode,
      })

      // Given I am on an appointment 'check appointment details' page
      const page = CheckAppointmentDetailsPage.visit(appointmentWithoutContactOutcome, this.provider)
      page.shouldContainProjectDetails(appointmentWithoutContactOutcome, this.project)

      // Then I should not see compliance details
      page.complianceDetails.shouldNotBeVisible()
      page.hoursDetails.shouldNotBeVisible()
      page.sharedDetails.shouldNotBeVisible()
      page.notesDetails.shouldNotBeVisible()
      cy.task('stubGetContactOutcomes', { contactOutcomes })
      cy.task(
        'stubGetAppointmentForm',
        appointmentOutcomeFormFactory.build({ provider: { code: appointmentWithoutContactOutcome.providerCode } }),
      )
      // When I click update
      page.clickUpdate()

      // Then I see the choose supervisor page
      Page.verifyOnPage(ChooseSupervisorPage, appointmentWithoutContactOutcome)
    })

    //  Scenario: Displaying a call to action for missing outcome
    it('shows a warning message with call to action to update appointment', function test() {
      const contactOutcomes = contactOutcomesFactory.build()

      const appointmentInThePast = appointmentFactory.build({
        contactOutcomeCode: undefined,
        projectCode: this.project.projectCode,
        providerCode: this.project.providerCode,
        date: DateTimeFormats.getTodaysDatePlusDays(-1).formattedDate,
      })
      Utils.stubOffenderFromAppointment(appointmentInThePast)
      cy.task('stubFindAppointment', { appointment: appointmentInThePast })
      cy.task('stubGetSupervisors', {
        teamCode: appointmentInThePast.supervisingTeamCode,
        providerCode: appointmentInThePast.providerCode,
        supervisors: this.supervisors,
      })
      cy.task('stubGetContactOutcomes', { contactOutcomes })
      cy.task(
        'stubGetAppointmentForm',
        appointmentOutcomeFormFactory.build({ provider: { code: appointmentInThePast.providerCode } }),
      )

      const teams = providerTeamSummaryFactory.buildList(2)
      cy.task('stubGetTeams', { teams: { providers: teams }, providerCode: appointmentInThePast.providerCode })

      // Given I am on an appointment 'check appointment details' page for an appointment in the past
      const page = CheckAppointmentDetailsPage.visit(appointmentInThePast, this.provider)
      page.shouldContainProjectDetails(appointmentInThePast, this.project)

      // When I click the call to action
      page.warningMessage.clickCallToAction()

      // Then I see the choose supervisor page
      Page.verifyOnPage(ChooseSupervisorPage, appointmentInThePast)
    })
  })

  describe('Files', () => {
    //  Scenario: Viewing an Other ETE appointment with no documents
    it('does not show the files section and shows a missing evidence warning if an Other ETE appointment has no documents', function test() {
      // Given I am on an Other ETE appointment page
      cy.task('stubFindProject', { project: { ...this.project, projectType: { group: 'OTHER_ETE' } } })

      // And the appointment has no documents uploaded
      const page = CheckAppointmentDetailsPage.visit(this.appointment, this.provider)

      // Then I do not see a 'Files' section
      page.filesDetails.shouldNotBeVisible()

      // And I see a warning that evidence has not yet been provided
      page.missingEvidenceMessage.shouldBeVisible()

      // When I click the call to action
      page.missingEvidenceMessage.clickCallToAction()

      // Then I see the upload file page
      Page.verifyOnPage(UploadFilePage, this.appointment)
    })

    //  Scenario: Viewing a non Other ETE appointment with no documents
    it('does not show a missing evidence warning if a group session appointment has no documents', function test() {
      // Given I am on a group session appointment page
      // And the appointment has no documents uploaded
      const page = CheckAppointmentDetailsPage.visit(this.appointment, this.provider)

      // Then I do not see a warning that evidence has not yet been provided
      page.missingEvidenceMessage.shouldNotBeVisible()
    })

    //  Scenario: Viewing an appointment with documents
    it('shows the files section with a list of documents if the appointment has documents', function test() {
      const documents = appointmentDocumentFactory.buildList(2)
      cy.task('stubGetDocuments', { appointment: this.appointment, documents })

      // Given I am on an Other ETE appointment page
      cy.task('stubFindProject', { project: { ...this.project, projectType: { group: 'OTHER_ETE' } } })

      // And the appointment has documents uploaded
      const page = CheckAppointmentDetailsPage.visit(this.appointment, this.provider)

      // Then I see a Files section with a list of uploaded documents
      page.shouldShowFiles(documents)

      // And I do not see a warning that evidence has not yet been provided
      page.missingEvidenceMessage.shouldNotBeVisible()
    })

    //  Scenario: Downloading a document
    it('downloads a document from its filename link', function test() {
      const document = appointmentDocumentFactory.build({ filename: 'download-me.txt' })
      const content = 'some file contents'
      cy.task('stubGetDocuments', { appointment: this.appointment, documents: [document] })
      cy.task('stubDownloadDocument', { appointment: this.appointment, document, content, contentType: 'text/plain' })

      // Given I am on an appointment page
      // And the appointment has documents uploaded
      const page = CheckAppointmentDetailsPage.visit(this.appointment, this.provider)

      // Then I see a Files section with a list of uploaded documents
      page.shouldShowFiles([document])

      // When I follow the link for a document's filename
      // Then the document is downloaded with its filename
      page.downloadFile(document).then(response => {
        expect(response.status).to.equal(200)
        expect(response.headers['content-type']).to.contain('text/plain')
        expect(response.headers['content-disposition']).to.equal('attachment; filename="download-me.txt"')
        expect(response.body).to.equal(content)
      })
    })

    //  Scenario: Deleting a document
    it('deletes a document and removes it from the list', function test() {
      const documentToDelete = appointmentDocumentFactory.build({ filename: 'delete-me.jpeg' })
      const documentToKeep = appointmentDocumentFactory.build({ filename: 'keep-me.jpeg' })
      cy.task('stubGetDocuments', { appointment: this.appointment, documents: [documentToDelete, documentToKeep] })

      // Given I am on an appointment page
      // And the appointment has documents uploaded
      const page = CheckAppointmentDetailsPage.visit(this.appointment, this.provider)

      // Then I see a Files section with a list of uploaded documents
      page.shouldShowFiles([documentToDelete, documentToKeep])

      // When I click on 'Delete' for any document
      page.clickDeleteFile(documentToDelete)

      // Then I see the delete file page for that document
      const deleteFilePage = Page.verifyOnPage(DeleteFilePage, this.appointment)
      deleteFilePage.shouldShowFileDetails(documentToDelete)

      // When I confirm the deletion
      cy.task('stubDeleteDocument', { appointment: this.appointment, document: documentToDelete })
      cy.task('stubGetDocuments', { appointment: this.appointment, documents: [documentToKeep] })
      deleteFilePage.clickSubmit()

      // Then I should see a success banner
      Page.verifyOnPage(CheckAppointmentDetailsPage, this.appointment)
      page.shouldShowSuccessMessage('File deleted')

      // And the document should disappear from the list
      page.shouldNotShowFile(documentToDelete)
      page.shouldShowFiles([documentToKeep])
    })

    //  Scenario: Cancelling deleting a document
    it('returns to the appointment page without deleting when cancelling', function test() {
      const documents = appointmentDocumentFactory.buildList(1)
      cy.task('stubGetDocuments', { appointment: this.appointment, documents })

      // Given I am on the delete file page for a document
      const page = CheckAppointmentDetailsPage.visit(this.appointment, this.provider)
      page.clickDeleteFile(documents[0])
      const deleteFilePage = Page.verifyOnPage(DeleteFilePage, this.appointment)

      // When I click cancel
      deleteFilePage.clickCancel()

      // Then I see the appointment page with the document still listed
      Page.verifyOnPage(CheckAppointmentDetailsPage, this.appointment)
      page.shouldShowFiles(documents)
    })
  })
})
