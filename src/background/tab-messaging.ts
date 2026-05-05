import type { MsgToContent, MsgResponse } from '../messages/protocol'

export async function forwardToTab(tabId: number, msg: MsgToContent): Promise<MsgResponse> {
  try {
    return await chrome.tabs.sendMessage(tabId, msg)
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e)
    return { ok: false, error: err }
  }
}

export async function getActiveTabId(): Promise<number | undefined> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
  return tabs[0]?.id
}
