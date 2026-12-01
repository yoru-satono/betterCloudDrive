import type { DisplayMessage } from '@/platform/messages'
import { useUIStore } from '@/stores/ui'

export function useConfirm() {
  const ui = useUIStore()

  async function confirm(title: DisplayMessage, message: DisplayMessage): Promise<boolean> {
    return ui.confirm(title, message)
  }

  return { confirm }
}
