export function apiSlug(file: string) {
  return file.replace(/(^|\/)README\.md$/, '').replace(/\.md$/, '')
}
