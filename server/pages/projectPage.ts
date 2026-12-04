import { AppointmentSummaryDto, ProjectDto } from '../@types/shared'
import { GovUkTab, SortDirection } from '../@types/user-defined'
import Offender from '../models/offender'
import paths from '../paths'
import AppointmentUtils from '../utils/appointmentUtils'
import DateTimeFormats from '../utils/dateTimeUtils'
import LocationUtils from '../utils/locationUtils'
import SessionUtils, { AppointmentActionCellParams } from '../utils/sessionUtils'
import { pathWithQuery } from '../utils/utils'
import sortHeader from '../utils/sortHeader'

interface ProjectViewData {
  name: string
  address: string
  primaryContact: {
    name: string
    email: string
    phone: string
  }
}

export const projectAppointmentsSortFields = ['name', 'date']

export type ProjectAppointmentsSortFields = (typeof projectAppointmentsSortFields)[number]

export type ViewProjectAppointmentsNavigationTabValues = {
  name: 'Missing outcomes' | 'Past appointments'
  path: 'missing-outcomes' | 'past'
}

export const ViewProjectAppointmentsNavigationTabs = {
  missingOutcomes: {
    name: 'Missing outcomes',
    path: 'missing-outcomes',
  },
  past: {
    name: 'Past appointments',
    path: 'past',
  },
} as const satisfies Record<string, ViewProjectAppointmentsNavigationTabValues>

export default class ProjectPage {
  static defaultSection = ViewProjectAppointmentsNavigationTabs.missingOutcomes.path

  static appointmentList(
    appointments: Array<AppointmentSummaryDto>,
    projectCode: string,
    query: AppointmentActionCellParams['query'],
  ) {
    return appointments.map(appointment => {
      const offender = new Offender(appointment.offender)
      const remainingMinutes = AppointmentUtils.minutesRemainingOnRequirement(appointment)
      const formattedDate = DateTimeFormats.isoDateToUIDate(appointment.date)
      return [
        { html: offender.getTableHtml(appointment, query.originalPath) },
        {
          text: formattedDate,
          attributes: {
            'data-sort-value': DateTimeFormats.isoToMilliseconds(appointment.date),
          },
        },
        {
          html: AppointmentUtils.buildTime(appointment),
          classes: 'cpb-td-white-space-nowrap',
        },
        { text: DateTimeFormats.totalMinutesToHumanReadableHoursAndMinutes(remainingMinutes) },
        // strictNullChecks-todo -- From initial strictNullChecks audit
        { html: AppointmentUtils.getStatusTag(appointment.contactOutcome) },
        SessionUtils.getAppointmentActionCell({
          appointmentId: appointment.id,
          projectCode,
          offender,
          query,
          hiddenText: `for ${offender.name} on ${formattedDate}`,
        }),
      ]
    })
  }

  static projectDetails(project: ProjectDto): ProjectViewData {
    return {
      name: project.projectName,
      address: LocationUtils.locationToString(project.location, { withLineBreaks: false }),
      primaryContact: {
        // strictNullChecks-todo -- From initial strictNullChecks audit
        name: project.beneficiaryDetails.contactName,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        email: project.beneficiaryDetails.emailAddress,
        // strictNullChecks-todo -- From initial strictNullChecks audit
        phone: project.beneficiaryDetails.telephoneNumber,
      },
    }
  }

  static buildNavigation(
    appointmentSection: string,
    missingCount: number,
    pathData: { projectCode: string; query: Record<string, string> },
  ): GovUkTab[] {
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

    return Object.values(ViewProjectAppointmentsNavigationTabs).map(tab => {
      const path = paths.projects.showTab({ projectCode: pathData.projectCode, appointmentSection: tab.path })
      const { page, ...queryParams } = pathData.query
      return {
        html: tab.path === 'missing-outcomes' ? badge`${tab.name} ${missingCount}` : tab.name,
        href: pathWithQuery(path, queryParams),
        active: appointmentSection === tab.path,
      }
    })
  }

  static tableHeaders(
    sortBy: ProjectAppointmentsSortFields | ProjectAppointmentsSortFields[],
    sortDirection: SortDirection,
    hrefPrefix: string,
  ) {
    return [
      sortHeader<ProjectAppointmentsSortFields>('Name', 'name', sortBy, sortDirection, hrefPrefix, 'search-results'),
      sortHeader<ProjectAppointmentsSortFields>('Date', 'date', sortBy, sortDirection, hrefPrefix, 'search-results'),
      { text: 'Time' },
      { text: 'Remaining hours' },
      { text: 'Attendance' },
      { text: 'Action' },
    ]
  }
}
