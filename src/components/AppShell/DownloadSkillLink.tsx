import { Download } from 'lucide-react'

export const OSPRE_SKILL_URL = '/ospre-notes-skill.md'
export const OSPRE_SKILL_FILENAME = 'SKILL.md'

interface DownloadSkillLinkProps {
  className?: string
  iconClassName?: string
  label?: string
}

export function DownloadSkillLink({
  className = 'inline-flex items-center gap-1.5 rounded border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary hover:border-accent hover:text-text-primary',
  iconClassName = 'h-3.5 w-3.5 text-accent',
  label = 'Download Ospre Skill',
}: DownloadSkillLinkProps) {
  return (
    <a href={OSPRE_SKILL_URL} download={OSPRE_SKILL_FILENAME} className={className}>
      <Download className={iconClassName} aria-hidden="true" />
      {label}
    </a>
  )
}
