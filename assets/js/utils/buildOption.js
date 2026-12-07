export default function buildOption(item) {
  const option = document.createElement('option')
  option.value = item.value
  option.text = item.text
  return option
}
