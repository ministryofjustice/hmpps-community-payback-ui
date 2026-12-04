import { AppointmentSummaryDto, OffenderDto, OffenderFullDto } from '../@types/shared'
import paths from '../paths'
import HtmlUtils from '../utils/htmlUtils'
import { pathWithOriginalPath } from '../utils/utils'

export interface OffenderDetails {
  firstName?: string
  lastName?: string
  crn: string
  dateOfBirth?: string
  description: string
  descriptionWithLastNameFirst?: string
}

export default class Offender {
  readonly name: string

  readonly isLimited: boolean

  readonly crn: string

  readonly details: OffenderDetails

  constructor(offender: OffenderDto) {
    this.isLimited = offender.objectType !== 'Full'
    this.crn = offender.crn
    // strictNullChecks-todo -- From initial strictNullChecks audit
    this.details = this.getOffenderDetails(offender)
    this.name = this.getName()
  }

  private getName(): string {
    if (this.isLimited) {
      return ''
    }

    return `${this.details.firstName} ${this.details.lastName}`
  }

  private getOffenderDetails(offender: OffenderDto) {
    if (this.isLimited) {
      return {
        crn: this.crn,
        description: this.crn,
      }
    }

    const fullOffender = offender as OffenderFullDto

    return {
      crn: this.crn,
      firstName: fullOffender.forename,
      lastName: fullOffender.surname,
      dateOfBirth: fullOffender.dateOfBirth,
      description: `${fullOffender.forename} ${fullOffender.surname} (${fullOffender.crn})`,
      descriptionWithLastNameFirst: `${fullOffender.surname}, ${fullOffender.forename} (${fullOffender.crn})`,
    }
  }

  getTableHtml(
    appointment: AppointmentSummaryDto | Pick<AppointmentSummaryDto, 'projectCode' | 'id'>,
    originalPath: string,
  ): string {
    if (this.isLimited) {
      return this.crn
    }

    const nameAsStrong = HtmlUtils.getElementWithContent(this.getNameFormattedWithLastNameFirst(), 'strong')
    const link = HtmlUtils.getAnchor(nameAsStrong, pathWithOriginalPath(this.viewPath(appointment), originalPath))

    return `${link}<br />${this.crn}`
  }

  getNameFormattedWithLastNameFirst(): string {
    if (this.isLimited) {
      return this.name
    }

    return `${this.details.lastName}, ${this.details.firstName}`
  }

  viewPath(appointment: AppointmentSummaryDto | Pick<AppointmentSummaryDto, 'projectCode' | 'id'>) {
    return paths.people.appointmentsWithoutEvent({
      crn: this.crn,
      projectCode: appointment.projectCode,
      appointmentId: appointment.id.toString(),
    })
  }

  static buildHeading(offenderDto: OffenderDto) {
    const offender = new Offender(offenderDto)
    return {
      title: offender.name,
      caption: offender.crn,
    }
  }
}
