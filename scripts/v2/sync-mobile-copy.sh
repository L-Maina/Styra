#!/bin/sh
# One copy catalogue for web and mobile: copy/en.json is the source; the Flutter app bundles a copy.
set -e
cd "$(dirname "$0")/../.."
cp copy/en.json apps/styra/assets/copy/en.json
echo "Synced copy/en.json -> apps/styra/assets/copy/en.json"
