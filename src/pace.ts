const IMPATIENT = "ladles-impatient"

/** How much faster things move for those who are in a hurry. */
export const FAST = 5
export const SKIPPING = 40
/** Listening in the dark takes a while, also for the impatient. */
export const LISTENING = 1.7

export const isImpatient = () => {
  try {
    return localStorage.getItem(IMPATIENT) !== null
  } catch {
    return false
  }
}

export const setImpatient = (on: boolean) => {
  try {
    if (on) localStorage.setItem(IMPATIENT, "1")
    else localStorage.removeItem(IMPATIENT)
  } catch {
    return
  }
}
