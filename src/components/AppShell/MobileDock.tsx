import { Link, useRouterState } from '@tanstack/react-router'
import { Home, User } from 'lucide-react'

const ITEMS = [
  { to: '/home', label: 'Home', Icon: Home },
  { to: '/settings', label: 'Profile', Icon: User },
] as const

/**
 * Floating bottom navigation dock for mobile (< md).
 * Disabled for now while the app has only one primary Home route.
 */
export function MobileDock() {
  return null
}

// Retained for future multi-route navigation:
void ITEMS
void Link
void useRouterState
