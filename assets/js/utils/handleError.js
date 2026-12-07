import paths from '../../../server/paths'

export default function handleError() {
  window.location.href = paths.error.pattern
  return null
}
