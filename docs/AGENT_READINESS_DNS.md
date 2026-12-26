# DNS for AI Discovery (DNS-AID) Record Template

DNS-AID records are published in your authoritative DNS zone (not inside Next.js) so AI agents and scanners such as `isitagentready.com` can discover your MCP server and ARD catalog via DNS-over-HTTPS (RFC 9460 / `draft-mozleywilliams-dawn-dnsaid`).

Replace `shop.pilab.hu` with your storefront domain if deploying another tenant/store.

## Recommended DNS Records

```dns
; ServiceMode SVCB record for the storefront MCP endpoint
mcp.shop.pilab.hu.                3600 IN SVCB 1 shop.pilab.hu. alpn=h2,h3 proto=mcp path=/mcp

; AliasMode SVCB record pointing _mcp._agents at the agent name
_mcp._agents.shop.pilab.hu.       3600 IN SVCB 0 mcp.shop.pilab.hu.

; Agent catalog index (ARD / AI Catalog)
_index._agents.shop.pilab.hu.     3600 IN SVCB 1 shop.pilab.hu. alpn=h2,h3 well-known=ai-catalog.json

; Optional TXT pointer read by ARD clients (spec §5.1)
_catalog._agents.shop.pilab.hu.   3600 IN TXT "url=https://shop.pilab.hu/.well-known/ai-catalog.json"
```

## Notes

- Keep `alpn` strictly to HTTP ALPN identifiers (`h2`, `h3`) — never put `mcp` or `a2a` inside `alpn`.
- Do not list experimental keys (`proto`, `path`, `well-known`) inside `mandatory` until IANA assigns code points.
- If your DNS provider does not yet accept `proto`/`well-known` keywords by name, use RFC 9460 private-use `keyNNNNN` syntax or consult your provider's SVCB documentation.
- Enable **DNSSEC** signing on the parent zone (`pilab.hu`).
- Verify propagation with:
  ```bash
  dig +short SVCB _mcp._agents.shop.pilab.hu
  dig +short SVCB _index._agents.shop.pilab.hu
  dig +short TXT _catalog._agents.shop.pilab.hu
  ```

## Edge `Vary: Accept` Header for HTML Responses

Next.js 16.2.2 App Router (`app-page-turbo.runtime.prod.js`) overwrites the `Vary` header on HTML page responses with `rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept-Encoding`, even when `Vary: Accept` is set in `proxy.ts` or `next.config.mjs`.

Markdown responses served via `/api/agent-markdown` (when a client sends `Accept: text/markdown`) **do** return `Vary: Accept`. Because dynamic HTML responses already carry `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`, shared caches will not serve HTML to Markdown clients.

To satisfy external scanners that explicitly check for `Vary: Accept` on `text/html` responses as well, append it at your edge/ingress layer:

- **Traefik Ingress middleware (`Middleware` CRD):**
  ```yaml
  apiVersion: traefik.io/v1alpha1
  kind: Middleware
  metadata:
    name: pishop-vary-accept
  spec:
    headers:
      customResponseHeaders:
        Vary: "Accept, Accept-Encoding"
  ```
  Note: If you want to preserve Next.js's existing RSC `Vary` tokens alongside `Accept`, use a Traefik plugin or Cloudflare Response Header Transform Rule that appends `Accept` instead of replacing `Vary`.
- **Cloudflare:** Enable **Markdown for Agents** or add a Response Header Transform Rule appending `Accept` to `Vary` on HTML responses (or set `Vary: Accept` when the header does not already include `Accept`).
