import { CourseCompletionSortField } from '../@types/user-defined'
import paths from '../paths'
import courseCompletionFactory from '../testutils/factories/courseCompletionFactory'
import DateTimeFormats from '../utils/dateTimeUtils'
import HtmlUtils from '../utils/htmlUtils'
import sortHeader from '../utils/sortHeader'
import { pathWithQuery } from '../utils/utils'
import CourseCompletionIndexPage, { CourseCompletionPageInput } from './courseCompletionIndexPage'

describe('CourseCompletionIndexPage', () => {
  describe('validate', () => {
    it('returns an error if the provider is not selected', () => {
      const page = new CourseCompletionIndexPage({} as CourseCompletionPageInput)

      expect(page.validate()).toEqual({
        hasErrors: true,
        errors: { provider: { text: 'Select a region' } },
      })
    })

    it('returns the provider if it is selected', () => {
      const page = new CourseCompletionIndexPage({ provider: 'N56' })

      expect(page.validate()).toEqual({ hasErrors: false, data: { provider: 'N56' } })
    })
  })

  describe('courseCompletionTableHeaders', () => {
    it('returns table headers with sorting', () => {
      const page = new CourseCompletionIndexPage({
        'startDate-day': '11',
        'startDate-month': '03',
        'startDate-year': '2025',
        'endDate-day': '13',
        'endDate-month': '03',
        'endDate-year': '2025',
      } as CourseCompletionPageInput)

      expect(page.courseCompletionTableHeaders(['lastName', 'firstName'], 'asc', '/test')).toEqual([
        sortHeader<CourseCompletionSortField>(
          'Name',
          ['lastName', 'firstName'],
          ['lastName', 'firstName'],
          'asc',
          '/test',
          'search-results',
        ),
        sortHeader<CourseCompletionSortField>(
          'Course name',
          'courseName',
          ['lastName', 'firstName'],
          'asc',
          '/test',
          'search-results',
        ),
        sortHeader<CourseCompletionSortField>(
          'Date completed',
          'completionDateTime',
          'lastName',
          'asc',
          '/test',
          'search-results',
        ),
        sortHeader<CourseCompletionSortField>(
          'Course status',
          'status',
          ['lastName', 'firstName'],
          'asc',
          '/test',
          'search-results',
        ),
        {
          text: 'Action',
        },
      ])
    })
  })

  describe('courseCompletionTableRows', () => {
    const fakeFormattedDate = '20 January 2026'
    const fakeLink = '<a>link</a>'
    const mockHiddenText = '<span></span>'
    const mockStatus = '<strong>Fail</strong>'

    beforeEach(() => {
      jest.resetAllMocks()
      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(fakeFormattedDate)
      jest.spyOn(HtmlUtils, 'getAnchor').mockReturnValue(fakeLink)
      jest.spyOn(HtmlUtils, 'getHiddenText').mockReturnValue(mockHiddenText)
      jest.spyOn(HtmlUtils, 'getStatusTag').mockReturnValue(mockStatus)
      jest.spyOn(paths.courseCompletions, 'show')
    })

    it('returns course completion results formatted into expected table rows', () => {
      const query = {
        pdu: '1',
        provider: '2',
      }
      const page = new CourseCompletionIndexPage(query)

      const courseCompletion = courseCompletionFactory.build()
      const courseCompletions = [courseCompletion]

      const result = page.courseCompletionTableRows(courseCompletions)
      expect(HtmlUtils.getAnchor).toHaveBeenCalledWith(
        `Process ${mockHiddenText}`,
        pathWithQuery(paths.courseCompletions.show({ id: courseCompletion.id }), query),
      )

      expect(result).toEqual([
        [
          { text: `${courseCompletion.lastName}, ${courseCompletion.firstName}` },
          { text: courseCompletion.courseName },
          { text: fakeFormattedDate },
          { html: mockStatus },
          { html: fakeLink },
        ],
      ])
    })
  })
})
