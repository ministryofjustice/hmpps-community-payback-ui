import { EteCourseCompletionEventDto } from '../@types/shared'
import {
  CourseCompletionSortField,
  SortDirection,
  TableCell,
  ValidatedDataOrValidationErrors,
} from '../@types/user-defined'
import paths from '../paths'
import CourseCompletionUtils from '../utils/courseCompletionUtils'
import DateTimeFormats from '../utils/dateTimeUtils'
import HtmlUtils from '../utils/htmlUtils'
import sortHeader from '../utils/sortHeader'
import { pathWithQuery } from '../utils/utils'

export type CourseCompletionPageInput = {
  provider?: string
  pdu?: string
}

export default class CourseCompletionIndexPage {
  private query: CourseCompletionPageInput

  constructor(query: CourseCompletionPageInput) {
    this.query = query
  }

  validate(): ValidatedDataOrValidationErrors<CourseCompletionPageInput, { provider: string }> {
    if (!this.query.provider) {
      return { hasErrors: true, errors: { provider: { text: 'Select a region' } } }
    }

    return { hasErrors: false, data: { provider: this.query.provider } }
  }

  courseCompletionTableHeaders(
    sortBy: CourseCompletionSortField | CourseCompletionSortField[],
    sortDirection: SortDirection,
    hrefPrefix: string,
  ): Array<TableCell> {
    return [
      sortHeader<CourseCompletionSortField>(
        'Name',
        ['lastName', 'firstName'],
        sortBy,
        sortDirection,
        hrefPrefix,
        'search-results',
      ),
      sortHeader<CourseCompletionSortField>(
        'Course name',
        'courseName',
        sortBy,
        sortDirection,
        hrefPrefix,
        'search-results',
      ),
      sortHeader<CourseCompletionSortField>(
        'Date completed',
        'completionDateTime',
        sortBy,
        sortDirection,
        hrefPrefix,
        'search-results',
      ),
      sortHeader<CourseCompletionSortField>(
        'Course status',
        'status',
        sortBy,
        sortDirection,
        hrefPrefix,
        'search-results',
      ),
      {
        text: 'Action',
      },
    ]
  }

  courseCompletionTableRows(courseCompletions: Array<EteCourseCompletionEventDto>) {
    return courseCompletions.map(courseCompletion => {
      const viewCourseCompletionPath = pathWithQuery(
        paths.courseCompletions.show({ id: courseCompletion.id.toString() }),
        this.query,
      )

      const hiddenText = HtmlUtils.getHiddenText(
        HtmlUtils.escape(
          `${courseCompletion.courseName} for ${courseCompletion.firstName} ${courseCompletion.lastName}`,
        ),
      )
      const actionContent = `Process ${hiddenText}`
      const linkHtml = HtmlUtils.getAnchor(actionContent, viewCourseCompletionPath)

      return [
        { text: `${courseCompletion.lastName}, ${courseCompletion.firstName}` },
        { text: courseCompletion.courseName },
        { text: DateTimeFormats.isoDateToUIDate(courseCompletion.completionDateTime) },
        {
          html: HtmlUtils.getStatusTag(
            CourseCompletionUtils.formattedCourseCompletionLabel(courseCompletion.status),
            courseCompletion.status === 'Passed' ? 'green' : 'red',
          ),
        },
        { html: linkHtml },
      ]
    })
  }
}
