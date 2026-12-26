export function openMail(): void {
  const local = ['gil', 'nribeiro'].join('')
  const domain = ['outlook', 'com'].join('.')
  window.location.href = `mailto:${local}@${domain}`
}
