/**
 * Convert DRF error payloads (strings, detail keys, or field error lists)
 * into a single readable message for forms and toast notifications.
 */
export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  if (!data) {
    return error?.message || fallback
  }
  if (typeof data === 'string') return data
  if (typeof data.detail === 'string') return data.detail
  if (typeof data.message === 'string') return data.message

  const messages = []
  Object.entries(data).forEach(([field, val]) => {
    const label = field === 'non_field_errors' ? '' : `${field.replace(/_/g, ' ')}: `
    if (Array.isArray(val)) {
      messages.push(`${label}${val.join(' ')}`)
    } else if (typeof val === 'string') {
      messages.push(`${label}${val}`)
    }
  })
  return messages.length ? messages.join(' ') : fallback
}
