/** Where a sentence ends, also when a quote or a bracket closes after it. */
const SENTENCE_END = /[.!?…][”’")\]]*$/

/** Fewer words than this look lost on a page of their own. */
const FEW = 4

/** The most words of `words` that fit, but always at least one. */
const most = (words: string[], fits: (text: string) => boolean) => {
  let low = 1
  let high = words.length
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (fits(words.slice(0, middle).join(" "))) low = middle
    else high = middle - 1
  }
  return low
}

/** Where to turn the page: after a sentence, if that leaves it half full. */
const turn = (words: string[], room: number) => {
  for (let count = room; count > room / 2; count--)
    if (SENTENCE_END.test(words[count - 1] ?? "")) return count
  const left = words.length - room
  return left < FEW && room > FEW ? words.length - FEW : room
}

/** Splits a line into pages that each fit, preferably between sentences. */
export const paginate = (text: string, fits: (text: string) => boolean) => {
  const pages: string[] = []
  let words = text.split(" ")
  while (words.length > 0) {
    const room = most(words, fits)
    const count = room === words.length ? room : turn(words, room)
    pages.push(words.slice(0, count).join(" "))
    words = words.slice(count)
  }
  return pages
}
