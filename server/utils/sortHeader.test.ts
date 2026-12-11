import sortHeader from './sortHeader'
import * as sortArrow from './sortArrow'
import { createQueryString } from './utils'

type SortHeaders = 'myField' | 'otherField'

const svgPointsUp = '<svg up>'
const svgPointsDown = '<svg down>'
const svgBoth = '<svg both>'

jest.spyOn(sortArrow, 'default').mockImplementation(direction => {
  switch (direction) {
    case 'ascending':
      return svgPointsUp
    case 'descending':
      return svgPointsDown
    default:
      return svgBoth
  }
})

describe('sortHeader', () => {
  const hrefPrefix = 'http://localhost/example?'

  it("should return a header when the current view is not sorted by the header's field", () => {
    expect(sortHeader<SortHeaders>('Some text', 'myField', 'otherField', 'asc', hrefPrefix)).toEqual({
      html: `<a class="moj-sortable-table__button" role="button" data-module="govuk-button" href="${hrefPrefix}${createQueryString({ sortBy: 'myField' })}">Some text ${svgBoth}</a>`,
      attributes: {
        'aria-sort': 'none',
        'data-cy-sort-field': 'myField',
      },
    })
  })

  it("should return a header when the current view is sorted in ascending order by the header's field", () => {
    expect(sortHeader<SortHeaders>('Some text', 'myField', 'myField', 'asc', hrefPrefix)).toEqual({
      html: `<a class="moj-sortable-table__button" role="button" data-module="govuk-button" href="${hrefPrefix}${createQueryString(
        {
          sortBy: 'myField',
          sortDirection: 'desc',
        },
      )}">Some text ${svgPointsUp}</a>`,
      attributes: {
        'aria-sort': 'ascending',
        'data-cy-sort-field': 'myField',
      },
    })
  })

  it("should return a header when the current view is sorted in descending order by the header's field", () => {
    expect(sortHeader<SortHeaders>('Some text', 'myField', 'myField', 'desc', hrefPrefix)).toEqual({
      html: `<a class="moj-sortable-table__button" role="button" data-module="govuk-button" href="${hrefPrefix}${createQueryString(
        {
          sortBy: 'myField',
          sortDirection: 'asc',
        },
      )}">Some text ${svgPointsDown}</a>`,
      attributes: {
        'aria-sort': 'descending',
        'data-cy-sort-field': 'myField',
      },
    })
  })

  it('should return a header when the target has multiple sort fields', () => {
    expect(
      sortHeader<SortHeaders>('Some text', ['myField', 'otherField'], ['myField', 'otherField'], 'asc', hrefPrefix),
    ).toEqual({
      html: `<a class="moj-sortable-table__button" role="button" data-module="govuk-button" href="${hrefPrefix}${createQueryString(
        {
          sortBy: ['myField', 'otherField'],
          sortDirection: 'desc',
        },
      )}">Some text ${svgPointsUp}</a>`,
      attributes: {
        'aria-sort': 'ascending',
        'data-cy-sort-field': ['myField', 'otherField'],
      },
    })
  })

  it('should override and replace the existing parameters in the hrefPrefix', () => {
    const prefixWithParams = `${hrefPrefix}page=2&sortBy=otherField&sortDirection=asc`
    expect(sortHeader<SortHeaders>('Some text', 'myField', 'myField', 'desc', prefixWithParams)).toEqual({
      html: `<a class="moj-sortable-table__button" role="button" data-module="govuk-button" href="${hrefPrefix}${createQueryString(
        {
          page: '2',
          sortBy: 'myField',
          sortDirection: 'asc',
        },
      )}">Some text ${svgPointsDown}</a>`,
      attributes: {
        'aria-sort': 'descending',
        'data-cy-sort-field': 'myField',
      },
    })
  })
  it('should append a table locator to the href', () => {
    expect(sortHeader<SortHeaders>('Some text', 'myField', 'otherField', 'asc', hrefPrefix, 'my-table')).toEqual({
      html: `<a class="moj-sortable-table__button" role="button" data-module="govuk-button" href="${hrefPrefix}${createQueryString({ sortBy: 'myField' })}#my-table">Some text ${svgBoth}</a>`,
      attributes: {
        'aria-sort': 'none',
        'data-cy-sort-field': 'myField',
      },
    })
  })
})
