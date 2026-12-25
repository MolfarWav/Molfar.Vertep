/**
 * What the sandbox shell defines before the first command runs.
 *
 * cd: the shell keeps a relative $PWD after `cd some/dir`, and every later
 * relative path then resolves against it twice (apps/x/apps/x/file). It also
 * "enters" folders that do not exist. The wrapper hands it absolute, existing
 * paths only. python3 keeps a working directory of its own that never follows
 * the shell (one interpreter for the whole chat), so cd moves it too, about
 * 2 ms a call; without it `cd apps/x && python3 ...` opened files from
 * /workspace (seen live: 16 calls lost to it).
 *
 * date: the runtime's own date answers 2026-01-01 00:00 whatever the time, and
 * ignores -d. python3 has the real clock, so date asks it: -u, -d (now, @seconds
 * or an ISO date), -I, -R and +FORMAT; anything else is refused by name rather
 * than answered wrong.
 *
 * git: the workspace repository lives with the engine, so `git` is a shell
 * function that sends its arguments over the sandbox's HTTP path to a
 * reserved host the engine answers itself, and prints what comes back:
 * stdout as the body, stderr and the exit status in headers. Pipes,
 * redirection, loops and `cd` work as they would with git. Arguments travel
 * one per line, base64 encoded, so quoting, spaces and newlines survive. The
 * engine reads files as they are on disk: changes a command makes in the
 * sandbox reach it when that command finishes.
 */

/** Never resolvable (.invalid is reserved), so nothing but the engine answers. */
export const SANDBOX_GIT_HOST = "git.molfar-vertep.invalid";

const CD_FUNCTION = `cd() {
  local target="\${1:-/workspace}"
  case "$target" in
    /*) ;;
    -) target="$OLDPWD" ;;
    *) target="$PWD/$target" ;;
  esac
  # no early return: the shell keeps going after a return inside if
  if [ -d "$target" ]; then builtin cd "$target"; __pycwd; else echo "cd: $1: No such file or directory" >&2; false; fi
}
__pycwd() {
  local b
  b=$(printf '%s' "$PWD" | base64 | tr -d '\\n')
  python3 -c "import os,base64; os.chdir(base64.b64decode('$b').decode())"
}`;

const GIT_FUNCTION = `git() {
  local body hdr out code
  body=$(mktemp); hdr=$(mktemp); out=$(mktemp)
  : > "$body"
  # shift, not for-in: the shell splits "$@" on spaces inside a for list
  while [ "$#" -gt 0 ]; do printf '%s' "$1" | base64 | tr -d '\\n' >> "$body"; echo >> "$body"; shift; done
  curl -s -D "$hdr" -o "$out" -H "x-git-cwd: $PWD" --data-binary "@$body" "http://${SANDBOX_GIT_HOST}/"
  if grep -qi '^x-git-exit:' "$hdr"; then
    cat "$out"
    grep -i '^x-git-stderr:' "$hdr" | cut -d' ' -f2 | tr -d '\\r' | base64 -d >&2
    code=$(grep -i '^x-git-exit:' "$hdr" | tr -dc 0-9)
  else
    echo "git: the workspace repository did not answer" >&2
    cat "$out" >&2
    code=128
  fi
  rm -f "$body" "$hdr" "$out"
  return "\${code:-128}"
}`;

// inside a double-quoted shell string: no $, " or ` in the Python
const DATE_PY = `
def __molfar_date(a):
    import datetime as d, re, sys
    utc = False; when = None; fmt = None; i = 0
    def bad(m):
        sys.stderr.write('date: ' + m + ' (use python3 datetime)\\n'); sys.exit(1)
    while i < len(a):
        x = a[i]; i += 1
        if x in ('-u', '--utc', '--universal'): utc = True
        elif x in ('-d', '--date'):
            if i >= len(a): bad('-d needs a date')
            when = a[i]; i += 1
        elif x.startswith('--date='): when = x[7:]
        elif x.startswith('-I') or x.startswith('--iso-8601'):
            k = x[2:] if x.startswith('-I') else x[11:]
            if k not in ('', 'date', 'seconds'): bad('unsupported option ' + x)
            fmt = '%Y-%m-%dT%H:%M:%S%:z' if k == 'seconds' else '%Y-%m-%d'
        elif x in ('-R', '--rfc-email'): fmt = '%a, %d %b %Y %H:%M:%S %z'
        elif x.startswith('+'): fmt = x[1:]
        else: bad('unsupported option ' + x)
    z = d.timezone.utc
    if when is None or when == 'now': t = d.datetime.now(z)
    else:
        try:
            t = d.datetime.fromtimestamp(float(when[1:]), z) if when.startswith('@') else d.datetime.fromisoformat(when.strip())
        except ValueError: bad('cannot read the date ' + when)
        if t.tzinfo is None and utc: t = t.replace(tzinfo=z)
    t = t.astimezone(z) if utc else t.astimezone()
    o = t.strftime('%z')
    own = {'s': str(int(t.timestamp())), 'N': '%06d000' % t.microsecond, '3N': '%03d' % (t.microsecond // 1000), 'F': t.strftime('%Y-%m-%d'), 'T': t.strftime('%H:%M:%S'), 'R': t.strftime('%H:%M'), 'D': t.strftime('%m/%d/%y'), 'e': '%2d' % t.day, 'k': '%2d' % t.hour, 'Z': 'UTC' if utc else o, ':z': o[:3] + ':' + o[3:5], '%': '%', 'n': '\\n', 't': '\\t'}
    def one(m):
        k = m.group(1)
        return own[k] if k in own else t.strftime('%' + k)
    print(re.sub('%(:z|3N|-?[a-zA-Z%])', one, fmt if fmt is not None else '%a %b %e %T %Z %Y'))
`;

const DATE_FUNCTION = `date() {
  local b=""
  # shift, not for-in: see git below
  while [ "$#" -gt 0 ]; do b="$b $(printf '%s' "$1" | base64 | tr -d '\\n')"; shift; done
  python3 -c "import base64
${DATE_PY}
__molfar_date([base64.b64decode(x).decode() for x in '$b'.split()])"
}`;

export const SHELL_PRELUDE = `${CD_FUNCTION}\n${DATE_FUNCTION}\n${GIT_FUNCTION}`;

/** Runs before every command: one shell serves the whole chat, and a
 *  `set -x` or `set -e` an earlier command left on would trace or silently
 *  stop every later one (seen live: one `set -x` traced every later command). */
export const RUN_RESET = "{ set +eux; set +o pipefail; } 2>/dev/null";
