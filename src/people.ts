import type Phaser from "phaser"

/** Height of a person sprite, and the empty rows that leave room for hats. */
export const PERSON_H = 34
export const HEADROOM = 6

/** Where the feet, the seat and the waterline are, as sprite origins. */
export const STAND_ORIGIN = 33 / PERSON_H
export const SEAT_ORIGIN = 31 / PERSON_H
export const SWIM_ORIGIN = 28 / PERSON_H

/** Top left of the face in a frame. The atlas has it for every person. */
export const headAt = (frame: Phaser.Textures.Frame) => {
  const data = frame.customData as { head?: { x: number; y: number } }
  return data.head ?? { x: 10, y: 12 }
}

/** World y of the top of a person's face, below any hat. */
export const headTop = (image: Phaser.GameObjects.Image) =>
  image.y - image.displayHeight * image.originY + headAt(image.frame).y

/** A square around the head and hat, for portraits. */
export const faceCrop = (frame: Phaser.Textures.Frame, size: number) => {
  const head = headAt(frame)
  return {
    h: size,
    w: size,
    x: head.x + 4 - Math.floor(size / 2),
    y: Math.max(0, head.y - 6),
  }
}
