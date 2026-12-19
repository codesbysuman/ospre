import { Link, useRouterState } from '@tanstack/react-router'
import { ClipboardCheck, Home, User } from 'lucide-react'

const ITEMS = [
  { to: '/home', label: 'Home', Icon: Home },
  { to: '/mock-tests', label: 'Tests', Icon: ClipboardCheck },
  { to: '/settings', label: 'Profile', Icon: User },
] as const

/**
 * Floating bottom navigation dock for mobile (< md).
 */
export function MobileDock() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-border-strong bg-elevated/95 p-1.5 shadow-2xl backdrop-blur-md md:hidden"
    >
      {ITEMS.map(({ to, label, Icon }) => {
        const active = pathname === to
        return (
          <Link
            key={to}
            to={to}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              active
                ? 'bg-[var(--accent-primary-muted)] text-accent'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
