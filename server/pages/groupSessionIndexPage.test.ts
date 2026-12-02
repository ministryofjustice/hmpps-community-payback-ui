import { IsoDate } from '../@types/user-defined'
import MojDateInput from '../forms/mojDateInput'
import GroupSessionIndexPage, { GroupSessionIndexPageInput } from './groupSessionIndexPage'

describe('GroupSessionIndexPage', () => {
  describe('validate', () => {
    it('returns errors when fields are empty', () => {
      const page = new GroupSessionIndexPage()
      jest
        .spyOn(MojDateInput, 'validate')
        .mockReturnValue({ hasErrors: false, data: { date: '2025-11-13' as IsoDate } })

      expect(page.validate({} as GroupSessionIndexPageInput)).toEqual({
        hasErrors: true,
        errors: {
          team: { text: 'Choose a team' },
          provider: { text: 'Choose a region' },
        },
      })
    })

    it('returns date error', () => {
      const dateError = { text: 'Date error' }
      jest.spyOn(MojDateInput, 'validate').mockReturnValue({ hasErrors: true, error: dateError })
      const page = new GroupSessionIndexPage()

      expect(
        page.validate({
          date: '11/13/2025',
          provider: 'x',
          team: 'y',
        } as GroupSessionIndexPageInput),
      ).toEqual({
        hasErrors: true,
        errors: {
          date: dateError,
        },
      })
    })

    it('returns the provider, team and date when valid', () => {
      jest
        .spyOn(MojDateInput, 'validate')
        .mockReturnValue({ hasErrors: false, data: { date: '2024-07-07' as IsoDate } })
      const page = new GroupSessionIndexPage()

      expect(
        page.validate({
          date: '7/7/2024',
          provider: 'x',
          team: 'y',
        } as GroupSessionIndexPageInput),
      ).toEqual({
        hasErrors: false,
        data: { provider: 'x', team: 'y', date: '2024-07-07' },
      })
    })
  })

  describe('items', () => {
    it('returns date value for template', () => {
      const page = new GroupSessionIndexPage()

      expect(
        page.items({
          date: '11/03/2025',
        } as GroupSessionIndexPageInput),
      ).toEqual({
        date: '11/03/2025',
      })
    })
  })

  describe('searchValues', () => {
    it('returns query items formatted for API request with same date for startDate and endDate', () => {
      const page = new GroupSessionIndexPage()

      const result = page.searchValues({ team: 'XR123', date: '2024-07-07' as IsoDate })

      expect(result).toEqual({
        startDate: '2024-07-07',
        projectTypeCode: undefined,
        endDate: '2024-07-07',
        teamCode: 'XR123',
      })
    })
  })

  describe('objectContainsSearchProperty', () => {
    describe('object contains property', () => {
      it.each([
        [{ team: 'TEAM1' }],
        [{ provider: 'PROVIDER1' }],
        [{ date: '01/01/2024' }],
        [{ team: 'TEAM1', provider: 'PROVIDER1', date: '01/01/2024' }],
        [{ team: '' }],
        [{ date: '31/12/2024' }],
      ])('should return true given %s', queryObject => {
        const result = GroupSessionIndexPage.objectContainsSearchProperty(queryObject)
        expect(result).toBe(true)
      })
    })

    describe('object does not contain property', () => {
      it.each([
        [{}],
        [{ other: 'value' }],
        [{ notASearchProperty: 'value', anotherOne: 'test' }],
        [{ team: undefined }],
        [{ provider: undefined, date: undefined }],
      ])('should return false given %s', queryObject => {
        const result = GroupSessionIndexPage.objectContainsSearchProperty(queryObject)
        expect(result).toBe(false)
      })
    })
  })
})
