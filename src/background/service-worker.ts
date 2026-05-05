import type { RespPingContent } from '../messages/protocol'
import { forwardToTab, getActiveTabId } from './tab-messaging'
import type { MsgUiToBg, MsgResponse } from '../messages/protocol'
import { DEFAULT_SETTINGS, type Surface } from '../messages/protocol'

async function loadSettings() {
  const s = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS))
  return { ...DEFAULT_SETTINGS, ...s } as typeof DEFAULT_SETTINGS
}

async function applyPanelBehavior(surface: Surface) {
  try {
    await chrome.sidePanel.setPanelBehavior({
      openPanelOnActionClick: surface === 'sidepanel',
    })
  } catch {
    /* ignore if API unavailable */
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const settings = await loadSettings()
  await applyPanelBehavior(settings.preferredSurface)
})

chrome.runtime.onStartup?.addListener(async () => {
  const settings = await loadSettings()
  await applyPanelBehavior(settings.preferredSurface)
})

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'focus-search') {
    try {
      await chrome.action.openPopup()
    } catch {
      /* not available when side panel owns action */
    }
    return
  }
  const tabId = await getActiveTabId()
  if (tabId === undefined) return
  await forwardToTab(tabId, { type: 'EXTENSION_COMMAND', command })
})

async function handleMessage(msg: MsgUiToBg): Promise<MsgResponse> {
  if (msg.type === 'PING') {
    const tabId = await getActiveTabId()
    if (tabId === undefined) {
      return { ok: false, error: 'No active tab' }
    }
    const r = await forwardToTab(tabId, msg)
    if (r.ok === false) return r
    if ('url' in r && !('tabId' in r)) {
      return { ok: true, tabId, url: (r as RespPingContent).url }
    }
    return { ok: false, error: 'Unexpected ping response' }
  }

  if (msg.type === 'SET_PREFERRED_SURFACE') {
    await chrome.storage.local.set({ preferredSurface: msg.surface })
    await applyPanelBehavior(msg.surface)
    return { ok: true }
  }

  const tabId = await getActiveTabId()
  if (tabId === undefined) {
    return { ok: false, error: 'No active tab' }
  }

  return forwardToTab(tabId, msg)
}

chrome.runtime.onMessage.addListener(
  (msg: MsgUiToBg, _sender, sendResponse: (r: MsgResponse) => void) => {
    void handleMessage(msg).then(sendResponse)
    return true
  },
)
