/** Where a bubble is, in pixels: the middle of it, and its lower edge. */
export type BubbleBox = {
  bottom: number
  height: number
  width: number
  x: number
}

/** Pixels between two bubbles that would have covered each other. */
const GAP = 4
/** Pixels that one may cover of another, which is less than its margin. */
const SLACK = 6

/**
 * How far each bubble has to be lifted for all of them to be read when several
 * people speak at once. Those who came first stay where they are. Where there is
 * something written above, at `highest`, they go down instead.
 */
export const liftsFor = (
  boxes: readonly BubbleBox[],
  highest = -Infinity,
): number[] => {
  const placed: BubbleBox[] = []
  const move = (box: BubbleBox, up: boolean) => {
    let { bottom } = box
    const inTheWay = () =>
      placed.find(
        (other) =>
          Math.abs(other.x - box.x) < (other.width + box.width) / 2 - SLACK &&
          other.bottom - other.height < bottom &&
          bottom - box.height < other.bottom,
      )
    for (let other = inTheWay(); other; other = inTheWay())
      bottom = up
        ? other.bottom - other.height - GAP
        : other.bottom + box.height + GAP
    return bottom
  }
  return boxes.map((box) => {
    const above = move(box, true)
    const fits = above === box.bottom || above - box.height >= highest
    const bottom = fits ? above : move(box, false)
    placed.push({ ...box, bottom })
    return box.bottom - bottom
  })
}
