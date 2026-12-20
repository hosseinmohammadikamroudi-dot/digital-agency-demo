import AssistantWidget from './tools/AssistantWidget'
import NotificationCenter from './tools/NotificationCenter'
import QuickSearch from './tools/QuickSearch'

export { AssistantWidget }

export function PhaseSixQuickTools() {
  return (
    <div className="phase-six-quick-tools">
      <QuickSearch />
      <NotificationCenter />
    </div>
  )
}
