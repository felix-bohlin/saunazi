/**
 * Where a drawn picture is. The address changes when any of them does, so that
 * one that has been kept is never of another version than the game.
 */
export const asset = (file: string) =>
  `/assets/${file}?v=${typeof PICTURES_ID === "undefined" ? "" : PICTURES_ID}`
