# Launch on Hostinger (shared Node hosting)

The proven path for a Next.js 16 site on Hostinger's Node.js hosting, using
the Hostinger connector (MCP). The same bundle works on any host that runs
`node start.js`.

## Contents
1. Domain and website
2. next.config essentials
3. Build and bundle locally
4. Upload and start
5. Environment variables
6. Verify, then purge the CDN
7. SSL, www and HTTPS
8. Gotchas

## 1. Domain and website

- Confirm which domains the client really owns (`domains` list). A domain
  "available" in a search isn't theirs; a domain registered elsewhere for
  decades isn't either. Free domains bundled with a plan (e.g. a `.site`) are
  claimed by the client in hPanel.
- Create the Node.js website for the domain; app type "other", entry
  `start.js`, Node 22.
- Don't delete old websites on the account unless asked.

## 2. next.config essentials

```ts
output: "standalone",
poweredByHeader: false,
async headers() {
  return [
    { source: "/:path*", headers: [
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
    ]},
    // Media names aren't content-hashed: browsers keep them a week, the CDN a year.
    { source: "/media/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, s-maxage=31536000, stale-while-revalidate=86400" }] },
  ];
},
async redirects() {
  return [{ source: "/:path*", has: [{ type: "host", value: "www.example.com" }],
            destination: "https://example.com/:path*", permanent: true }];
},
```

## 3. Build and bundle locally

Shared hosting often has an old glibc (< 2.29): Next's native SWC can't
build there. Build on your machine and ship the standalone output:

```bash
npx next build
scripts/standalone-bundle.sh /path/to/site-bundle.zip
```

The script copies `.next/standalone`, `.next/static`, `public`, removes the
macOS `sharp` binaries and any `.env*`, writes `start.js`
(`HOSTNAME=0.0.0.0`, `NODE_ENV=production`, `require("./server.js")`) and a
`package.json` whose build script only echoes.

## 4. Upload and start

1. `hosting_files_generate-upload-url` (username, domain) → a TUS URL and two
   auth keys.
2. Upload the zip with TUS (POST to create with `Upload-Length`, then PATCH
   the bytes with `Upload-Offset: 0`, headers `X-Auth`, `X-Auth-Rest`,
   `Tus-Resumable: 1.0.0`), path `public_html/<zip>?override=true`.
3. `hosting_nodejs_start-build` with `source_type: "archive"`,
   `archive_path: "<zip>"`, `app_type: "other"`, `entry_file: "start.js"`,
   `node_version: 22`, `build_script: "build"`.

## 5. Environment variables

- `hosting_nodejs_replace-environment-variables` **replaces the whole set**:
  always send every key (list shows masked values only, never copy those).
  It restarts the app.
- Set `SITE_URL=https://<domain>` (sitemap, canonical, OG), plus any service
  keys. Never commit or bundle `.env` files.

## 6. Verify, then purge the CDN

- Poll the origin directly until the new `BUILD_ID` appears in the HTML:
  `curl -sk --resolve <domain>:443:<origin-ip> https://<domain>/ | grep <BUILD_ID>`
  (usually 50–90 s).
- Then `hosting_cache_clear` (scope all): the CDN keeps HTML for a long time
  and will serve the old build otherwise. Re-check the public URL serves the
  new `BUILD_ID`.
- Check new media URLs answer 200 with the expected size, and that pages
  meant to be dynamic report `x-hcdn-cache-status: DYNAMIC`.

## 7. SSL, www and HTTPS

- SSL (Let's Encrypt) is issued automatically once the registry has published
  the domain; a brand-new domain can take a while. "Not secure" right after
  launch usually means the certificate isn't out yet, or the CDN is serving a
  cached HTTP page (purge).
- HSTS + the www → bare redirect in next.config give one canonical HTTPS
  address.

## 8. Gotchas

- Stale CDN after every deploy: always purge.
- Changed media under the same file name stays stale for a year: rename.
- Shared hosts limit processes: one Node app per site.
- Email: free mailbox offers vary by region and can turn out paid; tell the
  client immediately instead of continuing.
