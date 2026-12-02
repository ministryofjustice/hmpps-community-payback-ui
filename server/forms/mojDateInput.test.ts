import InvalidDateStringError from '../errors/invalidDateStringError'
import MojDateInput from './mojDateInput'

describe('MojDateInput', () => {
  describe('parse', () => {
    it('returns required message when blank', () => {
      const result = MojDateInput.parse('')

      expect(result).toEqual({ success: false, error: { text: 'Enter or select a date' } })
    })

    it('returns invalid message when value cannot be parsed as a date', () => {
      const result = MojDateInput.parse('31/6/2026')

      expect(result).toEqual({
        success: false,
        error: { text: `Enter a real date in the correct format. For example, 17/5/2024` },
      })
    })

    it('supports a custom label', () => {
      const result = MojDateInput.parse('', 'Session date')

      expect(result).toEqual({ success: false, error: { text: 'Enter or select a Session date' } })
    })

    it.each([
      ['7/5/2026', '2026-05-07'],
      ['07/05/2026', '2026-05-07'],
      ['29/2/2024', '2024-02-29'],
    ])('returns the ISO date for valid input %s', (value, expected) => {
      expect(MojDateInput.parse(value)).toEqual({ success: true, data: { isoDate: expected } })
    })

    it.each(['', undefined, '2026-05-07', '7-5-2026', '7/5/26', '31/02/2026', '29/2/2025'])(
      'returns an error for invalid input %s',
      value => {
        expect(MojDateInput.parse(value).success).toBe(false)
      },
    )
  })

  describe('validate', () => {
    it('returns undefined for a valid date', () => {
      const result = MojDateInput.validate('7/5/2026')

      expect(result).toBeUndefined()
    })

    it('returns required message when blank', () => {
      const result = MojDateInput.validate('')

      expect(result).toEqual({ text: 'Enter or select a date' })
    })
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
