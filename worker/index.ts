export default {
  fetch(request) {
    const { pathname } = new URL(request.url)
    return pathname === "/api/health"
      ? Response.json({ ok: true })
      : Response.json({ error: "notFound" }, { status: 404 })
  },
} satisfies ExportedHandler
