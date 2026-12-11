#!/usr/bin/env bash
# Packs a Next.js `output: "standalone"` build into one zip that runs on shared
# Node hosting (Hostinger and similar) without building on the server.
# Why: shared hosts often have an old glibc, so Next's native SWC can't build
# there; a locally built standalone bundle needs only `node start.js`.
# Usage (from the project root, after `npx next build`):
#   standalone-bundle.sh out.zip
set -euo pipefail
ZIP="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
B="$(mktemp -d)/bundle"
cp -R .next/standalone "$B"
mkdir -p "$B/.next" && cp -R .next/static "$B/.next/static"
[ -d public ] && cp -R public "$B/public"
# Native image binaries for the build machine are useless on Linux servers.
rm -rf "$B"/node_modules/@img/sharp-darwin-* "$B"/node_modules/@img/sharp-libvips-darwin-*
# Never ship local secrets.
find "$B" -maxdepth 1 -name ".env*" -delete
cat > "$B/start.js" <<'JS'
process.env.HOSTNAME = "0.0.0.0";
process.env.NODE_ENV = "production";
require("./server.js");
JS
# The project's package.json with a build step that does nothing (the host
# runs `npm run build`) and start = node start.js. Dependencies are kept, as
# in the deploy that was proven on Hostinger.
node -e '
const p=require("./package.json");
const out={name:p.name,version:p.version,private:true,scripts:{build:"echo prebuilt bundle: nothing to build",start:"node start.js"},dependencies:p.dependencies||{}};
require("fs").writeFileSync(process.argv[1], JSON.stringify(out,null,2));
' "$B/package.json"
echo "build id: $(cat .next/BUILD_ID)"
rm -f "$ZIP" && (cd "$B" && zip -qry "$ZIP" . -x "*.DS_Store")
ls -la "$ZIP"
