import {
  AdjustmentDto,
  AppointmentSummaryDto,
  IncentivesSchemeDetails,
  IncentivesSchemeMetadata,
} from '../../@types/shared'
import {
  AdjustmentsSortField,
  AppointmentsSortField,
  GovUkTab,
  SortDirection,
  TableCell,
  ViewAppointmentsNavigationTabValues,
} from '../../@types/user-defined'
import config from '../../config'
import paths from '../../paths'
import AppointmentUtils from '../../utils/appointmentUtils'
import DateTimeFormats from '../../utils/dateTimeUtils'
import HtmlUtils from '../../utils/htmlUtils'
import sortHeader from '../../utils/sortHeader'
import { pathWithOriginalPath } from '../../utils/utils'

export const ViewAppointmentsNavigationTabs = {
  upcoming: {
    name: 'Upcoming appointments',
    path: 'upcoming',
  },
  missingOutcomes: {
    name: 'Missing outcomes',
    path: 'missing-outcomes',
  },
  past: {
    name: 'Past appointments',
    path: 'past',
  },
  adjustments: {
    name: 'Adjustments',
    path: 'adjustments',
  },
} as const satisfies Record<string, ViewAppointmentsNavigationTabValues>

export class ViewAppointmentsPage {
  static defaultSection = ViewAppointmentsNavigationTabs.upcoming.path

  static pageTitle(appointmentSection: ViewAppointmentsNavigationTabValues['path']) {
    const tab = Object.values(ViewAppointmentsNavigationTabs).find(({ path }) => path === appointmentSection)

    if (!tab) {
      throw new Error(`Unhandled appointment section: ${appointmentSection}`)
    }

    return tab.name
  }

  static buildAppointmentList(appointments: AppointmentSummaryDto[], originalPath: string) {
    return appointments.map(appointment => {
      const outcome = appointment.contactOutcome
      const date = DateTimeFormats.isoDateToUIDate(appointment.date)

      const linkHiddenText = HtmlUtils.getHiddenText(HtmlUtils.escape(` ${appointment.projectName} on ${date}`))
      const linkText = `View appointment${linkHiddenText}`
      return [
        {
          text: date,
          attributes: {
            'data-sort-value': DateTimeFormats.isoToMilliseconds(appointment.date),
          },
        },
        {
          text: appointment.projectName,
        },
        {
          text: appointment.projectTypeName,
        },
        {
          html: AppointmentUtils.buildTime(appointment),
          classes: 'cpb-td-white-space-nowrap',
        },
        {
          html: HtmlUtils.getStatusTag(
            outcome ? outcome.name : 'Not entered',
            // strictNullChecks-todo -- From initial strictNullChecks audit
            AppointmentUtils.getStatusColour(outcome),
            true,
          ),
        },
        {
          html: HtmlUtils.getAnchor(
            linkText,
            pathWithOriginalPath(
              paths.appointments.update({
                projectCode: appointment.projectCode,
                appointmentId: appointment.id.toString(),
                page: 'appointment-details',
              }),
              originalPath,
            ),
          ),
        },
      ]
    })
  }

  static buildAdjustmentList(
    adjustments: AdjustmentDto[],
    originalPath: string,
    { crn, deliusEventNumber }: { crn: string; deliusEventNumber: string },
  ) {
    return adjustments.map(adjustment => {
      const formattedDate = DateTimeFormats.isoDateToUIDate(adjustment.date)

      const formattedAdjustment = DateTimeFormats.formatAdjustmentTime(adjustment.amount)
      const hiddenLinkText = HtmlUtils.getHiddenText(
        HtmlUtils.escape(` ${formattedAdjustment} on ${formattedDate} for reason ${adjustment.reason}`),
      )
      return [
        {
          text: formattedDate,
          attributes: {
            'data-sort-value': DateTimeFormats.isoToMilliseconds(adjustment.date),
          },
        },
        { text: adjustment.reason },
        { text: formattedAdjustment },
        {
          html: HtmlUtils.getAnchor(
            `Delete${hiddenLinkText}`,
            pathWithOriginalPath(
              adjustment.id
                ? paths.people.adjustments.delete({ crn, deliusEventNumber, adjustmentId: adjustment.id })
                : paths.people.adjustments.linkWithDelius({
                    crn,
                    deliusEventNumber,
                    deliusId: adjustment.deliusId.toString(),
                  }),
              originalPath,
            ),
          ),
        },
      ]
    })
  }

  static buildNavigation(appointmentSection: string, missingCount: number = 0, originalPath = ''): GovUkTab[] {
    const badge = (_str: TemplateStringsArray, title: string, count: number = 0) => {
      const tag =
        count === 0
          ? ''
          : `
        <span class="moj-notification-badge">
          <span aria-hidden="true">${count}</span>
          <span class="govuk-visually-hidden">(${count} ${title.toLocaleLowerCase()})</span>
        </span>
      `

      return `${title}${tag}`
    }

    return Object.values(ViewAppointmentsNavigationTabs).flatMap(
      (tab: Record<string, string>): GovUkTab | GovUkTab[] => {
        if (!config.featureFlags.adjustmentsEnabled) {
          if (tab.path === 'adjustments') {
            return []
          }
        }
        return {
          html: tab.path === 'missing-outcomes' ? badge`${tab.name} ${missingCount}` : tab.name,
          href: pathWithOriginalPath(tab.path, originalPath),
          active: appointmentSection === tab.path,
        }
      },
    )
  }

  static tableHeaders(
    sortBy: AppointmentsSortField | AppointmentsSortField[] | AdjustmentsSortField | AdjustmentsSortField[],
    sortDirection: SortDirection,
    hrefPrefix: string,
    isAdjustmentsTab: boolean = false,
  ): Array<TableCell> {
    if (isAdjustmentsTab) {
      return [
        sortHeader<AdjustmentsSortField>('Date', 'date', sortBy, sortDirection, hrefPrefix, 'search-results'),
        sortHeader<AdjustmentsSortField>('Reason', 'reason', sortBy, sortDirection, hrefPrefix, 'search-results'),
        sortHeader<AdjustmentsSortField>(
          'Time adjusted',
          'minutes',
          sortBy,
          sortDirection,
          hrefPrefix,
          'search-results',
        ),
        { text: 'Action' },
      ]
    }
    return [
      sortHeader<AppointmentsSortField | AdjustmentsSortField>(
        'Date',
        'date',
        sortBy,
        sortDirection,
        hrefPrefix,
        'search-results',
      ),
      { text: 'Project' },
      { text: 'Project type' },
      { text: 'Time' },
      { text: 'Attendance' },
      { text: 'Action' },
    ]
  }

  /**
   * The arguments to pass to the govukSummaryList Nunjucks macro for the "Incentives Scheme details" summary list.
   *
   * Note that this does not check the `incentivesSchemeEnabled` feature flag; doing so is the responsibility of
   * callers.
   */
  static incentivesSchemeSummaryListArgs(
    details: IncentivesSchemeDetails,
    metadata: IncentivesSchemeMetadata,
  ): Record<string, unknown> | undefined {
    return {
      rows: [
        {
          key: { text: 'Current discount' },
          value: { text: DateTimeFormats.isoDurationToHumanReadable(details.currentDiscount) },
        },
        {
          key: { text: 'Maximum discount' },
          value: { text: DateTimeFormats.isoDurationToHumanReadable(details.maximumDiscount) },
        },
        {
          key: { text: 'Projected discount' },
          value: { text: DateTimeFormats.isoDurationToHumanReadable(details.projectedDiscount) },
        },
        {
          key: { text: 'Qualifying threshold' },
          value: { text: DateTimeFormats.isoDurationToHumanReadable(details.qualifyingThreshold) },
        },
        {
          key: { text: 'Qualifying time worked' },
          value: { text: DateTimeFormats.isoDurationToHumanReadable(details.qualifyingTimeWorked) },
        },
        {
          key: { text: 'Status' },
          value: { text: details.status },
        },
        {
          key: { text: 'Total requirement' },
          value: { text: DateTimeFormats.isoDurationToHumanReadable(details.totalRequirement) },
        },
        {
          key: { text: 'Total time worked' },
          value: { text: DateTimeFormats.isoDurationToHumanReadable(details.totalTimeWorked) },
        },
        {
          key: { text: 'Discount percentage' },
          value: { text: metadata.discountPercentage },
        },
        {
          key: { text: 'Maximum discount percentage' },
          value: { text: metadata.maximumDiscountPercentage },
        },
        {
          key: { text: 'Qualifying threshold percentage' },
          value: { text: metadata.qualifyingThresholdPercentage },
        },
      ],
    }
  }
}
