import DateTimeFormats from '../../utils/dateTimeUtils'
import { ViewAppointmentsPage } from './viewAppointmentsPage'
import appointmentSummaryFactory from '../../testutils/factories/appointmentSummaryFactory'
import HtmlUtils from '../../utils/htmlUtils'
import { AdjustmentsSortField, AppointmentsSortField, SortDirection, TableCell } from '../../@types/user-defined'
import sortHeader from '../../utils/sortHeader'
import paths from '../../paths'
import * as Utils from '../../utils/utils'
import config from '../../config'
import adjustmentFactory from '../../testutils/factories/adjustmentFactory'
import incentivesSchemeDetailsFactory from '../../testutils/factories/incentivesSchemeDetailsFactory'
import incentivesSchemeMetadataFactory from '../../testutils/factories/incentivesSchemeMetadataFactory'

jest.mock('../../utils/sortHeader')
const sortHeaderMock = sortHeader as jest.MockedFunction<typeof sortHeader>

describe('ViewAppointmentsPage', () => {
  beforeEach(() => {
    jest.resetAllMocks()
    jest.restoreAllMocks()
  })

  describe('pageTitle', () => {
    it.each([
      ['upcoming', 'Upcoming appointments'],
      ['missing-outcomes', 'Missing outcomes'],
      ['past', 'Past appointments'],
      ['adjustments', 'Adjustments'],
    ] as const)('returns the title for the %s section', (appointmentSection, expectedTitle) => {
      expect(ViewAppointmentsPage.pageTitle(appointmentSection)).toEqual(expectedTitle)
    })
  })

  describe('buildAppointmentList', () => {
    it('returns the correct rows', () => {
      const appointments = appointmentSummaryFactory.buildList(5)

      const date = '1 Apr 2026'
      const milliDate = +new Date()
      const time = '09:00'
      const tag = '<span>tag</span>'
      const anchor = '<a>link</a>'
      const originalPath = '/some-path'
      const encodedPath = '/path?originalPath=some-path'
      const hiddenLinkText = 'hidden'

      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(date)
      jest.spyOn(DateTimeFormats, 'isoToMilliseconds').mockReturnValue(milliDate)
      jest.spyOn(DateTimeFormats, 'stripTime').mockReturnValue(time)
      jest.spyOn(HtmlUtils, 'getStatusTag').mockReturnValue(tag)
      jest.spyOn(HtmlUtils, 'getAnchor').mockReturnValue(anchor)
      jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue(encodedPath)
      jest.spyOn(HtmlUtils, 'getHiddenText').mockReturnValue(hiddenLinkText)

      const result = ViewAppointmentsPage.buildAppointmentList(appointments, originalPath)

      expect(result).toEqual(
        appointments.map(appointment => {
          return [
            {
              text: date,
              attributes: {
                'data-sort-value': milliDate,
              },
            },
            {
              text: appointment.projectName,
            },
            {
              text: appointment.projectTypeName,
            },
            {
              html: `${time} - ${time}`,
              classes: 'cpb-td-white-space-nowrap',
            },
            {
              html: tag,
            },
            {
              html: anchor,
            },
          ]
        }),
      )
      expect(Utils.pathWithOriginalPath).toHaveBeenCalledWith(
        paths.appointments.update({
          projectCode: appointments[0].projectCode,
          appointmentId: appointments[0].id.toString(),
          page: 'appointment-details',
        }),
        originalPath,
      )
      expect(HtmlUtils.getAnchor).toHaveBeenCalledWith(`View appointment${hiddenLinkText}`, encodedPath)
      appointments.forEach(appointment =>
        expect(HtmlUtils.getHiddenText).toHaveBeenCalledWith(` ${appointment.projectName} on ${date}`),
      )
    })
  })

  describe('buildAdjustmentList', () => {
    const crn = 'X123456'
    const deliusEventNumber = '1'

    it('returns the correct rows', () => {
      const adjustments = adjustmentFactory.buildList(5)

      const date = '1 Apr 2026'
      const milliDate = +new Date()
      const adjustmentTime = '1 hour 30 minutes'
      const anchor = '<a>Delete</a>'
      const originalPath = '/some-path'
      const encodedPath = '/path?originalPath=some-path'
      const hiddenText = 'hidden text'

      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(date)
      jest.spyOn(DateTimeFormats, 'isoToMilliseconds').mockReturnValue(milliDate)
      jest.spyOn(HtmlUtils, 'getAnchor').mockReturnValue(anchor)
      jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue(encodedPath)
      jest.spyOn(HtmlUtils, 'getHiddenText').mockReturnValue(hiddenText)

      jest.spyOn(DateTimeFormats, 'formatAdjustmentTime').mockReturnValue(adjustmentTime)

      const result = ViewAppointmentsPage.buildAdjustmentList(adjustments, originalPath, { crn, deliusEventNumber })

      expect(result).toEqual(
        adjustments.map(adjustment => {
          return [
            {
              text: date,
              attributes: {
                'data-sort-value': milliDate,
              },
            },
            {
              text: adjustment.reason,
            },
            {
              text: adjustmentTime,
            },
            {
              html: anchor,
            },
          ]
        }),
      )
      adjustments.forEach(adjustment => {
        expect(Utils.pathWithOriginalPath).toHaveBeenCalledWith(
          // strictNullChecks-todo -- From initial strictNullChecks audit
          paths.people.adjustments.delete({ crn, deliusEventNumber, adjustmentId: adjustment.id }),
          originalPath,
        )
        expect(HtmlUtils.getHiddenText).toHaveBeenCalledWith(
          ` ${adjustmentTime} on ${date} for reason ${adjustment.reason}`,
        )
      })
      expect(HtmlUtils.getAnchor).toHaveBeenCalledWith(`Delete${hiddenText}`, encodedPath)
    })

    it('returns the correct rows when an adjustment is missing an ID and thus must be linked from the Delius adjustment', () => {
      const adjustments = [
        adjustmentFactory.build({
          id: null,
        }),
      ]

      const date = '1 Apr 2026'
      const milliDate = +new Date()
      const adjustmentTime = '1 hour 30 minutes'
      const anchor = '<a>Delete</a>'
      const originalPath = '/some-path'
      const encodedPath = '/path?originalPath=some-path'
      const hiddenText = 'hidden text'

      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(date)
      jest.spyOn(DateTimeFormats, 'isoToMilliseconds').mockReturnValue(milliDate)
      jest.spyOn(HtmlUtils, 'getAnchor').mockReturnValue(anchor)
      jest.spyOn(Utils, 'pathWithOriginalPath').mockReturnValue(encodedPath)
      jest.spyOn(HtmlUtils, 'getHiddenText').mockReturnValue(hiddenText)

      jest.spyOn(DateTimeFormats, 'formatAdjustmentTime').mockReturnValue(adjustmentTime)

      const result = ViewAppointmentsPage.buildAdjustmentList(adjustments, originalPath, { crn, deliusEventNumber })

      expect(result).toEqual(
        adjustments.map(adjustment => {
          return [
            {
              text: date,
              attributes: {
                'data-sort-value': milliDate,
              },
            },
            {
              text: adjustment.reason,
            },
            {
              text: adjustmentTime,
            },
            {
              html: anchor,
            },
          ]
        }),
      )
      adjustments.forEach(adjustment => {
        expect(Utils.pathWithOriginalPath).toHaveBeenCalledWith(
          paths.people.adjustments.linkWithDelius({ crn, deliusEventNumber, deliusId: adjustment.deliusId.toString() }),
          originalPath,
        )
        expect(HtmlUtils.getHiddenText).toHaveBeenCalledWith(
          ` ${adjustmentTime} on ${date} for reason ${adjustment.reason}`,
        )
      })
      expect(HtmlUtils.getAnchor).toHaveBeenCalledWith(`Delete${hiddenText}`, encodedPath)
    })
  })

  describe('buildNavigation', () => {
    it('returns the correct active tab', () => {
      expect(ViewAppointmentsPage.buildNavigation('upcoming', 0)).toEqual([
        { active: true, href: 'upcoming', html: 'Upcoming appointments' },
        { active: false, href: 'missing-outcomes', html: 'Missing outcomes' },
        { active: false, href: 'past', html: 'Past appointments' },
        { active: false, href: 'adjustments', html: 'Adjustments' },
      ])
      expect(ViewAppointmentsPage.buildNavigation('missing-outcomes', 0)).toEqual([
        { active: false, href: 'upcoming', html: 'Upcoming appointments' },
        { active: true, href: 'missing-outcomes', html: 'Missing outcomes' },
        { active: false, href: 'past', html: 'Past appointments' },
        { active: false, href: 'adjustments', html: 'Adjustments' },
      ])
      expect(ViewAppointmentsPage.buildNavigation('past', 0)).toEqual([
        { active: false, href: 'upcoming', html: 'Upcoming appointments' },
        { active: false, href: 'missing-outcomes', html: 'Missing outcomes' },
        { active: true, href: 'past', html: 'Past appointments' },
        { active: false, href: 'adjustments', html: 'Adjustments' },
      ])
      expect(ViewAppointmentsPage.buildNavigation('adjustments', 0)).toEqual([
        { active: false, href: 'upcoming', html: 'Upcoming appointments' },
        { active: false, href: 'missing-outcomes', html: 'Missing outcomes' },
        { active: false, href: 'past', html: 'Past appointments' },
        { active: true, href: 'adjustments', html: 'Adjustments' },
      ])
    })

    it('sets original path on navigation tabs if defined', () => {
      jest.spyOn(Utils, 'pathWithOriginalPath').mockImplementation(path => `${path}?foo=bar`)

      expect(ViewAppointmentsPage.buildNavigation('upcoming', 0, '?foo=bar')).toEqual([
        { active: true, href: 'upcoming?foo=bar', html: 'Upcoming appointments' },
        { active: false, href: 'missing-outcomes?foo=bar', html: 'Missing outcomes' },
        { active: false, href: 'past?foo=bar', html: 'Past appointments' },
        { active: false, href: 'adjustments?foo=bar', html: 'Adjustments' },
      ])

      expect(Utils.pathWithOriginalPath).toHaveBeenNthCalledWith(1, 'upcoming', '?foo=bar')
    })

    it('sets a notification badge on missing outcomes if there are any', () => {
      const badge = `
        <span class="moj-notification-badge">
          <span aria-hidden="true">5</span>
          <span class="govuk-visually-hidden">(5 missing outcomes)</span>
        </span>
      `

      expect(ViewAppointmentsPage.buildNavigation('missing-outcomes', 5)).toEqual([
        { active: false, href: 'upcoming', html: 'Upcoming appointments' },
        { active: true, href: 'missing-outcomes', html: `Missing outcomes${badge}` },
        { active: false, href: 'past', html: 'Past appointments' },
        { active: false, href: 'adjustments', html: 'Adjustments' },
      ])
    })

    it('sets a notification badge on missing outcomes if there are any even with a different active tab', () => {
      const badge = `
        <span class="moj-notification-badge">
          <span aria-hidden="true">5</span>
          <span class="govuk-visually-hidden">(5 missing outcomes)</span>
        </span>
      `

      expect(ViewAppointmentsPage.buildNavigation('upcoming', 5)).toEqual([
        { active: true, href: 'upcoming', html: 'Upcoming appointments' },
        { active: false, href: 'missing-outcomes', html: `Missing outcomes${badge}` },
        { active: false, href: 'past', html: 'Past appointments' },
        { active: false, href: 'adjustments', html: 'Adjustments' },
      ])
    })

    it('sets no notification badge if there are no missing outcomes', () => {
      expect(ViewAppointmentsPage.buildNavigation('missing-outcomes', 0)).toEqual([
        { active: false, href: 'upcoming', html: 'Upcoming appointments' },
        { active: true, href: 'missing-outcomes', html: `Missing outcomes` },
        { active: false, href: 'past', html: 'Past appointments' },
        { active: false, href: 'adjustments', html: 'Adjustments' },
      ])
    })

    describe('when adjustments feature flag is false', () => {
      it('does not show the adjustments tab', () => {
        jest.replaceProperty(config, 'featureFlags', {
          ...config.featureFlags,
          adjustmentsEnabled: false,
        })

        expect(ViewAppointmentsPage.buildNavigation('upcoming', 0)).toEqual([
          { active: true, href: 'upcoming', html: 'Upcoming appointments' },
          { active: false, href: 'missing-outcomes', html: 'Missing outcomes' },
          { active: false, href: 'past', html: 'Past appointments' },
        ])
      })
    })
  })

  describe('tableHeaders', () => {
    const hrefPrefix = 'someHrefPrefix'

    const dateHeader: TableCell = {
      html: '<a>Date</a>',
      attributes: {
        'aria-sort': 'none',
        'data-cy-sort-field': 'date',
      },
    }

    beforeEach(() => {
      jest.resetAllMocks()
      sortHeaderMock.mockReturnValue(dateHeader)
    })

    it('sends the correct table headers', () => {
      // strictNullChecks-todo -- From initial strictNullChecks audit
      const sortBy: AppointmentsSortField | AppointmentsSortField[] = undefined
      // strictNullChecks-todo -- From initial strictNullChecks audit
      const sortDirection: SortDirection = undefined
      expect(ViewAppointmentsPage.tableHeaders(sortBy, sortDirection, hrefPrefix)).toEqual([
        dateHeader,
        { text: 'Project' },
        { text: 'Project type' },
        { text: 'Time' },
        { text: 'Attendance' },
        { text: 'Action' },
      ])
      expect(sortHeaderMock).toHaveBeenCalledWith('Date', 'date', sortBy, sortDirection, hrefPrefix, 'search-results')
    })

    it('sends the correct table headers when given a value for sortBy', () => {
      const sortBy: AppointmentsSortField | AppointmentsSortField[] = 'date'
      // strictNullChecks-todo -- From initial strictNullChecks audit
      const sortDirection: SortDirection = undefined
      expect(ViewAppointmentsPage.tableHeaders(sortBy, sortDirection, hrefPrefix)).toEqual([
        dateHeader,
        { text: 'Project' },
        { text: 'Project type' },
        { text: 'Time' },
        { text: 'Attendance' },
        { text: 'Action' },
      ])
      expect(sortHeaderMock).toHaveBeenCalledWith('Date', 'date', sortBy, sortDirection, hrefPrefix, 'search-results')
    })

    it('sends the correct table headers when given a value for sortDirection', () => {
      const sortBy: AppointmentsSortField | AppointmentsSortField[] = 'date'
      const sortDirection: SortDirection = 'desc'
      expect(ViewAppointmentsPage.tableHeaders(sortBy, sortDirection, hrefPrefix)).toEqual([
        dateHeader,
        { text: 'Project' },
        { text: 'Project type' },
        { text: 'Time' },
        { text: 'Attendance' },
        { text: 'Action' },
      ])
      expect(sortHeaderMock).toHaveBeenCalledWith('Date', 'date', sortBy, sortDirection, hrefPrefix, 'search-results')
    })

    describe('when showing the adjustments tab', () => {
      it('sends the correct table headers', () => {
        jest.resetAllMocks()

        // strictNullChecks-todo -- From initial strictNullChecks audit
        const sortBy: AdjustmentsSortField = undefined
        // strictNullChecks-todo -- From initial strictNullChecks audit
        const sortDirection: SortDirection = undefined

        const getHeader = (name: string): TableCell => {
          return {
            html: `<a>${name}</a>`,
          } as TableCell
        }

        sortHeaderMock.mockImplementation(headerName => {
          return getHeader(headerName)
        })

        expect(ViewAppointmentsPage.tableHeaders(sortBy, sortDirection, hrefPrefix, true)).toEqual([
          getHeader('Date'),
          getHeader('Reason'),
          getHeader('Time adjusted'),
          { text: 'Action' },
        ])
      })

      it('sends the correct table headers when given a value for sortBy and sortDirection', () => {
        jest.resetAllMocks()

        const sortBy: AdjustmentsSortField = 'reason'
        const sortDirection: SortDirection = 'asc'

        const getHeader = (name: string, targetField: string): TableCell => {
          return {
            html: `<a>${name}</a>`,
            attributes: {
              'aria-sort': targetField === sortBy ? sortDirection : 'none',
              'data-cy-sort-field': targetField,
            } as TableCell,
          }
        }

        sortHeaderMock.mockImplementation((headerName, targetField) => {
          return getHeader(headerName, Array.isArray(targetField) ? targetField.join('') : targetField)
        })

        expect(ViewAppointmentsPage.tableHeaders(sortBy, sortDirection, hrefPrefix, true)).toEqual([
          getHeader('Date', 'date'),
          expect.objectContaining({
            attributes: expect.objectContaining({ 'aria-sort': 'asc' }),
          }),
          getHeader('Time adjusted', 'minutes'),
          { text: 'Action' },
        ])
      })
    })
  })

  describe('incentivesSchemeSummaryListArgs', () => {
    it('returns the correct arguments', () => {
      const details = incentivesSchemeDetailsFactory.build({
        currentDiscount: 'PT20M',
        maximumDiscount: 'PT7H30M',
        projectedDiscount: 'PT5H10M',
        qualifyingTimeWorked: 'PT2H3M',
        qualifyingThreshold: 'PT1H',
        totalRequirement: 'PT50H',
        totalTimeWorked: 'PT4H20M',
        status: 'DISQUALIFIED',
      })
      const metadata = incentivesSchemeMetadataFactory.build({
        discountPercentage: '30%',
        maximumDiscountPercentage: '15%',
        qualifyingThresholdPercentage: '50%',
      })

      const expected = {
        rows: [
          {
            key: { text: 'Current discount' },
            value: { text: '20 minutes' },
          },
          {
            key: { text: 'Maximum discount' },
            value: { text: '7 hours 30 minutes' },
          },
          {
            key: { text: 'Projected discount' },
            value: { text: '5 hours 10 minutes' },
          },
          {
            key: { text: 'Qualifying threshold' },
            value: { text: '1 hour' },
          },
          {
            key: { text: 'Qualifying time worked' },
            value: { text: '2 hours 3 minutes' },
          },
          {
            key: { text: 'Status' },
            value: { text: 'DISQUALIFIED' },
          },
          {
            key: { text: 'Total requirement' },
            value: { text: '50 hours' },
          },
          {
            key: { text: 'Total time worked' },
            value: { text: '4 hours 20 minutes' },
          },
          {
            key: { text: 'Discount percentage' },
            value: { text: '30%' },
          },
          {
            key: { text: 'Maximum discount percentage' },
            value: { text: '15%' },
          },
          {
            key: { text: 'Qualifying threshold percentage' },
            value: { text: '50%' },
          },
        ],
      }

      const actual = ViewAppointmentsPage.incentivesSchemeSummaryListArgs(details, metadata)

      expect(actual).toEqual(expected)
    })
  })
})
