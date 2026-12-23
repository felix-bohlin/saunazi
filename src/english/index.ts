import { CLUES } from "./clues.ts"
import { MENUS } from "./menus.ts"
import { STORY } from "./story.ts"

/** The English for each Swedish text, which is what it is looked up by. */
export const ENGLISH: Record<string, string> = { ...CLUES, ...MENUS, ...STORY }
