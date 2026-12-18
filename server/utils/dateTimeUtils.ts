import { format, parseISO, parse, differenceInMinutes, addDays, isAfter, startOfDay } from 'date-fns'

import InvalidDateStringError from '../errors/invalidDateStringError'
import { ObjectWithDateParts, StructuredDate } from '../@types/user-defined'

interface DateFormatOptions {
  format: 'short' | 'medium' | 'long'
}

/**
 * A `Temporal.Duration` which can be unambiguously converted to a number of seconds without further context. That is,
 * if it has any of the `years`, `months`, `weeks`, or `days` attributes then their value must be zero.
 */
export type HoursAndBelowDuration = Omit<Temporal.Duration, 'years' | 'months' | 'weeks' | 'days'> & {
  years: 0
  months: 0
  weeks: 0
  days: 0
}

export default class DateTimeFormats {
  /**
   * @param isoDate an ISO date string.
   * @returns the date in the to be shown in the UI: "20 December 2012".
   */
  static isoDateToUIDate(isoDate: string, options: DateFormatOptions = { format: 'medium' }) {
    return DateTimeFormats.dateObjtoUIDate(DateTimeFormats.isoToDateObj(isoDate), options)
  }

  /**
   * @param date JS Date object.
   * @returns the date in the to be shown in the UI: "20 December 2012".
   */
  static dateObjtoUIDate(date: Date, options: DateFormatOptions = { format: 'medium' }) {
    if (options.format === 'long') {
      return format(date, 'cccc d MMMM y')
    }
    if (options.format === 'medium') {
      return format(date, 'd MMMM y')
    }
    return format(date, 'dd/LL/y')
  }

  /**
   * @param date JS Date object.
   * @returns the date as an iso string in format "yyyy-MM-dd".
   */
  static dateObjToIsoString(date: Date) {
    return format(date, 'yyyy-MM-dd')
  }

  /**
   * Converts input for a GDS date input https://design-system.service.gov.uk/components/date-input/
   * into an ISO8601 date string
   * @param dateInputObj an object with date parts (i.e. `-month` `-day` `-year`), which come from a `govukDateInput`.
   * @param key the key that prefixes each item in the dateInputObj, also the name of the property which the date object will be returned in the return value.
   * @returns an ISO8601 date string.
   */
  static dateAndTimeInputsToIsoString<K extends string | number>(dateInputObj: ObjectWithDateParts<K>, key: K) {
    const day = `${dateInputObj[`${key}-day`]}`.padStart(2, '0')
    const month = `${dateInputObj[`${key}-month`]}`.padStart(2, '0')
    const year = dateInputObj[`${key}-year`]
    const time = dateInputObj[`${key}-time`]

    const o: { [P in K]?: string } = dateInputObj
    if (day && month && year) {
      if (time) {
        o[key] = `${year}-${month}-${day}T${time}:00.000Z`
      } else {
        o[key] = `${year}-${month}-${day}`
      }
    } else {
      o[key] = undefined
    }

    return dateInputObj
  }

  /**
   * Formats the time of a Date object in GOV.UK style.
   * @returns A string in the format: '6pm', '9:30am', 'midday' or 'midnight'
   */
  static dateObjToUITime(date: Date) {
    if (date.getMinutes() === 0) {
      if (date.getHours() === 0) return 'midnight'
      if (date.getHours() === 12) return 'midday'
      return format(date, 'haaa')
    }
    return format(date, 'h:mmaaa')
  }

  /**
   * Converts an ISO8601 datetime string into a Javascript Date object.
   * @param date An ISO8601 datetime string
   * @returns A Date object
   * @throws {InvalidDateStringError} If the string is not a valid ISO8601 datetime string
   */
  static isoToDateObj(date: string) {
    const parsedDate = parseISO(date)

    if (Number.isNaN(parsedDate.getTime())) {
      throw new InvalidDateStringError(`Invalid Date: ${date}`)
    }

    return parsedDate
  }

  /**
   * Converts an ISO8601 datetime string into its representation in milliseconds.
   * @param date An ISO8601 datetime string
   * @returns the stored time value in milliseconds since midnight, January 1, 1970 UTC
   * @throws {InvalidDateStringError} If the string is not a valid ISO8601 datetime string
   */
  static isoToMilliseconds(date: string): number {
    const parsedDate = parseISO(date)

    if (Number.isNaN(parsedDate.getTime())) {
      throw new InvalidDateStringError(`Invalid Date: ${date}`)
    }

    return parsedDate.getTime()
  }

  /**
   * Formats a time string into HH:MM format, removing any trailing :SS.
   * @param string a time string
   * @returns A string
   */
  static stripTime(time: string) {
    if (!DateTimeFormats.isValidTime(time)) {
      throw new InvalidDateStringError(`Invalid time: ${time}`)
    }

    const timeParts = time.split(':')

    return `${timeParts[0]}:${timeParts[1]}`
  }

  /**
   * Formats a time string into HH:MM format, padding with 0s where missing.
   * @param string a time string
   * @returns A string
   */
  static padTime(time: string) {
    if (!DateTimeFormats.isValidTime(time)) {
      throw new InvalidDateStringError(`Invalid time: ${time}`)
    }

    const timeParts = time.split(':')

    const hours = DateTimeFormats.padTimePart(timeParts[0])
    const minutes = timeParts[1]

    return `${hours}:${minutes}`
  }

  /**
   * Converts two strings representing hours and minutes to a number representing total minutes
   * @param hours a number representing hours
   * @param minutes a number representing minutes
   * @returns A number
   */
  static hoursAndMinutesToMinutes(hours: string, minutes: string): number {
    if (!hours && !minutes) {
      // strictNullChecks-todo -- From initial strictNullChecks audit
      return null
    }

    const hoursAsMinutes = hours ? parseInt(hours as string, 10) * 60 : 0
    const minutesAsNumber = minutes ? parseInt(minutes as string, 10) : 0
    const totalMinutes = hoursAsMinutes + minutesAsNumber

    return totalMinutes
  }

  /**
   * Takes a number of total minutes and converts to a human-readable string
   * @param minutes a number representing minutes
   * @returns A string in the format: '2 hours 10 minutes'
   */
  static totalMinutesToHumanReadableHoursAndMinutes(minutes: number): string {
    const isNegative = minutes < 0
    const hoursAndMinutesObj = DateTimeFormats.totalMinutesToHoursAndMinutesNumberParts(Math.abs(minutes))

    const formatted = DateTimeFormats.hoursAndMinutesToHumanReadable(
      hoursAndMinutesObj.hours,
      hoursAndMinutesObj.minutes,
    )
    return isNegative ? `-${formatted}` : formatted
  }

  /**
   * Converts a number representing total minutes into separate hour/minute numbers.
   * @param totalMinutes number of minutes (must be >= 0)
   */
  static totalMinutesToHoursAndMinutesNumberParts(totalMinutes: number): { hours: number; minutes: number } {
    if (!Number.isFinite(totalMinutes)) {
      throw new RangeError(`Invalid totalMinutes: ${totalMinutes}`)
    }

    const absoluteTotalMinutes = Math.abs(totalMinutes)
    const hours = Math.floor(absoluteTotalMinutes / 60)
    const minutesRemaining = absoluteTotalMinutes % 60

    return {
      hours,
      minutes: minutesRemaining,
    }
  }

  /**
   * Converts a number representing total minutes into separate hour/minute strings.
   * Minutes are always zero-padded to 2 digits.
   * @param totalMinutes number of minutes (must be >= 0)
   */
  static totalMinutesToHoursAndMinutesParts(totalMinutes: number): {
    hours: string
    minutes: string
  } {
    const { hours, minutes } = this.totalMinutesToHoursAndMinutesNumberParts(totalMinutes)

    return {
      hours: String(hours),
      minutes: DateTimeFormats.padTimePart(minutes),
    }
  }

  /**
   * Returns a sentence containing a time period
   * @param startTime - a time string in HH:MM or HH:MM:SS format
   * @param endTime - a time string in HH:MM or HH:MM:SS format
   * @returns A string
   */
  static timePeriod(startTime: string, endTime: string) {
    const formattedStartTime = DateTimeFormats.stripTime(startTime)
    const formattedEndTime = DateTimeFormats.stripTime(endTime)

    return `${formattedStartTime} - ${formattedEndTime}`
  }

  /**
   * Returns a sentence containing a date and time period
   * @param startTime - a time string in HH:MM or HH:MM:SS format
   * @param endTime - a time string in HH:MM or HH:MM:SS format
   * @returns format:long - A string in the format: '2 hours'
   * @returns format:short - A string in the format: '02:00'
   */
  static timeBetween(startTime: string, endTime: string, options: { format: 'long' | 'short' } = { format: 'long' }) {
    if (!DateTimeFormats.isValidTime(startTime)) {
      throw new InvalidDateStringError(`Invalid Date: ${startTime}`)
    } else if (!DateTimeFormats.isValidTime(endTime)) {
      throw new InvalidDateStringError(`Invalid Date: ${endTime}`)
    }

    const startDate = parse(DateTimeFormats.stripTime(startTime), 'HH:mm', new Date())
    const endDate = parse(DateTimeFormats.stripTime(endTime), 'HH:mm', new Date())

    if (endDate < startDate) {
      throw new Error(`End time cannot be before start time${startDate}`)
    }

    const diffInMinutes = differenceInMinutes(endDate, startDate)
    const hours = Math.floor(diffInMinutes / 60)
    const minutes = diffInMinutes % 60

    if (options.format === 'long') {
      return DateTimeFormats.hoursAndMinutesToHumanReadable(hours, minutes)
    }

    return `${DateTimeFormats.padTimePart(hours)}:${DateTimeFormats.padTimePart(minutes)}`
  }

  /**
   * Returns a sentence containing a date and time period
   * @param hours - number
   * @param minutes - number
   * @returns A string in the format: '2 hours 10 minutes'
   */
  static hoursAndMinutesToHumanReadable(hours: number, minutes: number) {
    const duration = Temporal.Duration.from({ hours, minutes })
    this.assertDurationIsHoursAndBelow(duration)
    return this.durationToHumanReadable(duration)
  }

  /**
   * Returns a sentence containing a date and time period
   * @param duration - A duration not containing units larger than an hour
   * @returns A string in the format: '2 hours 10 minutes'
   */
  static durationToHumanReadable(duration: HoursAndBelowDuration) {
    const units = [
      { plural: 'hours', singular: 'hour' },
      { plural: 'minutes', singular: 'minute' },
      { plural: 'seconds', singular: 'second' },
      { plural: 'milliseconds', singular: 'millisecond' },
      { plural: 'microseconds', singular: 'microsecond' },
      { plural: 'nanoseconds', singular: 'nanosecond' },
    ] as const

    const parts: string[] = []

    for (const unit of units) {
      const value = duration[unit.plural]
      if (value !== 0) {
        parts.push(`${value} ${value === 1 ? unit.singular : unit.plural}`)
      }
    }

    if (parts.length === 0) {
      return '0 minutes'
    }

    return parts.join(' ')
  }

  /**
   * Returns a sentence containing a date and time period
   * @param isoDuration - string An ISO 8601 duration e.g. `PT2H3M45S`. Its days, months, and years must be absent
   * or zero.
   * @returns A string in the format: '2 hours 10 minutes', ignoring seconds and below
   */
  static isoDurationToHumanReadable(isoDuration: string) {
    const duration = Temporal.Duration.from(isoDuration)
    this.assertDurationIsHoursAndBelow(duration)
    return this.durationToHumanReadable(duration)
  }

  /**
   * Asserts that a given `Temporal.Duration` is an `HoursAndBelowDuration`.
   *
   * @throws Throws an error if any of `years`, `weeks`, or `days` are non-zero.
   */
  static assertDurationIsHoursAndBelow(duration: Temporal.Duration): asserts duration is HoursAndBelowDuration {
    for (const unit of ['years', 'months', 'weeks', 'days'] as const) {
      if (duration[unit] !== 0) {
        throw new Error(`Duration with ${unit} is not an HoursAndBelowDuration`)
      }
    }
  }

  /**
   * Check that a string is in the HH:MM or HH:MM:SS format (12 or 24 hour clock).
   * @param string a time string
   * @returns A boolean
   */
  static isValidTime(time: string): boolean {
    return /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]($|:[0-5][0-9]$)/.test(time)
  }

  /**
   * @param monthsToAdd the number of months to add to todays date
   * @returns {StructuredDate} an object that contains the computed date in parts e.g `year: 2024` and in whole e.g `2024-05-12`
   */
  static getTodaysDatePlusDays = (daysToAdd = 0): StructuredDate => {
    const date = new Date()
    const result = addDays(date, daysToAdd)

    const year = result.getFullYear().toString()
    const month = (result.getMonth() + 1).toString().padStart(2, '0')
    const day = result.getDate().toString().padStart(2, '0')

    return {
      year,
      month,
      day,
      formattedDate: `${year}-${month}-${day}`,
    }
  }

  /**
   * Checks that the first time passed is earlier than the second time
   * @param firstTime - string like 05:00
   * @param secondTime - string like 05:00
   * @returns A boolean
   */
  static timesAreOrdered(firstTime: string, secondTime: string): boolean {
    const firstDate = new Date(`1970-01-01T${DateTimeFormats.padTime(firstTime)}:00`)
    const secondDate = new Date(`1970-01-01T${DateTimeFormats.padTime(secondTime)}:00`)

    return +firstDate < +secondDate
  }

  /**
   * Checks that the first time passed is earlier than the second time
   * @param date - string like "2024-10-25"
   * @returns A boolean
   */
  static dateIsInFuture(date: string): boolean {
    return isAfter(startOfDay(date), startOfDay(new Date()))
  }

  /**
   * Checks that the given and date and time is earlier than now
   * @param date - string like "2024-10-25"
   * @param time - string like "09:00:00"
   * @returns A boolean
   */
  static dateTimeIsInFuture(date: string, time: string): boolean {
    const dateTime = new Date(`${date}T${time}`)
    return isAfter(dateTime, new Date())
  }

  /**
   * Calculates a time with added hours.
   * @param time - a string like 09:56 or 08:23:23
   * @param hours - a number
   * @returns A string
   */

  static addHours(time: string, hoursToAdd: number = 1): string {
    if (!time) {
      return ''
    }

    const [hours, minutes, seconds] = time.split(':').map(Number)

    const calculatedHour = (hours + hoursToAdd) % 24

    if (seconds === undefined) {
      return [String(calculatedHour).padStart(2, '0'), String(minutes).padStart(2, '0')].join(':')
    }

    return [
      String(calculatedHour).padStart(2, '0'),
      String(minutes).padStart(2, '0'),
      String(seconds).padStart(2, '0'),
    ].join(':')
  }

  /**
   * Convert a time to string and add a 0 at the start if it's a single digit.
   * @param time - a number or string representing a time
   * @returns A string
   */
  private static padTimePart(time: number | string): string {
    return time.toString().padStart(2, '0')
  }

  /**
   * Convert a period time adjustment to a nicer human-readable format.
   * We're handling negative (eg. PT-1H) and positive (eg. PT2H) cases.
   * @param time - a time formatted like 'PT-1H', 'PT-1H-2M', 'PT-10M'
   * @param options - object with strings for positiveSuffix and negativeSuffix
   * @returns A string formatted in hours and minutes, like '1 hour', with a positive or negative suffix
   */
  static formatAdjustmentTime(time: string, options = { positiveSuffix: ' added', negativeSuffix: ' taken off' }) {
    const isNegative = /PT-/.test(time)

    const hours = parseInt(time.match(/(\d+)H/)?.[1] ?? '0', 10)
    const minutes = parseInt(time.match(/(\d+)M/)?.[1] ?? '0', 10)

    const formattedDate = DateTimeFormats.hoursAndMinutesToHumanReadable(hours, minutes)
    return `${formattedDate}${isNegative ? options.negativeSuffix : options.positiveSuffix}`
  }
}
