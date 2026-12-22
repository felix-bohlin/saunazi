import type { Command } from "../src/sim/types.ts"

export type ApiErrorCode =
  | "busy"
  | "credentials"
  | "expired"
  | "finished"
  | "invalid"
  | "locked"
  | "mismatch"
  | "network"
  | "notFound"
  | "server"
  | "taken"
  | "tooFast"
  | "unauthorized"

export type ApiError = { error: ApiErrorCode; retryAfter?: number }

export type Account = { username: string }

export type MeResponse = { user: Account | null }

export type StartRunRequest = { night: number; version: string }
export type StartRunResponse = { runId: string; seed: number }

export type FinishRunRequest = {
  commands: [number, Command][]
  score: number
  ticks: number
}

export type Placement = {
  best: number
  board: string
  improved: boolean
  rank: number
}

export type FinishRunResponse = {
  placement: Placement | null
  score: number
  stars: number
}

export type ClaimRunResponse = { placement: Placement }

export type LeaderboardEntry = { rank: number; score: number; username: string }

export type LeaderboardResponse = {
  board: string
  entries: LeaderboardEntry[]
  me: LeaderboardEntry | null
}
