const KEY = "ladles-dev-key"

export const savedKey = () => localStorage.getItem(KEY) ?? ""
export const saveKey = (key: string) => localStorage.setItem(KEY, key.trim())
export const forgetKey = () => localStorage.removeItem(KEY)

export class Refused extends Error {
  readonly status: number
  constructor(status: number) {
    super(
      status === 401
        ? "That is not the key."
        : status === 503
          ? "This page has no key yet. Add the secret DEV_KEY, at least 16 characters, and deploy again."
          : status === 429
            ? "Too many tries. Wait a minute."
            : `The server answered ${status}.`,
    )
    this.status = status
  }
}

/** What to tell when something could not be fetched. */
export const reason = (error: unknown) =>
  error instanceof Refused ? error.message : "There is no connection."

export const ask = async (path: string, method = "GET") => {
  const answer = await fetch(`/api/dev/${path}`, {
    headers: { authorization: `Bearer ${encodeURIComponent(savedKey())}` },
    method,
  })
  if (!answer.ok) throw new Refused(answer.status)
  return answer
}
