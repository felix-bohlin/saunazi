import type Phaser from "phaser"

/** Top left of the face in a frame. The atlas has it for every person. */
export const headAt = (frame: Phaser.Textures.Frame) => {
  const data = frame.customData as { head?: { x: number; y: number } }
  return data.head ?? { x: 10, y: 12 }
}
