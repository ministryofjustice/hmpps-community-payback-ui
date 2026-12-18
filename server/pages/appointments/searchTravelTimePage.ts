import { AppointmentSummaryDto, PagedModelAppointmentTaskSummaryDto } from '../../@types/shared'
import {
  SortDirection,
  TableCell,
  TravelTimeSortField,
  ValidatedDataOrValidationErrors,
} from '../../@types/user-defined'
import Offender from '../../models/offender'
import paths from '../../paths'
import DateTimeFormats from '../../utils/dateTimeUtils'
import HtmlUtils from '../../utils/htmlUtils'
import PageWithValidatedData from '../pageWithValidatedData'
import sortHeader from '../../utils/sortHeader'
import { pathWithQuery } from '../../utils/utils'

export type SearchTravelTimePageInput = {
  provider?: string
}

export default class SearchTravelTimePage extends PageWithValidatedData<
  SearchTravelTimePageInput,
  { provider: string }
> {
  protected validateImpl(
    query: SearchTravelTimePageInput,
  ): ValidatedDataOrValidationErrors<SearchTravelTimePageInput, { provider: string }> {
    if (!query.provider) {
      return { hasErrors: true, errors: { provider: { text: 'Choose a region' } } }
    }

    return { hasErrors: false, data: { provider: query.provider } }
  }

  static tableHeaders(
    sortBy: TravelTimeSortField | TravelTimeSortField[],
    sortDirection: SortDirection,
    hrefPrefix: string,
  ): Array<TableCell> {
    return [
      { text: 'Name' },
      sortHeader<TravelTimeSortField>('Date', 'appointment.date', sortBy, sortDirection, hrefPrefix, 'search-results'),
      { text: 'Appointment type' },
      {
        text: 'Action',
      },
    ]
  }

  static getRows(tasks: PagedModelAppointmentTaskSummaryDto, originalSearch: SearchTravelTimePageInput) {
    return tasks.content.map(row => {
      const offender = new Offender(row.offender)
      // strictNullChecks-todo -- From initial strictNullChecks audit
      const formattedDate = DateTimeFormats.isoDateToUIDate(row.date)

      const hiddenText = HtmlUtils.getHiddenText(
        HtmlUtils.escape(` ${offender.getNameFormattedWithLastNameFirst()} on ${formattedDate}`),
      )

      const link = offender.isLimited
        ? ''
        : HtmlUtils.getAnchor(
            `Update${hiddenText}`,
            pathWithQuery(
              paths.appointments.travelTime.update({
                appointmentId: row.deliusAppointmentId.toString(),
                projectCode: row.projectCode,
                taskId: row.taskId,
              }),
              originalSearch,
            ),
          )

      const appointment = {
        projectCode: row.projectCode,
        id: row.deliusAppointmentId,
      } as AppointmentSummaryDto

      return [
        {
          html: offender.getTableHtml(
            appointment,
            pathWithQuery(paths.appointments.travelTime.filter({}), originalSearch),
          ),
        },
        { text: formattedDate },
        { text: row.projectTypeName },
        { html: link },
      ]
    })
  }
}
