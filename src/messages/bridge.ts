import type { MsgUiToBg, MsgResponse } from './protocol'

export async function sendToBackground<T extends MsgResponse>(msg: MsgUiToBg): Promise<T> {
  return chrome.runtime.sendMessage(msg) as Promise<T>
}
