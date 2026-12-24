import {
  AdjustmentDto,
  AppointmentSummaryDto,
  IncentivesSchemeDetails,
  IncentivesSchemeMetadata,
  OffenderFullDto,
} from '../../../server/@types/shared'
import Offender from '../../../server/models/offender'
import paths from '../../../server/paths'
import DateTimeFormats from '../../../server/utils/dateTimeUtils'
import DataTableComponent from '../components/datatableComponent'
import SummaryListComponent from '../components/summaryListComponent'
import UnpaidWorkHoursCardsComponent from '../components/unpaidWorkHoursCardsComponent'
import Page from '../page'

export default class ViewAppointmentsPage extends Page {
  appointmentsList: DataTableComponent

  unpaidWorkHoursCards: UnpaidWorkHoursCardsComponent

  adjustmentsList: DataTableComponent

  incentivesSchemeDetails: SummaryListComponent

  constructor(offender: Offender) {
    super(offender.name)
    this.appointmentsList = new DataTableComponent()
    this.adjustmentsList = new DataTableComponent()
    this.unpaidWorkHoursCards = new UnpaidWorkHoursCardsComponent()
    this.incentivesSchemeDetails = new SummaryListComponent()
  }

  static visit(
    _offender: OffenderFullDto,
    deliusEventNumber: string,
    appointmentSection: string,
  ): ViewAppointmentsPage {
    const offender = new Offender(_offender)

    const path = paths.people.appointments({
      crn: offender.crn,
      deliusEventNumber,
      appointmentSection,
    })

    return this.visitAndCheck(path, offender)
  }

  clickViewFirstAppointment() {
    cy.get('.govuk-table__cell a').first().click()
  }

  clickAddAppointment() {
    cy.get('a').contains('Add an appointment').click()
  }

  clickAdjustHours() {
    cy.get('a').contains('Adjust hours').click()
  }

  clickPastAppointmentsTab() {
    cy.get('a.moj-sub-navigation__link').contains('Past appointments').click()
  }

  clickAdjustmentsTab() {
    cy.get('a.moj-sub-navigation__link').contains('Adjustments').click()
  }

  clickNextPage() {
    cy.get('.govuk-pagination__next').contains('Next').click()
  }

  clickDeleteAdjustment(adjustment: AdjustmentDto) {
    cy.contains('tr', adjustment.reason).within(() => {
      cy.get('a').contains('Delete').click()
    })
  }

  shouldBeOnAdjustmentsTab() {
    cy.get('a.moj-sub-navigation__link[aria-current="page"]').should('contain.text', 'Adjustments')
  }

  shouldShowAppointmentsList(appointments: AppointmentSummaryDto[]) {
    const expectedRowValues = appointments.map(appointment => {
      const outcome = appointment.contactOutcome
      const date = DateTimeFormats.isoDateToUIDate(appointment.date)

      return [
        date,
        appointment.projectName,
        appointment.projectTypeName,
        `${DateTimeFormats.stripTime(appointment.startTime)} - ${DateTimeFormats.stripTime(appointment.endTime)}`,
        outcome ? outcome.name : 'Not entered',
        `View appointment ${appointment.projectName} on ${date}`,
      ]
    })

    this.appointmentsList.shouldHaveRowsWithContent(expectedRowValues)
  }

  shouldShowAdjustmentsList(adjustments: AdjustmentDto[]) {
    const expectedRowValues = adjustments.map(adjustment => {
      const date = DateTimeFormats.isoDateToUIDate(adjustment.date)
      const adjustmentTime = DateTimeFormats.formatAdjustmentTime(adjustment.amount)
      return [
        date,
        adjustment.reason,
        adjustmentTime,
        adjustment.id ? `Delete ${adjustmentTime} on ${date} for reason ${adjustment.reason}` : '',
      ]
    })

    this.adjustmentsList.shouldHaveRowsWithContent(expectedRowValues)
  }

  shouldShowIncentivesSchemeData(details: IncentivesSchemeDetails, metadata: IncentivesSchemeMetadata) {
    const expectedRowValues = [
      ['Current discount', DateTimeFormats.isoDurationToHumanReadable(details.currentDiscount)],
      ['Maximum discount', DateTimeFormats.isoDurationToHumanReadable(details.maximumDiscount)],
      ['Projected discount', DateTimeFormats.isoDurationToHumanReadable(details.projectedDiscount)],
      ['Qualifying threshold', DateTimeFormats.isoDurationToHumanReadable(details.qualifyingThreshold)],
      ['Qualifying time worked', DateTimeFormats.isoDurationToHumanReadable(details.qualifyingTimeWorked)],
      ['Status', details.status],
      ['Total requirement', DateTimeFormats.isoDurationToHumanReadable(details.totalRequirement)],
      ['Total time worked', DateTimeFormats.isoDurationToHumanReadable(details.totalTimeWorked)],
      ['Discount percentage', metadata.discountPercentage],
      ['Maximum discount percentage', metadata.maximumDiscountPercentage],
      ['Qualifying threshold percentage', metadata.qualifyingThresholdPercentage],
    ]

    cy.get('h2').should('contain.text', 'Incentives scheme details')
    expectedRowValues.forEach(([label, value]) => {
      this.incentivesSchemeDetails.getValueWithLabel(label, { exact: true }).should('contain.text', value)
    })
  }

  shouldHaveChangeLink() {
    cy.get('a').contains('Change').should('exist')
  }

  shouldHaveNoChangeLink() {
    cy.get('a').contains('Change').should('not.exist')
  }

  shouldHaveNotificationBadgeWithCount(n: number) {
    cy.get('.moj-notification-badge').contains(n).should('exist')
  }

  shouldShowAlertMessageWithText(text: string) {
    cy.get('.moj-alert__content').contains(text).should('exist')
  }

  shouldShowOneOtherRequirementText() {
    cy.get('.govuk-inset-text').should('contain.text', 'There is 1 other requirement remaining')
  }

  shouldShowMultipleOtherRequirementsText(count: number) {
    cy.get('.govuk-inset-text').should('contain.text', `There are ${count} other requirements remaining`)
  }

  shouldNotShowOtherRequirementsText() {
    cy.get('.govuk-inset-text').should('not.exist')
  }

  protected override customCheckOnPage(): void {
    cy.get('a.moj-sub-navigation__link').contains('Past appointments')
  }
}
