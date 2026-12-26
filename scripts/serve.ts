import { execFileSync, spawn } from "node:child_process"

/** Runs the game that is checked out, for the scripts that take pictures of it. */
export const serve = async (port: string) => {
  execFileSync("pnpm", ["build:sprites"], { stdio: "ignore" })
  const server = spawn(
    "node_modules/.bin/vite",
    ["dev", "--port", port, "--strictPort"],
    { stdio: "ignore" },
  )
  const url = `http://localhost:${port}`
  for (let tries = 0; tries < 100; tries++) {
    if (server.exitCode !== null) break
    const up = await fetch(url).then(
      (response) => response.ok,
      () => false,
    )
    if (up) return { stop: () => server.kill(), url }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  server.kill()
  throw new Error(`The game did not start on port ${port}`)
}
