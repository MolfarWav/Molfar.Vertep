# What the watcher makes of a window and of what is playing. Pure functions: no Windows calls, no files (test/watcher.test.ts).
# ASCII only: Windows PowerShell 5.1 reads a file without a BOM in the system code page. Words in other scripts live in rules.json.

$COUNTS_MS = 120000    # in front this long before it counts
$LOST_MS = 900000      # out of sight this long and it is over
$GAP_MS = 30000        # a look away this short does not start the count again
$IDLE_MS = 300000      # no keyboard and mouse
$RECENT_MAX = 12
$WHAT_MAX = 200

function New-Thing($kind, $what, $where) {
  $text = ([string]$what -replace '[\x00-\x1f\u200b\u200e\u200f]', ' ' -replace '\s+', ' ').Trim()
  if ($text.Length -gt $WHAT_MAX) { $text = $text.Substring(0, $WHAT_MAX) }
  return @{ kind = $kind; what = $text; where = $where }
}

function Get-KeyOf($t) { return $t.kind + '|' + $t.what + '|' + $t.where }

# A word counts from its beginning, so "bank" also covers "Banking" but not "Databank".
function Test-Never($lists, [string[]]$names, [string[]]$texts) {
  foreach ($n in $names) { if ($n -and @($lists.neverApps) -contains $n) { return $true } }
  foreach ($w in $lists.neverWords) {
    if (-not $w) { continue }
    $re = '(?i)(?<![\p{L}\p{N}])' + [regex]::Escape($w)
    foreach ($t in $texts) { if ($t -and $t -match $re) { return $true } }
  }
  return $false
}

function Get-Prop($o, [string]$name) {
  if ($null -eq $o) { return $null }
  $p = $o.PSObject.Properties[$name]
  if ($p) { return $p.Value }
  return $null
}

# Which browser a media session belongs to, or ''.
function Get-MediaBrowser($rules, [string]$app) {
  $known = Get-Prop $rules.browserMedia $app
  if ($known) { return $known }
  foreach ($b in $rules.browsers.PSObject.Properties) { if ($app -match ('(?i)^' + [regex]::Escape($b.Name) + '(\.exe)?$')) { return $b.Name } }
  if ($app -match '(?i)^MSEdge') { return 'msedge' }
  if ($app -match '(?i)^Chrome') { return 'chrome' }
  return ''
}

# A tab is named only when its site is on the list AND the browser gave Windows the same title as playing. A private window of
# Chrome has the same window title as any other, but its title is withheld from the media controls: that is what tells them apart.
function Get-Tab($rules, $lists, [string]$browser, [string]$title, $media) {
  $page = $title -replace (Get-Prop $rules.browsers $browser), ''
  if ($page -eq $title) { return $null }
  $page = $page -replace '^\(\d+\+?\) ', ''
  foreach ($s in $lists.sites.PSObject.Properties) {
    $re = '^(?:(.+) [-\u2013\u2014|\u00b7] )?' + [regex]::Escape($s.Name) + '(?: (?:and|\u0442\u0430|\u0456|\u0438) \D*\d+ \D+)?$'
    $m = [regex]::Match($page, $re)
    if (-not $m.Success) { continue }
    $what = $m.Groups[1].Value
    if (-not $what) { $what = $s.Name }
    foreach ($x in $media) {
      if ((Get-MediaBrowser $rules $x.app) -ne $browser -or ([string]$x.title).Trim().Length -lt 2) { continue }
      if ($what.IndexOf($x.title.Trim(), [StringComparison]::OrdinalIgnoreCase) -ge 0) { return New-Thing $s.Value $what $s.Name }
    }
  }
  return $null
}

# window: @{app; title; path; about}; media: list of @{app; title; artist; playing}. Returns @{hidden; locked; seen}; seen is $null for what does not matter.
function Get-Sight($rules, $lists, $window, $media) {
  $none = @{ hidden = $false; locked = $false; seen = $null }
  if (-not $window) { return $none }
  $app = ([string]$window.app).ToLowerInvariant()
  $title = [string]$window.title
  if (@($rules.locked) -contains $app) { return @{ hidden = $false; locked = $true; seen = $null } }
  if (Test-Never $lists @($app) @($title, $window.about)) { return @{ hidden = $true; locked = $false; seen = $null } }
  if (@($rules.ignore) -contains $app -or $title -match [regex]::Escape($rules.ignoreTitle)) { return $none }
  if (Get-Prop $rules.browsers $app) {
    $tab = Get-Tab $rules $lists $app $title $media
    if (-not $tab) { $tab = New-Thing 'other' '' 'browser' }
    return @{ hidden = $false; locked = $false; seen = $tab }
  }
  $game = Get-Prop $lists.games $app
  if (-not $game -and [string]$window.path -match $rules.gameFolders -and @($rules.notGames) -notcontains $Matches[1]) { $game = $Matches[1] }
  if ($game) { return @{ hidden = $false; locked = $false; seen = (New-Thing 'play' $game '') } }
  foreach ($kind in 'write', 'watch') {
    $tail = Get-Prop $rules.$kind $app
    if (-not $tail) { continue }
    $what = $title -replace $tail, '' -replace '^[*\u25cf]\s*', ''
    if (-not $what.Trim()) { $what = $window.about }
    return @{ hidden = $false; locked = $false; seen = (New-Thing $kind $what 'program') }
  }
  # any other program: its name and never its title
  if ([string]$window.about) { return @{ hidden = $false; locked = $false; seen = (New-Thing 'other' $window.about 'program') } }
  return $none
}

# What plays besides the thing in front, or $null. `known`: titles of tabs that were named before, for music in a tab left behind.
function Get-Sound($rules, $lists, $media, $known, $now) {
  foreach ($x in $media) {
    if (-not $x.playing) { continue }
    $app = ([string]$x.app -replace '(?i)\.exe$', '').ToLowerInvariant()
    $parts = @($app) + @($app -split '[^a-z0-9]+')
    if (Test-Never $lists $parts @($x.title, $x.artist)) { continue }
    if ([string]$x.title -match [regex]::Escape($rules.ignoreTitle)) { continue }
    if (Get-MediaBrowser $rules $x.app) {
      $name = @(@($(if ($now) { $now.what })) + @($known) | Where-Object { $_ -and $x.title -and $_.IndexOf($x.title.Trim(), [StringComparison]::OrdinalIgnoreCase) -ge 0 })
      if (-not $name.Count) { return New-Thing 'listen' '' 'browser' }
      if ($now -and $name -contains $now.what) { continue }
      return New-Thing 'listen' $name[0] 'browser'
    }
    $what = (@($x.artist, $x.title) | Where-Object { $_ }) -join ' - '
    if ($now -and $x.title -and $now.what.IndexOf([string]$x.title, [StringComparison]::OrdinalIgnoreCase) -ge 0) { continue }
    if ($what) { return New-Thing 'listen' $what 'player' }
  }
  return $null
}

# Films are watched without touching anything, and a gamepad does not count as input for Windows.
function Test-Away($sight, $media, $idleMs) {
  if ($sight.locked) { return $true }
  if ($idleMs -lt $IDLE_MS) { return $false }
  if ($sight.seen -and $sight.seen.kind -eq 'play') { return $false }
  if ($sight.seen -and $sight.seen.kind -eq 'watch') { return ($sight.seen.where -ne 'program' -and -not @($media | Where-Object { $_.playing }).Count) }
  return $true
}

function New-State { return @{ now = $null; next = $null; recent = @() } }

# One look. now: what counts; next: what is on its way to counting. A hidden window pushes the last thing out like any other, without a name.
function Step-Watch($state, $sight, [bool]$away, [long]$at) {
  $s = @{ now = $state.now; next = $state.next; recent = $state.recent }
  if (-not $away -and ($sight.seen -or $sight.hidden)) {
    $t = $sight.seen
    if (-not $t) { $t = New-Thing 'hidden' '' '' }
    $key = Get-KeyOf $t
    if ($s.now -and (Get-KeyOf $s.now) -eq $key -and $at - $s.now.last -le $LOST_MS) {
      $s.now = $s.now.Clone(); $s.now.last = $at; $s.next = $null
    } else {
      if ($s.next -and (Get-KeyOf $s.next) -eq $key -and $at - $s.next.last -le $GAP_MS) { $s.next = $s.next.Clone(); $s.next.last = $at }
      else { $s.next = $t + @{ since = $at; last = $at } }
      if ($at - $s.next.since -ge $COUNTS_MS) {
        $s.now = $null
        if ($s.next.kind -ne 'hidden') {
          $s.now = $s.next
          $s.recent = @($s.recent + @{ kind = $s.now.kind; what = $s.now.what; where = $s.now.where; at = $s.now.since } | Select-Object -Last $RECENT_MAX)
          $s.next = $null
        }
      }
    }
  }
  if ($s.now -and $at - $s.now.last -gt $LOST_MS) { $s.now = $null }
  return $s
}
