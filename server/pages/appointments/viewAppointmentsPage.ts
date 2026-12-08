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
import DateTimeFormats, { HoursAndBelowDuration } from '../../utils/dateTimeUtils'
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

/**
 * Describes the contents of the "Incentives Scheme details" table.
 */
interface IncentivesSchemePresenter {
  status: { label: string; colour: GovUkStatusTagColour }
  /** The rows to show after the status row, in display order. */
  rows: Array<{ label: string; value: string }>
}

/**
 * Indicates an Incentives Scheme data point that the requirements say we should have, but which the API doesn't expose.
 */
const DATA_NOT_AVAILABLE: unique symbol = Symbol('DATA_NOT_AVAILABLE')

/**
 * The Incentives Scheme data as our business and product colleagues think about it: a set of data points that exist
 * independently of each other, grouped by the epic that introduces them. Based on the epics under
 * https://dsdmoj.atlassian.net/wiki/spaces/CP1/folder/6376488976.
 *
 * The Incentives Scheme API isn't structured around these data points (for example, it potentially collapses several
 * of them into a single `status`), so `incentivesSchemeDataPoints` is responsible for interpreting the API response.
 */
interface IncentivesSchemeDataPoints {
  /** https://dsdmoj.atlassian.net/wiki/spaces/CP1/pages/6375964711/Determine+Incentives+Scheme+eligibility */
  eligibility: {
    unpaidWorkRequirementEligibility: 'IN_SCOPE' | 'OUT_OF_SCOPE'
  }

  /** https://dsdmoj.atlassian.net/wiki/spaces/CP1/pages/6378979332/Calculate+Incentives+Scheme+parameters */
  parameters: {
    sentencedHoursInScope: typeof DATA_NOT_AVAILABLE
    qualificationPoint: HoursAndBelowDuration
    maximumCredits: typeof DATA_NOT_AVAILABLE
  }

  /** https://dsdmoj.atlassian.net/wiki/spaces/CP1/pages/6379110401/Assess+Incentives+Scheme+compliance */
  compliance: {
    compliancePosition: 'COMPLIANT' | 'NON_COMPLIANT'
  }

  /** https://dsdmoj.atlassian.net/wiki/spaces/CP1/pages/6382060074/Track+qualification+progress */
  qualificationProgress: {
    cumulativeQualifyingHours: HoursAndBelowDuration
    reachedQualificationPoint: boolean
  }

  /** https://dsdmoj.atlassian.net/wiki/spaces/CP1/pages/6382125516/Calculate+and+credit+Incentives+discounts */
  discounts: {
    discountEarnedPerActivity: typeof DATA_NOT_AVAILABLE
    cumulativeDiscountsEarned: HoursAndBelowDuration
  }
}

/**
 * A section of the Incentives Scheme display: a heading followed by a summary list.
 */
interface IncentivesSchemeSection {
  heading: string
  summaryListArgs: Record<string, unknown>
}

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

  /**
   * Converts the Incentives Scheme details and metadata into a presenter describing what should be shown in the
   * "Incentives Scheme details" table.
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
   */
  private static incentivesSchemePresenter(
    details: IncentivesSchemeDetails,
    metadata: IncentivesSchemeMetadata,
  ): IncentivesSchemePresenter {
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
    const statuses: Record<IncentivesSchemeDetails['status'], IncentivesSchemePresenter['status']> = {
      INELIGIBLE: { label: 'Ineligible', colour: 'grey' },
      ELIGIBLE: { label: 'Completing qualifying hours', colour: 'yellow' },
      QUALIFYING: { label: 'Earning discount', colour: 'green' },
      DISQUALIFIED: { label: 'Non-compliant', colour: 'red' },
    }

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

    const rows: IncentivesSchemePresenter['rows'] = [
      ...(shows('qualifyingTimeWorked')
        ? [
            {
              label: 'Qualifying time worked',
              value: DateTimeFormats.isoDurationToHumanReadable(details.qualifyingTimeWorked),
            },
          ]
        : []),
      ...(shows('qualifyingThreshold')
        ? [
            {
              label: `Qualifying threshold (${metadata.qualifyingThresholdPercentage})`,
              value: DateTimeFormats.isoDurationToHumanReadable(details.qualifyingThreshold),
            },
          ]
        : []),
      ...(shows('reachedQualifyingThreshold')
        ? [{ label: 'Reached qualifying threshold', value: reachedQualifyingThreshold ? 'Yes' : 'No' }]
        : []),
      ...(shows('qualifyingTimeWorkedSinceReachingThreshold')
        ? [
            {
              label: 'Qualifying time worked since reaching qualifying threshold',
              value: DateTimeFormats.durationToHumanReadable(qualifyingTimeWorkedSinceReachingThreshold),
            },
          ]
        : []),
      ...(shows('currentDiscount')
        ? [
            {
              label: `${details.status === 'DISQUALIFIED' ? 'Final' : 'Current'} discount (at ${metadata.discountPercentage})`,
              value: DateTimeFormats.isoDurationToHumanReadable(details.currentDiscount),
            },
          ]
        : []),
      ...(shows('projectedDiscount')
        ? [
            {
              label: `Projected discount (at ${metadata.discountPercentage})`,
              value: DateTimeFormats.isoDurationToHumanReadable(details.projectedDiscount),
            },
          ]
        : []),
      /*
       * I _think_ these two are redundant on this page, because at least in the example I looked at they match the existing “Hours ordered” and “Hours credited” panels. Awaiting confirmation in https://mojdt.slack.com/archives/C09A39RB3BN/p1796117896093479?thread_ts=1796065459.600199&cid=C09A39RB3BN
      { label: 'Total requirement', value: DateTimeFormats.isoDurationToHumanReadable(details.totalRequirement) },
      { label: 'Total time worked', value: DateTimeFormats.isoDurationToHumanReadable(details.totalTimeWorked) },
      */
      /*
       * Incorporated into the current & projected discount rows
      { label: 'Discount percentage', value: metadata.discountPercentage },
      */
      /*
       * I don't know if this is useful information to show, let's not for now
      { label: 'Maximum discount percentage', value: metadata.maximumDiscountPercentage },
      */
      /*
       * Incorporated into the qualifying threshold row
      { label: 'Qualifying threshold percentage', value: metadata.qualifyingThresholdPercentage },
      */
    ]

    return { status: statuses[details.status], rows }
  }

  /**
   * The arguments to pass to the govukSummaryList Nunjucks macro for the consolidated Incentives Scheme details summary
   * list.
   *
   * Note that this does not check the `incentivesSchemeEnabled` feature flag; doing so is the responsibility of
   * callers.
   */
  static incentivesSchemeConsolidatedSummaryListArgs(
    details: IncentivesSchemeDetails,
    metadata: IncentivesSchemeMetadata,
  ): Record<string, unknown> {
    const presenter = ViewAppointmentsPage.incentivesSchemePresenter(details, metadata)

    return {
      rows: [
        {
          key: { text: 'Status' },
          // "Completing qualifying hours" wraps so unset the max width (let's wait for actual designs on this)
          value: { html: HtmlUtils.getStatusTag(presenter.status.label, presenter.status.colour, true) },
        },
        ...presenter.rows.map(({ label, value }) => ({ key: { text: label }, value: { text: value } })),
      ],
    }
  }

  private static incentivesSchemeDataPoints(details: IncentivesSchemeDetails): IncentivesSchemeDataPoints {
    const parseDuration = (isoDuration: string): HoursAndBelowDuration => {
      const duration = Temporal.Duration.from(isoDuration)
      DateTimeFormats.assertDurationIsHoursAndBelow(duration)
      return duration
    }

    const qualifyingTimeWorked = parseDuration(details.qualifyingTimeWorked)
    const qualifyingThreshold = parseDuration(details.qualifyingThreshold)

    return {
      eligibility: {
        // TODO: Confirm that we're interpreting the API correctly here, i.e. that INELIGIBLE is the only status in which
        // the requirement is out of scope, and that other statuses aren't hiding scenarios in which it's out of scope
        // (e.g. if the person on probation becomes non-compliant).
        unpaidWorkRequirementEligibility: details.status === 'INELIGIBLE' ? 'OUT_OF_SCOPE' : 'IN_SCOPE',
      },

      parameters: {
        // TODO: The API doesn't give us this. The closest thing is `totalRequirement`, but some hours might be
        // ineligible for the Incentives Scheme despite the requirement as a whole being eligible (e.g. someone
        // transferring in from another country, or someone who had a non-compliance before the Incentives Scheme's
        // launch date). See
        // https://mojdt.slack.com/archives/C0B95S9M96Y/p1796032678140529?thread_ts=1795714512.316469&cid=C0B95S9M96Y
        sentencedHoursInScope: DATA_NOT_AVAILABLE,
        qualificationPoint: qualifyingThreshold,
        // TODO: The API doesn't give us this. `projectedDiscount` is only the maximum discount for the ELIGIBLE and
        // QUALIFYING statuses; for DISQUALIFIED it's the current discount, and for INELIGIBLE it's zero (see
        // `IncentivesSchemeDiscountService.getProjectedDiscount` in the API).
        maximumCredits: DATA_NOT_AVAILABLE,
      },

      compliance: {
        compliancePosition: details.status === 'DISQUALIFIED' ? 'NON_COMPLIANT' : 'COMPLIANT',
      },

      qualificationProgress: {
        cumulativeQualifyingHours: qualifyingTimeWorked,
        // TODO: Should the API give us this value instead of us working it out?
        reachedQualificationPoint: Temporal.Duration.compare(qualifyingTimeWorked, qualifyingThreshold) >= 0,
      },

      discounts: {
        // TODO: The API doesn't give us this.
        discountEarnedPerActivity: DATA_NOT_AVAILABLE,
        cumulativeDiscountsEarned: parseDuration(details.currentDiscount),
      },
    }
  }

  /**
   * The Incentives Scheme sections, one per epic, each with a heading and the arguments to pass to the govukSummaryList
   * Nunjucks macro for its summary list.
   *
   * Note that this does not check the `incentivesSchemeEnabled` feature flag; doing so is the responsibility of
   * callers.
   */
  static incentivesSchemeSections(details: IncentivesSchemeDetails): Array<IncentivesSchemeSection> {
    const { eligibility, parameters, compliance, qualificationProgress, discounts } =
      ViewAppointmentsPage.incentivesSchemeDataPoints(details)

    type Value = { text: string } | { html: string }
    const section = (heading: string, rows: Array<[string, Value]>): IncentivesSchemeSection => ({
      heading,
      summaryListArgs: { rows: rows.map(([label, value]) => ({ key: { text: label }, value })) },
    })
    // Some of the labels are long enough to wrap, so unset the max width (let's wait for actual designs on this)
    const tag = (label: string, colour: GovUkStatusTagColour): Value => ({
      html: HtmlUtils.getStatusTag(label, colour, true),
    })
    const duration = (value: HoursAndBelowDuration): Value => ({ text: DateTimeFormats.durationToHumanReadable(value) })
    const notAvailable: Value = { text: 'Data not available' }

    return [
      section('Incentives Scheme eligibility', [
        [
          'Unpaid work requirement eligibility',
          eligibility.unpaidWorkRequirementEligibility === 'IN_SCOPE'
            ? tag('In scope', 'green')
            : tag('Out of scope', 'grey'),
        ],
      ]),
      section('Incentives Scheme parameters', [
        ['Sentenced hours in scope of Incentives Scheme', notAvailable],
        ['Incentives Scheme qualification point', duration(parameters.qualificationPoint)],
        ['Maximum Incentives Scheme credits', notAvailable],
      ]),
      section('Incentives Scheme compliance', [
        [
          'Incentives Scheme compliance position',
          compliance.compliancePosition === 'COMPLIANT' ? tag('Compliant', 'green') : tag('Non-compliant', 'red'),
        ],
      ]),
      section('Incentives Scheme qualification progress', [
        ['Cumulative qualifying hours', duration(qualificationProgress.cumulativeQualifyingHours)],
        [
          'Qualification status',
          qualificationProgress.reachedQualificationPoint
            ? tag('Reached qualification point', 'green')
            : tag('Not reached qualification point', 'grey'),
        ],
      ]),
      section('Incentives Scheme discounts', [
        ['Discount earned per activity', notAvailable],
        ['Cumulative total of discounts earned', duration(discounts.cumulativeDiscountsEarned)],
      ]),
    ]
  }
}
