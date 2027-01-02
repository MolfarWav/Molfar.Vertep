#!/usr/bin/env bash
# Start a throwaway Molfar Vertep with a fake model, ready for Playwright.
#   .claude/skills/browser-check/start.sh [WORK] [ENGINE_PORT] [MOCK_PORT]
# WORK defaults to /tmp/molfar-vertep-check; it is wiped first. Writes $WORK/env
# (source it), copies pw.mjs there and installs playwright-core there once.
# Optional, a real model beside the mock (issues #141, #174):
#   REAL_MODEL=deepseek/deepseek-v4.1-flash  the model id; without it nothing below happens
#   REAL_BASE_URL   OpenAI-compatible base (default: the NanoGPT subscription endpoint)
#   REAL_KEY        the key; default NANOGPT_API_KEY from the environment or the ask-model keys.env
#                   (this repo's copy, then ~/.claude/skills/ask-model/keys.env). It goes to the
#                   engine on stdin, never to argv, $WORK/env or a log.
#   REAL_CONTEXT    context window to declare (default 128000)
# With REAL_MODEL set, the real model is the only shown one and MODEL_REF points at it
# (MOCK_MODEL_REF keeps the mock's ref; the mock still serves embeddings).
# Optional MOCK_CONTEXT: the context window of the mock model (default 32000: up to that Molfar takes his short prompt and fewer tools)
# Optional ROLEPLAY=<Roleplay checkout> installs the app through install-roleplay.sh and makes
# it the active app, so its contract (AGENTS.md, data/README.md) is in the workspace.
set -euo pipefail
SKILL="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$SKILL/../../.." && pwd)"
WORK="${1:-/tmp/molfar-vertep-check}"
PORT="${2:-8796}"
MOCK_PORT="${3:-8797}"
USER_NAME=molfar
PASS=test1234

[ -f "$WORK/env" ] && { "$SKILL/stop.sh" "$WORK" >/dev/null 2>&1 || true; }
rm -rf "$WORK/data" "$WORK/jar" "$WORK"/*.log
mkdir -p "$WORK"

# the client must be built: the engine serves client/dist and client-agent/dist
[ -f "$REPO/client-agent/dist/index.html" ] || (cd "$REPO" && bun run build:client >/dev/null)

MOCK_PORT=$MOCK_PORT bun run "$SKILL/mock-model.ts" > "$WORK/mock.log" 2>&1 < /dev/null &
MOCK_PID=$!
# exec: the subshell becomes the engine, so $! is its PID and no shell holds
# this script's stdout open (a pipe into `tail` would never close)
(cd "$REPO" && exec env DATA_DIR="$WORK/data" MOLFAR_VERTEP_PORT=$PORT MOLFAR_VERTEP_OPEN_BROWSER=false bun run src/index.ts) > "$WORK/engine.log" 2>&1 < /dev/null &
ENGINE_PID=$!

for _ in $(seq 1 60); do grep -q "setup=" "$WORK/engine.log" 2>/dev/null && break; sleep 1; done
TOKEN=$(grep -o "setup=[A-Za-z0-9_-]*" "$WORK/engine.log" | head -1 | cut -d= -f2)
[ -n "$TOKEN" ] || { echo "engine did not start; see $WORK/engine.log"; exit 1; }

URL="http://127.0.0.1:$PORT"
curl -sf -c "$WORK/jar" -b "$WORK/jar" -H 'content-type: application/json' -X POST "$URL/v1/auth/setup" \
  -d "{\"token\":\"$TOKEN\",\"username\":\"$USER_NAME\",\"password\":\"$PASS\"}" >/dev/null
CONN=$(curl -sf -c "$WORK/jar" -b "$WORK/jar" -H 'content-type: application/json' -H "origin: $URL" -X POST "$URL/v1/settings/connections" \
  -d "{\"name\":\"Mock\",\"api\":\"openai-completions\",\"baseUrl\":\"http://127.0.0.1:$MOCK_PORT/v1\",\"models\":[{\"id\":\"mock-model\",\"contextWindow\":${MOCK_CONTEXT:-32000}}],\"key\":\"sk-mock\"}" \
  | bun -e 'console.log(JSON.parse(await Bun.stdin.text()).connection.id)')
# without this the engine runs the first model it finds (often a provider
# from the environment), not the mock
echo "{\"shown\":[\"$CONN/mock-model\"]}" > "$WORK/data/users/$USER_NAME/models-shown.json"
MODEL_REF="$CONN/mock-model"

if [ -n "${REAL_MODEL:-}" ]; then
  REAL_BASE_URL="${REAL_BASE_URL:-https://nano-gpt.com/api/subscription/v1}"
  KEY="${REAL_KEY:-${NANOGPT_API_KEY:-}}"
  for f in "$REPO/.claude/skills/ask-model/keys.env" "$HOME/.claude/skills/ask-model/keys.env"; do
    [ -n "$KEY" ] && break
    [ -f "$f" ] && KEY=$(grep -m1 '^NANOGPT_API_KEY=' "$f" | cut -d= -f2- | tr -d '"' || true)
  done
  [ -n "$KEY" ] || { echo "REAL_MODEL set but no key: set REAL_KEY or NANOGPT_API_KEY"; exit 1; }
  # the JSON with the key is built in bun from the environment and piped to curl's stdin
  REAL_CONN=$(REAL_KEY="$KEY" REAL_BASE_URL="$REAL_BASE_URL" REAL_MODEL="$REAL_MODEL" REAL_CONTEXT="${REAL_CONTEXT:-128000}"     bun -e 'const e=process.env; console.log(JSON.stringify({name:"Real",api:"openai-completions",baseUrl:e.REAL_BASE_URL,models:[{id:e.REAL_MODEL,contextWindow:Number(e.REAL_CONTEXT)}],key:e.REAL_KEY}))'     | curl -sf -c "$WORK/jar" -b "$WORK/jar" -H 'content-type: application/json' -H "origin: $URL" -X POST "$URL/v1/settings/connections" -d @-     | bun -e 'console.log(JSON.parse(await Bun.stdin.text()).connection.id)')
  unset KEY
  MODEL_REF="$REAL_CONN/$REAL_MODEL"
  echo "{\"shown\":[\"$MODEL_REF\"]}" > "$WORK/data/users/$USER_NAME/models-shown.json"
fi

cp "$SKILL"/*.mjs "$WORK/"
rm -rf "$WORK/forge" && cp -r "$SKILL/forge" "$WORK/forge"
[ -d "$WORK/node_modules/playwright-core" ] || (cd "$WORK" && bun add playwright-core >/dev/null 2>&1)

cat > "$WORK/env" <<ENV
export ENGINE_URL=$URL
export ENGINE_PID=$ENGINE_PID
export MOCK_PID=$MOCK_PID
export MOCK_URL=http://127.0.0.1:$MOCK_PORT
export MODEL_REF=$MODEL_REF
export MOCK_MODEL_REF=$CONN/mock-model
export DATA=$WORK/data/users/$USER_NAME
export JAR=$WORK/jar
export WORK=$WORK
ENV
if [ -n "${ROLEPLAY:-}" ]; then
  "$SKILL/install-roleplay.sh" "$WORK" "$ROLEPLAY"
  # the active app: its contract rides the agent's prompt (or its pointer, with appContractOnDemand)
  S="$WORK/data/users/$USER_NAME/settings.json"
  SETTINGS="$S" bun -e 'const fs=require("fs");const f=process.env.SETTINGS;let s={};try{s=JSON.parse(fs.readFileSync(f,"utf8"))}catch{};s.activeApp="roleplay";fs.writeFileSync(f,JSON.stringify(s,null,2))'
fi
echo "ready: $URL  user $USER_NAME/$PASS  model $MODEL_REF"
echo "workspace: $WORK/data/users/$USER_NAME   env: source $WORK/env   stop: $SKILL/stop.sh $WORK"
