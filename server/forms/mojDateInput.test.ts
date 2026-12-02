import InvalidDateStringError from '../errors/invalidDateStringError'
import MojDateInput from './mojDateInput'

describe('MojDateInput', () => {
  describe('validate', () => {
    it('returns required message when blank', () => {
      const result = MojDateInput.validate('')

      expect(result).toEqual({ hasErrors: true, error: { text: 'Enter or select a date' } })
    })

    it('returns invalid message when value cannot be parsed as a date', () => {
      const result = MojDateInput.validate('31/6/2026')

      expect(result).toEqual({
        hasErrors: true,
        error: { text: `Enter a real date in the correct format. For example, 17/5/2024` },
      })
    })

    it('supports a custom label', () => {
      const result = MojDateInput.validate('', 'Session date')

      expect(result).toEqual({ hasErrors: true, error: { text: 'Enter or select a Session date' } })
    })

    it.each([
      ['7/5/2026', '2026-05-07'],
      ['07/05/2026', '2026-05-07'],
      ['29/2/2024', '2024-02-29'],
    ])('returns the ISO date for valid input %s', (value, expected) => {
      expect(MojDateInput.validate(value)).toEqual({ hasErrors: false, data: { date: expected } })
    })

    it.each(['', undefined, '2026-05-07', '7-5-2026', '7/5/26', '31/02/2026', '29/2/2025'])(
      'returns an error for invalid input %s',
      value => {
        expect(MojDateInput.validate(value).hasErrors).toBe(true)
      },
    )
  })

  describe('toIsoDate', () => {
    it('converts d/M/yyyy input to ISO format', () => {
      const result = MojDateInput.toIsoDate('7/5/2026')

      expect(result).toEqual('2026-05-07')
    })

    it('throws for invalid values', () => {
      expect(() => MojDateInput.toIsoDate('31/02/2026')).toThrow(InvalidDateStringError)
    })
  })
})
