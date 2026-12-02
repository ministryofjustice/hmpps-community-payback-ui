import { ParsedQs } from 'qs'
import MojDateInput from '../forms/mojDateInput'
import {
  IsoDate,
  SessionsSortField,
  SortDirection,
  TableCell,
  ValidationErrors,
  ValidatedDataOrValidationErrors,
} from '../@types/user-defined'
import sortHeader from '../utils/sortHeader'

const groupSessionIndexPageInputProperties = ['team', 'provider', 'date']

export type GroupSessionIndexPageInput = { [key in (typeof groupSessionIndexPageInputProperties)[number]]?: string }

interface SearchValues {
  teamCode: string
  startDate: string
  endDate: string
}

export default class GroupSessionIndexPage {
  validate(
    query: GroupSessionIndexPageInput,
  ): ValidatedDataOrValidationErrors<GroupSessionIndexPageInput, { provider: string; team: string; date: IsoDate }> {
    const validationErrors: ValidationErrors<GroupSessionIndexPageInput> = {}

    if (!query.provider) {
      validationErrors.provider = { text: 'Choose a region' }
    }

    if (!query.team) {
      validationErrors.team = { text: 'Choose a team' }
    }

    const dateResult = MojDateInput.validate(query.date)

    if (dateResult.hasErrors === true) {
      validationErrors.date = dateResult.error
    }

    if (query.provider && query.team && dateResult.hasErrors === false) {
      return {
        hasErrors: false,
        data: {
          provider: query.provider,
          team: query.team,
          date: dateResult.data.date,
        },
      }
    }

    return { hasErrors: true, errors: validationErrors }
  }

  items(query: GroupSessionIndexPageInput) {
    return {
      date: query.date,
    }
  }

  searchValues({ team, date }: { team: string; date: IsoDate }): SearchValues {
    return {
      startDate: date,
      endDate: date,
      teamCode: team,
    }
  }

  static tableHeaders(
    sortBy: SessionsSortField | SessionsSortField[],
    sortDirection: SortDirection,
    hrefPrefix: string,
  ): Array<TableCell> {
    return [
      sortHeader<SessionsSortField>('Project', 'projectName', sortBy, sortDirection, hrefPrefix, 'search-results'),
      sortHeader<SessionsSortField>('Date', 'date', sortBy, sortDirection, hrefPrefix, 'search-results'),
      sortHeader<SessionsSortField>('Allocated', 'allocatedCount', sortBy, sortDirection, hrefPrefix, 'search-results'),
      sortHeader<SessionsSortField>('Outcomes', 'outcomeCount', sortBy, sortDirection, hrefPrefix, 'search-results'),
      { text: 'Enforcements' },
    ]
  }

  static objectContainsSearchProperty(queryObject: ParsedQs): boolean {
    return groupSessionIndexPageInputProperties.some(property => queryObject[property] !== undefined)
  }
}
