import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { OutlineHeading } from '~/core/markdown/outline'

interface IndexTabProps {
  outline: OutlineHeading[]
  activeHeadingId: string
  onJumpToHeading: (id: string) => void
}

function OutlineNode({
  node,
  activeHeadingId,
  onJumpToHeading,
  depth,
}: {
  node: OutlineHeading
  activeHeadingId: string
  onJumpToHeading: (id: string) => void
  depth: number
}) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = node.children.length > 0
  const isActive = node.id === activeHeadingId

  return (
    <li>
      <div
        className={`flex items-center gap-1 rounded px-1.5 py-1 text-xs transition-colors ${
          isActive
            ? 'bg-(--accent-primary-muted) font-medium text-accent'
            : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
        }`}
        style={{ paddingLeft: `${depth * 0.75 + 0.375}rem` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-label={expanded ? `Collapse ${node.text}` : `Expand ${node.text}`}
            aria-expanded={expanded}
            className="inline-flex h-4 w-4 shrink-0 items-center justify-center text-text-muted hover:text-text-primary"
          >
            {expanded ? (
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
        ) : (
          <span className="inline-block h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <button
          type="button"
          title={node.text}
          onClick={() => onJumpToHeading(node.id)}
          className="min-w-0 flex-1 truncate text-left"
        >
          {node.text}
        </button>
      </div>

      {hasChildren && expanded && (
        <ul role="list" className="mt-0.5 space-y-0.5">
          {node.children.map((child) => (
            <OutlineNode
              key={child.id}
              node={child}
              activeHeadingId={activeHeadingId}
              onJumpToHeading={onJumpToHeading}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

export function IndexTab({ outline, activeHeadingId, onJumpToHeading }: IndexTabProps) {
  if (outline.length === 0) {
    return (
      <p className="rounded border border-dashed border-border-subtle px-3 py-5 text-center text-xs text-text-muted">
        No sections yet — add headings to your note to navigate quickly.
      </p>
    )
  }

  return (
    <nav aria-label="Document outline">
      <ul role="list" className="space-y-0.5">
        {outline.map((node) => (
          <OutlineNode
            key={node.id}
            node={node}
            activeHeadingId={activeHeadingId}
            onJumpToHeading={onJumpToHeading}
            depth={0}
          />
        ))}
      </ul>
    </nav>
  )
}
