import qs, { IStringifyOptions } from 'qs'

export const properCase = (word: string): string =>
  word.length >= 1 ? word[0].toUpperCase() + word.toLowerCase().slice(1) : word

const isBlank = (str?: string | null): boolean => !str || /^\s*$/.test(str)

/**
 * Converts a name (first name, last name, middle name, etc.) to proper case equivalent, handling double-barreled names
 * correctly (i.e. each part in a double-barreled is converted to proper case).
 * @param name name to be converted.
 * @returns name converted to proper case.
 */
const properCaseName = (name: string): string => (isBlank(name) ? '' : name.split('-').map(properCase).join('-'))

export const convertToTitleCase = (sentence?: string | null): string =>
  isBlank(sentence) ? '' : sentence!.split(' ').map(properCaseName).join(' ')

export const initialiseName = (fullName?: string | null): string | null => {
  // this check is for the authError page
  if (!fullName) return null

  const array = fullName.split(' ')
  return `${array[0][0]}. ${array.reverse()[0]}`
}

export const createQueryString = (
  params: Record<string, unknown> | string,
  options: IStringifyOptions = { encode: false, indices: false },
): string => {
  return qs.stringify(params, options)
}

export const pathWithQuery = (
  path: string,
  params?: Record<string, string>,
  options: IStringifyOptions = { encode: false, indices: false },
) => {
  const [basePath, pathParams = ''] = path.split('?')
  const queryString = createQueryString({ ...qs.parse(pathParams), ...params }, options)
  return queryString ? `${basePath}?${queryString}` : basePath
}

export const pathWithOriginalPath = (path: string, originalPath: string | undefined): string => {
  if (!originalPath) {
    return path
  }

  const urlSearchParams = new URLSearchParams(originalPath.split('?')[1])
  const originalPathParamValue = urlSearchParams.get('originalPath')
  const originalPathToUse = originalPathParamValue || originalPath
  return pathWithQuery(path, { originalPath: originalPathToUse }, { encode: true })
}

export const originalPathOr = ({ originalPath }: { originalPath?: string }, fallbackPath: string = '/'): string => {
  if (!originalPath) {
    return fallbackPath
  }

  try {
    const decoded = decodeURIComponent(originalPath)

    // Prevent open redirects (e.g. "https://…" or "//…")
    if (/^https?:\/\//i.test(decoded) || decoded.startsWith('//')) {
      return fallbackPath
    }

    return decoded
  } catch {
    return fallbackPath
  }
}

export const yesNoDisplayValue = (value?: boolean, defaultValue = ''): string => {
  if (value === true) {
    return 'Yes'
  }

  if (value === false) {
    return 'No'
  }

  return defaultValue
}

export const isWholePositiveNumber = (value: string): boolean => {
  if (!/^\d+$/.test(value)) {
    return false
  }

  if (Number(value) < 0) {
    return false
  }

  return true
}

const inflections = {
  plural: {
    is: 'are',
  } as Record<string, string>,
}

export const pluralise = (str: string, count: number, suffix: string = 's') => {
  if (count === 1) {
    return str
  }
  return inflections.plural[str] ?? `${str}${suffix}`
}
