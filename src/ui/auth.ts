import {
  normalizeUsername,
  pinProblem,
  usernameProblem,
} from "../../shared/accounts.ts"
import type { Account } from "../../shared/api.ts"
import { t, type MessageKey } from "../i18n/index.ts"
import * as api from "../net/api.ts"
import { $, html } from "./dom.ts"

export type AuthMode = "login" | "signup"

export const errorMessage = (failure: api.Failure) => {
  if (failure.error === "locked")
    return t("account.error.locked", {
      minutes: Math.max(1, Math.ceil((failure.retryAfter ?? 60) / 60)),
    })
  const known: Partial<Record<api.Failure["error"], MessageKey>> = {
    busy: "account.error.busy",
    credentials: "account.error.credentials",
    invalid: "account.error.invalid",
    network: "account.error.network",
    taken: "account.error.taken",
  }
  return t(known[failure.error] ?? "account.error.server")
}

export class AuthDialog {
  readonly root: HTMLDialogElement
  private account: Account | null = null
  private busy = false
  private mode: AuthMode = "login"
  private resolve: ((account: Account | null) => void) | null = null

  constructor() {
    this.root = html(`
      <dialog class="ui-dialog ui-elevated auth-dialog" aria-labelledby="auth-title" closedby="any">
        <div class="ui-header">
          <h2 id="auth-title" data-label="account.title"></h2>
          <p data-label="account.intro"></p>
        </div>
        <div class="ui-content">
          <form class="ui-form" id="auth-form" novalidate>
            <div class="ui-toggle-group" role="radiogroup" data-label-aria="account.title">
              <label class="ui-toggle-button"><input type="radio" name="mode" value="login" checked><span data-label="account.login"></span></label>
              <label class="ui-toggle-button"><input type="radio" name="mode" value="signup"><span data-label="account.signup"></span></label>
            </div>
            <div class="ui-callout ui-critical" role="alert" hidden data-error><div class="ui-content"></div></div>
            <div class="ui-field">
              <label class="ui-label" for="auth-name" data-label="account.name"></label>
              <span class="ui-field-container">
                <input id="auth-name" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="16" required aria-describedby="auth-name-hint">
              </span>
              <span class="ui-end-text" id="auth-name-hint" data-hint="name"></span>
            </div>
            <div class="ui-field">
              <label class="ui-label" for="auth-pin" data-label="account.pin"></label>
              <span class="ui-field-container">
                <input id="auth-pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="current-password" maxlength="8" required aria-describedby="auth-pin-hint">
              </span>
              <span class="ui-end-text" id="auth-pin-hint" data-hint="pin"></span>
            </div>
          </form>
        </div>
        <div class="ui-footer">
          <div class="ui-actions">
            <button class="ui-button ui-outlined" type="button" data-cancel data-label="account.cancel"></button>
            <button class="ui-button ui-filled ui-primary" type="submit" form="auth-form" data-submit></button>
          </div>
        </div>
      </dialog>`) as HTMLDialogElement
    const form = $<HTMLFormElement>(this.root, "form")
    form.addEventListener("change", (event) => {
      const target = event.target as HTMLInputElement
      if (target.name === "mode") this.setMode(target.value as AuthMode)
    })
    form.addEventListener("input", (event) => {
      const target = event.target as HTMLInputElement
      if (target.name === "username" || target.name === "pin")
        this.setFieldError(target.name === "pin" ? "pin" : "name", null)
    })
    form.addEventListener("submit", (event) => {
      event.preventDefault()
      void this.submit()
    })
    $(this.root, "[data-cancel]").addEventListener("click", () =>
      this.root.close(),
    )
    this.root.addEventListener("close", () => {
      const resolve = this.resolve
      this.resolve = null
      resolve?.(this.account)
    })
  }

  open(mode: AuthMode = "login") {
    this.resolve?.(null)
    this.account = null
    this.busy = false
    $<HTMLFormElement>(this.root, "form").reset()
    for (const key of ["name", "pin"] as const) this.setFieldError(key, null)
    this.showError(null)
    this.setMode(mode)
    this.translate()
    this.root.showModal()
    $(this.root, "#auth-name").focus()
    return new Promise<Account | null>((resolve) => {
      this.resolve = resolve
    })
  }

  translate() {
    for (const element of this.root.querySelectorAll<HTMLElement>(
      "[data-label]",
    ))
      element.textContent = t(element.dataset["label"] as MessageKey)
    for (const element of this.root.querySelectorAll<HTMLElement>(
      "[data-label-aria]",
    ))
      element.setAttribute(
        "aria-label",
        t(element.dataset["labelAria"] as MessageKey),
      )
    for (const field of ["name", "pin"] as const) {
      const hint = $(this.root, `[data-hint="${field}"]`)
      if (!hint.dataset["error"]) hint.textContent = this.hint(field)
    }
    $(this.root, "[data-submit]").textContent = t(
      this.mode === "signup" ? "account.create" : "account.login",
    )
  }

  private setMode(mode: AuthMode) {
    this.mode = mode
    $<HTMLInputElement>(this.root, `input[value="${mode}"]`).checked = true
    $(this.root, "#auth-pin").setAttribute(
      "autocomplete",
      mode === "signup" ? "new-password" : "current-password",
    )
    $(this.root, "form").dataset["mode"] = mode
    this.showError(null)
    this.translate()
  }

  private setFieldError(field: "name" | "pin", message: string | null) {
    const input = $(this.root, `#auth-${field}`)
    const hint = $(this.root, `[data-hint="${field}"]`)
    if (message) {
      input.setAttribute("aria-invalid", "true")
      hint.dataset["error"] = "true"
      hint.textContent = message
    } else {
      input.removeAttribute("aria-invalid")
      delete hint.dataset["error"]
      hint.textContent = this.hint(field)
    }
  }

  private hint(field: "name" | "pin") {
    if (field === "name") return t("account.nameHint")
    return t(this.mode === "signup" ? "account.pinHintNew" : "account.pinHint")
  }

  private showError(message: string | null) {
    const callout = $(this.root, "[data-error]")
    callout.hidden = message === null
    $(callout, ".ui-content").textContent = message ?? ""
  }

  private async submit() {
    if (this.busy) return
    const nameInput = $<HTMLInputElement>(this.root, "#auth-name")
    const pinInput = $<HTMLInputElement>(this.root, "#auth-pin")
    const username = normalizeUsername(nameInput.value)
    const pin = pinInput.value
    const nameIssue = usernameProblem(username)
    const pinIssue = pinProblem(pin)
    this.showError(null)
    this.setFieldError(
      "name",
      nameIssue && t(`account.error.${nameIssue}` as MessageKey),
    )
    this.setFieldError(
      "pin",
      pinIssue && t(`account.error.pin.${pinIssue}` as MessageKey),
    )
    if (nameIssue || pinIssue) {
      ;(nameIssue ? nameInput : pinInput).focus()
      return
    }
    this.setBusy(true)
    const result = await (this.mode === "signup" ? api.signup : api.login)(
      username,
      pin,
    )
    this.setBusy(false)
    if (result.ok && result.value.user) {
      this.account = result.value.user
      this.root.close()
      return
    }
    if (!result.ok && result.error === "taken") {
      this.setFieldError("name", t("account.error.taken"))
      nameInput.focus()
      return
    }
    this.showError(
      errorMessage(result.ok ? { error: "server", ok: false } : result),
    )
    if (!result.ok && result.error === "credentials") pinInput.select()
  }

  private setBusy(busy: boolean) {
    this.busy = busy
    const submit = $<HTMLButtonElement>(this.root, "[data-submit]")
    submit.setAttribute("aria-disabled", String(busy))
    submit.setAttribute("aria-busy", String(busy))
  }
}
