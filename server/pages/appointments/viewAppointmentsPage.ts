import {
  AdjustmentDto,
  AppointmentSummaryDto,
  IncentivesSchemeDetails,
  IncentivesSchemeMetadata,
} from '../../@types/shared'
import {
  AdjustmentsSortField,
  AppointmentsSortField,
  GovUkStatusTagColour,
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

  static buildAppointmentList(appointments: AppointmentSummaryDto[], originalPath: string) {
    return appointments.map(appointment => {
      const outcome = appointment.contactOutcome
      const date = DateTimeFormats.isoDateToUIDate(appointment.date)

      const linkHiddenText = HtmlUtils.getHiddenText(HtmlUtils.escape(` ${appointment.projectName} on ${date}`))
      const linkText = `View${linkHiddenText}`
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

  static incentivesSchemeStatusTag(status: IncentivesSchemeDetails['status']): string {
    /*
     * TODO: I think that ELIGIBLE and QUALIFYING could be a bit more clearly named; QUALIFYING in particular sounds
     * like "working towards the qualification point" but the actual meaning is "they've passed the qualification point
     * and are earning discounts". So give these two our own wording and check with Dan.
     *
     * From API commit 412379b:
     *
     * > `IncentiveSchemeStatus` represents an individual's classification within the
     * > Incentive Scheme. It has four valid values:
     * > - `INELIGIBLE`: This person cannot participate in the Incentive Scheme because
     * >   their sentence does not meet the requirements.
     * > - `ELIGIBLE`: This person is able to participate but has not yet met the
     * >   threshold for the number of hours worked to participate.
     * > - `QUALIFYING`: This person has met the threshold for hours worked and is
     * >   actively earning discounts.
     * > - `DISQUALIFIED`: This person has been removed from the Incentive Scheme for
     * >   behavioural reasons.
     *
     * TODO: I think that DISQUALIFIED is also a bit unclear because elsewhere we use "qualified" to mean "completed the
     * qualification period", and we use "compliance" to talk about whether they were removed from the scheme for
     * behavioural reasons, e.g.
     * https://dsdmoj.atlassian.net/wiki/spaces/CP1/pages/6379110401/Assess+Incentives+Scheme+compliance. So we'll call
     * it "non-compliant" instead and check with the team.
     */
    const tags: Record<IncentivesSchemeDetails['status'], { label: string; colour: GovUkStatusTagColour }> = {
      INELIGIBLE: { label: 'Ineligible', colour: 'grey' },
      ELIGIBLE: { label: 'Completing qualifying hours', colour: 'yellow' },
      QUALIFYING: { label: 'Earning discount', colour: 'green' },
      DISQUALIFIED: { label: 'Non-compliant', colour: 'red' },
    }
    const { label, colour } = tags[status]
    // "Completing qualifying hours" wraps so unset the max width (let's wait for actual designs on this)
    return HtmlUtils.getStatusTag(label, colour, true)
  }

  /**
   * The arguments to pass to the govukTable Nunjucks macro for the "Incentives Scheme details" table.
   *
   * Example of what it shows for each status (for a 100-hour requirement, with a 25% qualifying threshold and a 50%
   * discount rate). DISQUALIFIED is split by whether they had reached the qualifying threshold before becoming
   * non-compliant. A blank cell means that the row is not included in the table at all for that status:
   *
   * | Row                                                        | INELIGIBLE | ELIGIBLE                    | QUALIFYING         | DISQUALIFIED (reached) | DISQUALIFIED (not reached) |
   * |------------------------------------------------------------|------------|-----------------------------|--------------------|------------------------|----------------------------|
   * | Status                                                     | Ineligible | Completing qualifying hours | Earning discount   | Non-compliant          | Non-compliant              |
   * | Qualifying time worked                                     |            | 10 hours                    | 36 hours           | 36 hours               | 10 hours                   |
   * | Qualifying threshold (25%)                                 |            | 25 hours                    |                    |                        | 25 hours                   |
   * | Reached qualifying threshold                               |            |                             |                    | Yes                    | No                         |
   * | Qualifying time worked since reaching qualifying threshold |            |                             | 11 hours           | 11 hours               |                            |
   * | Current discount (at 50%)*                                 |            |                             | 5 hours 30 minutes | 5 hours 30 minutes     |                            |
   * | Projected discount (at 50%)                                |            | 25 hours                    | 25 hours           |                        |                            |
   *
   * * Labelled "Final discount (at 50%)" when the status is DISQUALIFIED, since they can no longer earn any more.
   *
   * Note that this does not check the `incentivesSchemeEnabled` feature flag; doing so is the responsibility of
   * callers.
   */
  static incentivesSchemeTableArgs(
    details: IncentivesSchemeDetails,
    metadata: IncentivesSchemeMetadata,
  ): Record<string, unknown> | undefined {
    const qualifyingTimeWorked = Temporal.Duration.from(details.qualifyingTimeWorked)
    const qualifyingThreshold = Temporal.Duration.from(details.qualifyingThreshold)

    // TODO: Should the API split DISQUALIFIED into "non-compliance before qualifying" and "non-compliance whilst
    // earning" cases instead of us working it out?
    const reachedQualifyingThreshold = Temporal.Duration.compare(qualifyingTimeWorked, qualifyingThreshold) >= 0

    type Row =
      | 'currentDiscount'
      | 'projectedDiscount'
      | 'qualifyingThreshold'
      | 'qualifyingTimeWorked'
      | 'reachedQualifyingThreshold'
      | 'qualifyingTimeWorkedSinceReachingThreshold'
    const rowsShownForStatus: Record<IncentivesSchemeDetails['status'], Array<Row>> = {
      INELIGIBLE: [],
      ELIGIBLE: ['projectedDiscount', 'qualifyingThreshold', 'qualifyingTimeWorked'],
      QUALIFYING: [
        'currentDiscount',
        'projectedDiscount',
        'qualifyingTimeWorked',
        'qualifyingTimeWorkedSinceReachingThreshold',
      ],
      DISQUALIFIED: [
        'qualifyingTimeWorked',
        'reachedQualifyingThreshold',
        ...(reachedQualifyingThreshold
          ? (['qualifyingTimeWorkedSinceReachingThreshold', 'currentDiscount'] as const)
          : (['qualifyingThreshold'] as const)),
      ],
    }
    const shows = (row: Row) => rowsShownForStatus[details.status].includes(row)

    // TODO: Should the API give us this value instead of us working it out?
    const qualifyingTimeWorkedSinceReachingThreshold = qualifyingTimeWorked.subtract(qualifyingThreshold)
    DateTimeFormats.assertDurationIsHoursAndBelow(qualifyingTimeWorkedSinceReachingThreshold)

    return {
      caption: 'Incentives scheme details',
      captionClasses: 'govuk-table__caption--m',
      firstCellIsHeader: true,
      rows: [
        [
          {
            text: 'Status',
          },
          {
            html: ViewAppointmentsPage.incentivesSchemeStatusTag(details.status),
          },
        ],
        ...(shows('qualifyingTimeWorked')
          ? [
              [
                {
                  text: 'Qualifying time worked',
                },
                {
                  text: DateTimeFormats.isoDurationToHumanReadable(details.qualifyingTimeWorked),
                },
              ],
            ]
          : []),
        ...(shows('qualifyingThreshold')
          ? [
              [
                {
                  text: `Qualifying threshold (${metadata.qualifyingThresholdPercentage})`,
                },
                {
                  text: DateTimeFormats.isoDurationToHumanReadable(details.qualifyingThreshold),
                },
              ],
            ]
          : []),
        ...(shows('reachedQualifyingThreshold')
          ? [
              [
                {
                  text: 'Reached qualifying threshold',
                },
                {
                  text: reachedQualifyingThreshold ? 'Yes' : 'No',
                },
              ],
            ]
          : []),
        ...(shows('qualifyingTimeWorkedSinceReachingThreshold')
          ? [
              [
                {
                  text: 'Qualifying time worked since reaching qualifying threshold',
                },
                {
                  text: DateTimeFormats.durationToHumanReadable(qualifyingTimeWorkedSinceReachingThreshold),
                },
              ],
            ]
          : []),
        ...(shows('currentDiscount')
          ? [
              [
                {
                  text: `${details.status === 'DISQUALIFIED' ? 'Final' : 'Current'} discount (at ${metadata.discountPercentage})`,
                },
                {
                  text: DateTimeFormats.isoDurationToHumanReadable(details.currentDiscount),
                },
              ],
            ]
          : []),
        ...(shows('projectedDiscount')
          ? [
              [
                {
                  text: `Projected discount (at ${metadata.discountPercentage})`,
                },
                {
                  text: DateTimeFormats.isoDurationToHumanReadable(details.projectedDiscount),
                },
              ],
            ]
          : []),
        /*
         * I _think_ these two are redundant on this page, because at least in the example I looked at they match the existing “Hours ordered” and “Hours credited” panels. Awaiting confirmation in https://mojdt.slack.com/archives/C09A39RB3BN/p1796117896093479?thread_ts=1796065459.600199&cid=C09A39RB3BN
        [
          {
            text: 'Total requirement',
          },
          {
            text: DateTimeFormats.isoDurationToHumanReadable(details.totalRequirement),
          },
        ],
        [
          {
            text: 'Total time worked',
          },
          {
            text: DateTimeFormats.isoDurationToHumanReadable(details.totalTimeWorked),
          },
        ],
        */
        /*
         * Incorporated into the current & projected discount rows
        [
          {
            text: 'Discount percentage',
          },
          {
            text: metadata.discountPercentage,
          },
        ],
        */
        /*
        * I don't know if this is useful information to show, let's not for now
        [
          {
            text: 'Maximum discount percentage',
          },
          {
            text: metadata.maximumDiscountPercentage,
          },
        ],
        */
        /*
         * Incorporated into the qualifying threshold row
        [
          {
            text: 'Qualifying threshold percentage',
          },
          {
            text: metadata.qualifyingThresholdPercentage,
          },
        ],
        */
      ],
    }
  }
}
