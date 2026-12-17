export function parseEmails(raw_value = '') {
  return [
    ...new Set(
      raw_value
        .split(/[\s,;]+/)
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean)
    )
  ]
}
