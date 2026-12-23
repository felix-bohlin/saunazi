/**
 * Liljeholmsbron over the night. It opens for the steamer Birgitta, who freezes
 * fast, and stays open for a while after she has come loose.
 */
export type BridgeState = "closed" | "open" | "stuck"

/** How the bridge stands at a time of night, such as "23:00". */
export const bridgeAt = (time: string): BridgeState => {
  if (time >= "22:00" || time < "03:00") return "stuck"
  return time < "06:00" ? "open" : "closed"
}
