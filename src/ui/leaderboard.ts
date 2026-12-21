import { ENDLESS, NIGHTS } from "../../shared/nights.ts"
import type { Account, LeaderboardEntry } from "../../shared/api.ts"
import { boardFor, CAMPAIGN_BOARD } from "../../shared/score.ts"
import { language, t, type MessageKey } from "../i18n/index.ts"
import * as api from "../net/api.ts"
import { $, html } from "./dom.ts"

export type LeaderboardHooks = {
  account: () => Account | null
  onBack: () => void
  onLogin: () => void
  onLogout: () => void
}

type Status = "empty" | "loading" | "offline" | null

const boardLabel = (board: string) => {
  if (board === CAMPAIGN_BOARD) return t("board.campaign")
  if (board === boardFor("endless", ENDLESS.id)) return t("night.name.0")
  const night = Number(board.split(":")[1])
  return `${t("night.label", { night })} · ${t(`night.name.${night}` as MessageKey)}`
}

const BOARD_IDS = [
  CAMPAIGN_BOARD,
  ...NIGHTS.map((night) => boardFor("campaign", night.id)),
  boardFor("endless", ENDLESS.id),
]

export class LeaderboardScreen {
  readonly root: HTMLElement
  private board = CAMPAIGN_BOARD
  private entries: LeaderboardEntry[] = []
  private me: LeaderboardEntry | null = null
  private request = 0
  private status: Status = null
  private readonly hooks: LeaderboardHooks

  constructor(hooks: LeaderboardHooks) {
    this.hooks = hooks
    this.root = html(`
      <section class="screen nights board layer" hidden aria-labelledby="board-title">
        <header class="nights-header">
          <button class="ui-button ui-outlined ui-small" type="button" data-back data-label="menu.back"></button>
          <h2 id="board-title" data-label="board.title"></h2>
          <div class="board-account" data-account></div>
        </header>
        <div class="board-body">
          <div class="ui-field ui-dense board-select">
            <label class="ui-label" for="board-select" data-label="board.label"></label>
            <span class="ui-field-container">
              <select id="board-select"><button><selectedcontent></selectedcontent></button></select>
            </span>
          </div>
          <div class="board-scroll" role="region" tabindex="0" aria-labelledby="board-title">
            <table class="ui-table ui-dense ui-sticky-header">
              <caption class="ui-sr-only" data-caption></caption>
              <thead>
                <tr>
                  <th scope="col" class="ui-numeric" data-label="board.rank"></th>
                  <th scope="col" data-label="board.player"></th>
                  <th scope="col" class="ui-numeric" data-label="board.score"></th>
                </tr>
              </thead>
              <tbody data-rows></tbody>
            </table>
            <p class="board-status" role="status" data-status></p>
          </div>
        </div>
      </section>`)
    $(this.root, "[data-back]").addEventListener("click", () => hooks.onBack())
    const select = $<HTMLSelectElement>(this.root, "select")
    select.addEventListener("change", () => {
      this.board = select.value
      void this.load()
    })
    $(this.root, "[data-account]").addEventListener("click", (event) => {
      const button = (event.target as Element).closest<HTMLElement>(
        "[data-action]",
      )
      if (button?.dataset["action"] === "login") hooks.onLogin()
      if (button?.dataset["action"] === "logout") hooks.onLogout()
    })
  }

  get hidden() {
    return this.root.hidden
  }

  show(board = this.board) {
    this.board = BOARD_IDS.includes(board) ? board : CAMPAIGN_BOARD
    this.root.hidden = false
    this.translate()
    void this.load()
    $(this.root, "select").focus()
  }

  hide() {
    this.request += 1
    this.root.hidden = true
  }

  refresh() {
    if (!this.root.hidden) void this.load()
  }

  translate() {
    for (const element of this.root.querySelectorAll<HTMLElement>(
      "[data-label]",
    ))
      element.textContent = t(element.dataset["label"] as MessageKey)
    const select = $<HTMLSelectElement>(this.root, "select")
    const options = BOARD_IDS.map((id) => {
      const option = document.createElement("option")
      option.value = id
      option.textContent = boardLabel(id)
      return option
    })
    select.replaceChildren(
      ...[...select.children].filter((child) => child.tagName === "BUTTON"),
      ...options,
    )
    select.value = this.board
    $(this.root, "[data-caption]").textContent = boardLabel(this.board)
    this.renderAccount()
    this.render()
  }

  renderAccount() {
    const account = this.hooks.account()
    const element = $(this.root, "[data-account]")
    if (account) {
      element.replaceChildren(
        html('<span class="board-user"></span>'),
        html(
          '<button class="ui-button ui-text ui-small" type="button" data-action="logout"></button>',
        ),
      )
      $(element, ".board-user").textContent = t("account.signedIn", {
        name: account.username,
      })
      $(element, "button").textContent = t("account.logout")
    } else {
      element.replaceChildren(
        html(
          '<button class="ui-button ui-outlined ui-small" type="button" data-action="login"></button>',
        ),
      )
      $(element, "button").textContent = t("account.login")
    }
  }

  private async load() {
    const id = ++this.request
    this.status = "loading"
    this.entries = []
    this.me = null
    $(this.root, "[data-caption]").textContent = boardLabel(this.board)
    this.render()
    const result = await api.leaderboard(this.board)
    if (id !== this.request) return
    if (result.ok) {
      this.entries = result.value.entries
      this.me = result.value.me
      this.status = this.entries.length === 0 ? "empty" : null
    } else this.status = "offline"
    this.render()
  }

  private render() {
    const account = this.hooks.account()
    const format = new Intl.NumberFormat(language() === "sv" ? "sv-SE" : "en")
    const row = (entry: LeaderboardEntry, gap = false) => {
      const tr = html(
        '<tr><td class="ui-numeric"></td><td></td><td class="ui-numeric"></td></tr>',
      )
      const [rank, name, score] = tr.children
      if (rank) rank.textContent = String(entry.rank)
      if (name) name.textContent = entry.username
      if (score) score.textContent = format.format(entry.score)
      if (account && entry.username === account.username) {
        tr.classList.add("is-me")
        tr.setAttribute("aria-current", "true")
      }
      if (gap) tr.classList.add("is-gap")
      return tr
    }
    const rows = this.entries.map((entry) => row(entry))
    const listed = this.entries.some(
      (entry) => entry.username === this.me?.username,
    )
    if (this.me && !listed) rows.push(row(this.me, true))
    $(this.root, "[data-rows]").replaceChildren(...rows)
    $(this.root, "[data-status]").textContent = this.status
      ? t(`board.${this.status}`)
      : ""
  }
}
