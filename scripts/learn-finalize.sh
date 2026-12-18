#!/usr/bin/env bash
# SPEC-0004 t1. Run the maintainer's version, even from a historical batch checkout.
set -euo pipefail
here=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
cd "$(git rev-parse --show-toplevel)"
export GIT_NO_REPLACE_OBJECTS=1
exec node "$here/lib/learn-finalize.mjs" "$@"
