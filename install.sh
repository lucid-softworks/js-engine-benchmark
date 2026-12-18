#!/usr/bin/env bash
set -euo pipefail
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) target=x86_64-unknown-linux-gnu ;;
  Linux-aarch64) target=aarch64-unknown-linux-gnu ;;
  Darwin-arm64) target=aarch64-apple-darwin ;;
  Darwin-x86_64) target=x86_64-apple-darwin ;;
  *) echo "Unsupported host" >&2; exit 1 ;;
esac
stable_version() {
  npm view "$1" versions --json | node -e '
    const versions = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
    const stable = versions.filter(v => /^\d+\.\d+\.\d+$/.test(v)).at(-1);
    if (!stable) process.exit(1);
    console.log(stable);
  '
}
npm ci --prefix fixtures/vite-react --no-audit --no-fund
npm ci --prefix fixtures/apps --ignore-scripts --no-audit --no-fund
mkdir -p .tools/bin
node_version=$(stable_version node)
bun_version=$(stable_version bun)
npm install --prefix .tools --no-save --no-audit --no-fund "node@$node_version" "bun@$bun_version"
for name in node bun; do
  ln -sf "../node_modules/.bin/$name" ".tools/bin/$name"
  ".tools/bin/$name" --version
done
asset="lumen-cli-$target"
repo=lucid-softworks/lumen
digest=$(gh api "repos/$repo/releases/tags/nightly" --jq ".assets[] | select(.name == \"$asset\") | .digest")
tmp=$(mktemp .tools/lumen.XXXXXX)
trap 'rm -f "$tmp"' EXIT
gh release download nightly -R "$repo" -p "$asset" -O "$tmp" --clobber
node -e '
  const hash = require("node:crypto").createHash("sha256");
  hash.update(require("node:fs").readFileSync(process.argv[1]));
  if ("sha256:" + hash.digest("hex") !== process.argv[2]) throw Error("Lumen checksum mismatch");
' "$tmp" "$digest"
chmod +x "$tmp"
mv -f "$tmp" .tools/bin/lumen
.tools/bin/lumen --version
