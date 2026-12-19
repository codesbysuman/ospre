import { createFileRoute, Outlet } from '@tanstack/react-router'
import { PRIVATE_ROBOTS } from '~/core/seo/site'

export const Route = createFileRoute('/note')({
  head: () => ({
    meta: [{ name: 'robots', content: PRIVATE_ROBOTS }],
  }),
  component: NoteLayout,
})

function NoteLayout() {
  return <Outlet />
}
