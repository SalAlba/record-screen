export const describeElement = (element, maxTextLength) => {
  const tag = element.tagName.toLowerCase()
  const clean = (value) => (value ?? '').replace(/\s+/g, ' ').trim()
  const quote = (value) => `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`
  const isField = ['input', 'select', 'textarea'].includes(tag)
  const isButtonInput = tag === 'input' && ['button', 'submit', 'reset'].includes(element.type)
  const ownText = isButtonInput ? clean(element.value) : isField ? '' : clean(element.innerText)
  const labelText = clean(element.labels?.[0]?.innerText)
  const name = clean(element.getAttribute('aria-label')) || labelText || ownText
  const text = name || clean(element.getAttribute('placeholder')) || clean(element.getAttribute('title'))

  const inputRoles = { checkbox: 'checkbox', radio: 'radio', button: 'button', submit: 'button', reset: 'button', number: 'spinbutton', search: 'searchbox', range: 'slider' }
  const tagRoles = { button: 'button', a: 'link', select: 'combobox', textarea: 'textbox' }
  const implicitRole = tag === 'input' ? (inputRoles[element.type] ?? 'textbox') : tagRoles[tag]
  const role = element.getAttribute('role') || implicitRole

  const testId = element.getAttribute('data-testid')
  const fieldName = element.getAttribute('name')
  const isShort = (value) => value.length > 0 && value.length <= maxTextLength
  const candidates = [
    testId && `[data-testid=${quote(testId)}]`,
    element.id && `#${CSS.escape(element.id)}`,
    fieldName && `${tag}[name=${quote(fieldName)}]`,
    role && isShort(name) && `role=${role}[name=${quote(name)}]`,
    isShort(ownText) && `text=${ownText}`,
    element.getAttribute('placeholder') && `${tag}[placeholder=${quote(element.getAttribute('placeholder'))}]`,
  ].filter(Boolean)

  return { tag, text: text.slice(0, maxTextLength), candidates }
}
