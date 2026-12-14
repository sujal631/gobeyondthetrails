/** Studio logo (login screen) and icon (header): the site's mountain mark. */
const Peak = () => (
  <svg viewBox="0 0 16 16" aria-hidden>
    <path d="M1 13 6 4l3 5 1.500-2.500L15 13z" />
  </svg>
)

export function Icon() {
  return (
    <span className="st-mark">
      <Peak />
    </span>
  )
}

export function Logo() {
  return (
    <span className="st-logo">
      <Icon />
      <span>Studio</span>
    </span>
  )
}
