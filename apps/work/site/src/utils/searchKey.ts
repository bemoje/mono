/** The key `/` goes to the search field, as long as the owner is not typing somewhere. */
export function followSearchKey(focus: () => void): () => void {
  const onKey = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement
    if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes(target.tagName)) {
      event.preventDefault()
      focus()
    }
  }
  window.addEventListener('keydown', onKey)
  return () => {
    window.removeEventListener('keydown', onKey)
  }
}
