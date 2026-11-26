//  Feature: view a project session
//    So that I can see the details of a Community Payback session
//    As a case admin
//    I want to view a project session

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

//  Scenario: navigating through to the view appointments page
//    Given I am viewing a project session
//    When I click an offender's name link
//    Then I can see the offender's appointments relating to the requirement of that appointment

import sessionFactory from '../../../server/testutils/factories/sessionFactory'
import appointmentSummaryFactory from '../../../server/testutils/factories/appointmentSummaryFactory'
import ViewSessionPage from '../../pages/viewSessionPage'
import BulkUpdatePage from '../../pages/appointments/bulkUpdatePage'
import Page from '../../pages/page'
import offenderLimitedFactory from '../../../server/testutils/factories/offenderLimitedFactory'
import appointmentOutcomeFormFactory from '../../../server/testutils/factories/appointmentOutcomeFormFactory'
import ViewAppointmentsPage from '../../pages/appointments/viewAppointmentsPage'
import Offender from '../../../server/models/offender'
import pagedModelAppointmentSummaryFactory from '../../../server/testutils/factories/pagedModelAppointmentSummaryFactory'
import appointmentFactory from '../../../server/testutils/factories/appointmentFactory'
import incentivesSchemeDetailsFactory from '../../../server/testutils/factories/incentivesSchemeDetailsFactory'
import incentivesSchemeMetadataFactory from '../../../server/testutils/factories/incentivesSchemeMetadataFactory'
import Utils from '../../utils'
import CheckAppointmentDetailsPage from '../../pages/appointments/checkAppointmentDetailsPage'
import providerSummaryFactory from '../../../server/testutils/factories/providerSummaryFactory'
import { contactOutcomeFactory } from '../../../server/testutils/factories/contactOutcomeFactory'
import locationFactory from '../../../server/testutils/factories/locationFactory'
import projectFactory from '../../../server/testutils/factories/projectFactory'
import supervisorSummaryFactory from '../../../server/testutils/factories/supervisorSummaryFactory'

context('view a session', () => {
  const date = '2025-09-19'
  const projectCode = 'prj'
  const project = projectFactory.build()

  const supervisors = supervisorSummaryFactory.buildList(2)

  beforeEach(() => {
    cy.task('reset')
    cy.task('stubSignIn')
    cy.signIn()
  })

  //  Scenario: Accessing the view appointment form
  it('shows an option to view an appointment on a session', () => {
    const appointment = appointmentFactory.build({
      projectCode: project.projectCode,
      pickUpData: { time: '09:00:30', location: locationFactory.build() },
    })

    const appointmentSummaries = appointmentSummaryFactory.buildList(1, {
      id: appointment.id,
      contactOutcome: undefined,
      projectCode: appointment.projectCode,
    })

    const session = sessionFactory.build({
      ...project,
      appointmentSummaries,
      projectCode: project.projectCode,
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

    cy.task('stubGetProviders', { providers: { providers: [provider] } })
    cy.task('stubGetSupervisors', {
      teamCode: appointment.supervisingTeamCode,
      providerCode: appointment.providerCode,
      supervisors,
    })
    cy.task('stubGetContactOutcomes', { contactOutcomes: { contactOutcomes } })
    cy.task('stubFindAppointment', { appointment })

    cy.task('stubSaveAppointmentForm')
    page.clickViewAnAppointment()

    // Then I see the check appointment details page
    const checkAppointmentDetailsPage = Page.verifyOnPage(CheckAppointmentDetailsPage, appointment)
    checkAppointmentDetailsPage.shouldContainProjectDetails(appointment, project)
    checkAppointmentDetailsPage.shouldContainNotesDetails(appointment)
    checkAppointmentDetailsPage.unpaidWorkHours.shouldShowFormattedHoursDetails(unpaidWorkDetail)
  })

  //  Scenario: Viewing a session with Limited Access Offenders
  it('does not enable appointment update for a limited access offender', () => {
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

  // Scenario: navigating through to the view appointments page
  it('allows navigation through to the view appointments page', () => {
    const appointment = appointmentFactory.build({ projectCode, id: 1234 })
    const { offender } = Utils.stubOffenderFromAppointment(appointment)

    const appointmentSummaryWithOutcome = appointmentSummaryFactory.build({
      projectCode,
      offender,
      id: 1234,
    })

    const session = sessionFactory.build({
      date,
      projectCode,
      appointmentSummaries: [appointmentSummaryWithOutcome],
    })

    cy.task('stubFindSession', { session })

    // Given I am viewing a project session
    const sessionDetailsPage = ViewSessionPage.visitForSearch(session)
    sessionDetailsPage.shouldShowAppointmentsList()

    const request = {
      crn: offender.crn,
      eventNumber: appointment.deliusEventNumber,
    }
    const pagedAppointments = pagedModelAppointmentSummaryFactory.build({
      content: [],
    })
    cy.task('stubGetAppointments', { request, pagedAppointments })
    cy.task('stubFindAppointment', { appointment })
    cy.task('stubSaveAppointmentForm')
    cy.task('stubGetIncentivesSchemeDetails', {
      details: incentivesSchemeDetailsFactory.build(),
      crn: offender.crn,
      deliusEventNumber: appointment.deliusEventNumber.toString(),
    })
    cy.task('stubGetIncentivesSchemeMetadata', { metadata: incentivesSchemeMetadataFactory.build() })

    // When I click an offender's name link
    sessionDetailsPage.clickNameLink(offender)

    // Then I can see the offender's appointments relating to the requirement of that appointment
    Page.verifyOnPage(ViewAppointmentsPage, new Offender(offender))
  })

  describe('bulk update', () => {
    it('shows bulk update button and navigates to bulk update page when clicked', () => {
      const appointmentSummaryWithoutOutcome = appointmentSummaryFactory.build({
        projectCode,
        contactOutcome: undefined,
      })
      const appointmentSummaryWithOutcome = appointmentSummaryFactory.build({
        projectCode,
      })

      const session = sessionFactory.build({
        date,
        projectCode,
        appointmentSummaries: [appointmentSummaryWithoutOutcome, appointmentSummaryWithOutcome],
      })

      cy.task('stubFindSession', { session })
      const sessionDetailsPage = ViewSessionPage.visitForSearch(session)
      sessionDetailsPage.shouldShowAppointmentsList()

      cy.task('stubGetAppointmentForm', appointmentOutcomeFormFactory.build({ appointments: [] }))
      cy.task('stubSaveAppointmentForm')

      sessionDetailsPage.clickBulkUpdate()

      const bulkUpdatePage = Page.verifyOnPage(BulkUpdatePage, session)
      bulkUpdatePage.shouldShowNotSelectedPeople([appointmentSummaryWithoutOutcome])
    })

    it('does not show bulk update button when all appointments have contact outcomes', () => {
      const appointmentSummaries = appointmentSummaryFactory.buildList(2, {
        projectCode,
      })
      const appointmentForLimitedOffender = appointmentSummaryFactory.build({
        offender: offenderLimitedFactory.build(),
      })

      const session = sessionFactory.build({
        date,
        projectCode,
        appointmentSummaries: [...appointmentSummaries, appointmentForLimitedOffender],
      })

      cy.task('stubFindSession', { session })

      const sessionDetailsPage = ViewSessionPage.visitForSearch(session)
      sessionDetailsPage.shouldNotShowBulkUpdateButton()
    })
  })
})
