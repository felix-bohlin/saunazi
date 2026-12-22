import type { NightDef } from "../../shared/nights.ts"
import { ALLY_COOLDOWN, updateAllies, useAlly } from "./allies.ts"
import {
  closingTime,
  presentGuests,
  spawnGuests,
  updateGuests,
} from "./guests.ts"
import { commandHost, createHost, updateHost } from "./host.ts"
import { DT, TICK_RATE } from "./layout.ts"
import { spawnWaves, updateNazis } from "./nazis.ts"
import { createRng } from "./rng.ts"
import { createSauna, updateSauna } from "./sauna.ts"
import { createTradition, startDance, updateTraditions } from "./traditions.ts"
import type { Command, NightState } from "./types.ts"
import {
  forecast,
  SNOW_COLD,
  sunshine,
  updateWeather,
  weatherAt,
} from "./weather.ts"
import { addVibe, seconds } from "./world.ts"

export const START_VIBE = 60

export const createNight = (night: NightDef, seed: number): NightState => {
  const outlook = forecast(night.season, seed)
  const weather = weatherAt(outlook, 0)
  return {
    allies: night.allies.map((kind) => ({
      cooldown: ALLY_COOLDOWN[kind] / 3,
      kind,
    })),
    effects: { mooseLeft: 0, nagLeft: 0, playlistLeft: 0 },
    endlessNextWaveAt: 35,
    ended: null,
    events: [],
    forecast: outlook,
    guests: [],
    host: createHost(),
    nazis: [],
    nextGuestAt: 1.5,
    nextId: 1,
    night,
    objects: [],
    rainFill: 0,
    rng: createRng(seed),
    sauna: createSauna(),
    score: 0,
    seed,
    stats: {
      anticsLanded: 0,
      anticsStopped: 0,
      guestsHappy: 0,
      guestsServed: 0,
      guestsUnhappy: 0,
      logs: 0,
      requestsMet: 0,
      steamedOut: 0,
      throws: 0,
    },
    sun: sunshine(night, weather, 0),
    supplies: {
      basket: night.basket,
      beer: night.beer,
      bucket: night.bucket,
      ice: 0,
      woodpile: night.woodpile,
    },
    tick: 0,
    tradition: createTradition(night),
    vibe: START_VIBE,
    wavesSpawned: 0,
    weather,
  }
}

export const applyCommand = (s: NightState, command: Command) => {
  if (s.ended) return
  if (command.type === "ally") useAlly(s, command.ally)
  else if (command.type === "pole") startDance(s)
  else commandHost(s, command)
}

const updateVibe = (s: NightState) => {
  const guests = presentGuests(s)
  const target =
    guests.length === 0
      ? 55
      : guests.reduce((sum, guest) => sum + guest.chill, 0) / guests.length
  s.vibe += (target - s.vibe) * 0.05 * DT
  const gramophones =
    s.effects.playlistLeft > 0
      ? 0
      : s.objects.filter((object) => object.kind === "gramophone").length
  addVibe(s, (-gramophones * 1 + (s.effects.playlistLeft > 0 ? 0.4 : 0)) * DT)
}

const updateScore = (s: NightState) => {
  const multiplier = 0.5 + s.vibe / 100
  for (const guest of presentGuests(s)) {
    if (guest.state === "enter" || guest.state === "wait") continue
    s.score += (guest.chill / 100) * multiplier * DT
  }
}

export const step = (s: NightState, commands: Command[] = []) => {
  s.events = []
  if (s.ended) return s
  for (const command of commands) applyCommand(s, command)
  s.tick++
  updateWeather(s)
  updateSauna(
    s.sauna,
    s.night,
    s.night.outsideTemp - SNOW_COLD * s.weather.snow,
  )
  s.supplies.ice = Math.min(1, s.supplies.ice + s.night.iceRate * DT)
  spawnGuests(s)
  spawnWaves(s)
  updateTraditions(s)
  updateAllies(s)
  updateHost(s)
  updateGuests(s)
  updateNazis(s)
  updateVibe(s)
  updateScore(s)
  if (s.vibe <= 0) s.ended = "vibe"
  else if (seconds(s) >= s.night.duration) {
    s.ended = "time"
    closingTime(s)
  }
  return s
}

export const timeLeft = (s: NightState) =>
  Math.max(0, s.night.duration - seconds(s))

export const starsFor = (night: NightDef, score: number) =>
  night.stars.filter((threshold) => score >= threshold).length

export type Replay = {
  commands: [number, Command][]
  night: number
  seed: number
}

export const runReplay = (
  night: NightDef,
  seed: number,
  commands: [number, Command][],
  maxTicks = 60 * 60 * TICK_RATE,
) => {
  const s = createNight(night, seed)
  let index = 0
  while (!s.ended && s.tick < maxTicks) {
    const due: Command[] = []
    while (
      index < commands.length &&
      (commands[index]?.[0] ?? Infinity) <= s.tick
    ) {
      const entry = commands[index]
      if (entry) due.push(entry[1])
      index++
    }
    step(s, due)
  }
  return s
}
