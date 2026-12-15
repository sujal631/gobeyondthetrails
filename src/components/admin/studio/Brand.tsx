/** Studio logo (login screen) and icon (header): the same mark as the site. */
import { LogoMark } from '@/components/site/Brand'

export function Icon() {
  return (
    <span className="st-mark">
      <LogoMark />
    </span>
  )
}

export function Logo() {
  return (
    <span className="st-logo">
      <Icon />
      <span>Behind The Trails</span>
    </span>
  )
}
