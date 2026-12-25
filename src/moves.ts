import type { Clock } from "./clock.ts"
import { askedBefore } from "./renamed.ts"
import * as saves from "./saves.ts"
import {
  decode,
  encode,
  fingerprint,
  LONGEST,
  writeRuns,
  type Move,
  type MoveKind,
  type Run,
} from "./tape.ts"

/** What the player can do without the story having asked for it. */
type Free = "hear" | "level" | "look" | "note" | "pan"

type Gate = { mark: string; prompt: string; resolve: (value: string) => void }

/** Called with the screen as it was just before a move, or after the last. */
export type OnStep = (step: {
  index: number
  kind: MoveKind | "now"
  prompt: string
  value: string
}) => Promise<void>

export type Host = {
  /** Called with everything the player does, but not when it is played again. */
  answered?: (kind: MoveKind, prompt: string, value: string) => void
  /** Called when the story begins to wait, with a way to answer just that. */
  asked?: (kind: MoveKind, answer: (value?: string) => void) => void
  /** Called when old moves start and stop being played at once. */
  catchingUp: (on: boolean) => void
  log: (text: string) => void
  /** Does what the player did, when nothing had asked for it. */
  replay: (kind: "hear" | "level" | "look" | "pan", value: string) => void
}

/** Where only one answer fits, so rewording what was asked changes nothing. */
const REWORDABLE = new Set<MoveKind>(["done", "tap", "task", "title"])

const FREE = fingerprint("")

/**
 * Everything the player does. The story asks and waits here, every move is
 * saved as it is made, and a restored chapter plays its old moves again.
 */
export class Moves {
  /** Set by the replay tool to look at every step. */
  onStep: OnStep | null = null
  private readonly clock: Clock
  private readonly host: Host
  private readonly gates = new Map<MoveKind, Gate>()
  private run: Run | null = null
  private made: string[] = []
  private past: Run[] = []
  private old: { idle: number; moves: Move[] } = { idle: 0, moves: [] }
  private last = 0

  constructor(clock: Clock, host: Host) {
    this.clock = clock
    this.host = host
  }

  asks(kind: MoveKind) {
    return this.gates.has(kind)
  }

  /** Whether the player may look at someone now. */
  get canLook() {
    return !this.asks("tap") && this.atLeisure
  }

  /**
   * Whether the story stands still until the player has done or looked at
   * something, also while they read about what they looked at.
   */
  get atLeisure() {
    return this.asks("task") || this.asks("done") || this.asks("look")
  }

  get waitingFor() {
    if (this.asks("evidence")) return "evidence"
    if (this.asks("choice")) return "choice"
    if (this.asks("tap")) return "tap to continue"
    if (this.asks("task")) return "task"
    const look = this.gates.get("look")
    if (look) return `look at ${look.prompt}`
    return this.asks("done") ? "free look" : "the story"
  }

  /** What the player was last asked, or else what they are to do. */
  get question() {
    const gate = this.gates.get("evidence") ?? this.gates.get("choice")
    return gate?.prompt || this.waitingFor
  }

  /**
   * Waits for the player. For a look, `prompt` is who to look at, and the
   * wait is over once they are `looked` at.
   */
  ask(
    kind: Exclude<MoveKind, "hear" | "level" | "note" | "pan">,
    prompt: string,
  ) {
    return new Promise<string>((resolve) => {
      this.gates.set(kind, { mark: fingerprint(prompt), prompt, resolve })
      this.tell(kind)
    })
  }

  /** Tells the host once more what the story is waiting for. */
  remind() {
    for (const kind of this.gates.keys()) this.tell(kind)
  }

  private tell(kind: MoveKind) {
    const gate = this.gates.get(kind)
    if (this.clock.virtual || !gate) return
    this.host.asked?.(kind, (value) => {
      if (this.gates.get(kind) === gate)
        this.answer(kind as Exclude<MoveKind, Free>, value)
    })
  }

  /** The player's answer. Does nothing if it was not asked for. */
  answer(kind: Exclude<MoveKind, Free>, value = "") {
    const gate = this.gates.get(kind)
    if (!gate) return
    this.gates.delete(kind)
    this.record(kind, gate.mark, value)
    this.tellOf(kind, gate.prompt, value)
    gate.resolve(value)
  }

  /** Something the player did unasked, as it begins. */
  did(kind: Free, value: string, at?: number) {
    this.record(kind, FREE, value, at)
    this.tellOf(kind, "", value)
  }

  private tellOf(kind: MoveKind, prompt: string, value: string) {
    if (!this.clock.virtual) this.host.answered?.(kind, prompt, value)
  }

  /** A look is over. False if it was not the one the story waits for. */
  looked(who: string) {
    const gate = this.gates.get("look")
    if (gate?.prompt !== who) return false
    this.gates.delete("look")
    gate.resolve(who)
    return true
  }

  /** Begins a chapter, or picks up the moves of one that was restored. */
  begin(run: Run) {
    if (this.run && this.run.chapter !== run.chapter) {
      this.past.push({ ...this.run, moves: this.made.join(" ") })
      saves.savePast(this.past)
    }
    // A copy, since the book and flags change as the chapter goes on.
    this.run = structuredClone(run)
    this.made = []
    this.last = performance.now()
    const { idle, moves } = this.old
    this.old = { idle: 0, moves: [] }
    if (this.clock.virtual) return
    if (moves.length > 0 || this.onStep) void this.catchUp(moves, idle)
    else this.save()
  }

  /** Has the next chapter to begin play these moves. */
  restore({ idle = 0, moves = "" }: Pick<Run, "idle" | "moves">) {
    this.past = saves.past()
    this.old = { idle, moves: [] }
    try {
      this.old.moves = decode(moves)
    } catch (error) {
      this.host.log(`-- cannot resume: ${String(error)}`)
    }
  }

  /** The night so far, as a line for the log. */
  tape() {
    const idle = Math.round(
      Math.min(LONGEST, (performance.now() - this.last) / 100),
    )
    return writeRuns([
      ...this.past,
      ...(this.run ? [{ ...this.run, idle }] : []),
    ])
  }

  private record(
    kind: MoveKind,
    mark: string,
    value: string,
    at = performance.now(),
  ) {
    if (this.clock.virtual) return
    const after = (at - this.last) / 100
    this.made.push(encode({ after, kind, mark, value }))
    this.last = Math.max(this.last, at)
    this.save()
  }

  private save() {
    if (!this.run) return
    this.run.moves = this.made.join(" ")
    saves.save(this.run)
  }

  private fits({ kind }: Move) {
    if (["hear", "level", "note", "pan"].includes(kind)) return true
    return kind === "look" ? this.canLook : this.asks(kind)
  }

  private play({ kind, value }: Move) {
    if (
      kind === "hear" ||
      kind === "level" ||
      kind === "look" ||
      kind === "pan"
    )
      this.host.replay(kind, value)
    else if (kind !== "note") this.answer(kind, value)
  }

  /** Goes on from a free look that the old moves know nothing of. */
  private pass() {
    const mark = this.gates.get("done")?.mark ?? FREE
    this.made.push(encode({ after: 0, kind: "done", mark, value: "" }))
    this.answer("done")
  }

  /** Plays old moves at once, through the same story, to get back to a spot. */
  private async catchUp(moves: Move[], idle: number) {
    const { clock } = this
    this.host.catchingUp(true)
    const started = clock.start()
    let last = clock.now()
    let index = 0
    let lost = ""
    try {
      await started
      for (const move of moves) {
        const reach = () =>
          clock.until(
            () => this.fits(move) || this.asks("done"),
            last + move.after * 100,
          )
        let there = await reach()
        // The story did not stop here to look around when this was made.
        while (there && !this.fits(move)) {
          this.pass()
          await clock.settle()
          there = await reach()
        }
        const gate =
          move.kind === "look" ? undefined : this.gates.get(move.kind)
        const mark = gate?.mark ?? move.mark
        const same =
          mark === move.mark ||
          REWORDABLE.has(move.kind) ||
          askedBefore(gate?.prompt ?? "").some(
            (asked) => fingerprint(asked) === move.mark,
          )
        if (!there || !same) {
          lost = `${move.kind} ${move.value}`
          break
        }
        await this.onStep?.({
          index,
          kind: move.kind,
          prompt: gate?.prompt ?? "",
          value: move.value,
        })
        last = clock.now()
        this.play(move)
        this.made.push(encode({ ...move, mark }))
        index++
        await clock.settle()
      }
      if (this.onStep) {
        if (!lost) await clock.until(() => true, last + idle * 100)
        await this.onStep({
          index,
          kind: "now",
          prompt: lost && `lost: the story has changed before "${lost}"`,
          value: "",
        })
      }
    } finally {
      clock.stop()
      this.last = performance.now()
      this.host.catchingUp(false)
      this.save()
    }
    this.host.log(
      lost
        ? `-- resumed at move ${index} of ${moves.length}: the story has changed before "${lost}"`
        : `-- resumed at move ${index}`,
    )
  }
}
