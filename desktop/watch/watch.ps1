# Which program is in front and what is playing, for an app that asked for it. It calls no model, takes no picture and opens no
# connection; what the lists forbid is dropped here, before anything is written. watch.cjs starts it and ends it.
#
# Writes <data>/.cache/watch.json (now, not a history). Reads <data>/.cache/watch-control.json {paused, clear}, which the app and the
# tray menu write. Settings and lists: -Settings, in the desktop program's own folder, where no app can write.
# ASCII only, see rules.ps1.
param([Parameter(Mandatory)][string]$Data, [Parameter(Mandatory)][string]$Settings, [Parameter(Mandatory)][int]$Owner)
$ErrorActionPreference = 'Stop'

$Data = [IO.Path]::GetFullPath($Data)
$hash = [BitConverter]::ToString([Security.Cryptography.MD5]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($Data.ToLowerInvariant())))
$first = $false
$mutex = New-Object Threading.Mutex($false, "companion-watcher-$hash")
# the one before may still be ending; one that was killed leaves the lock abandoned, and then it is ours
try { $first = $mutex.WaitOne(8000) } catch [Threading.AbandonedMutexException] { $first = $true }
if (-not $first) { exit 0 }
$parent = [Diagnostics.Process]::GetProcessById($Owner)

Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type @'
using System; using System.Text; using System.Runtime.InteropServices;
public static class Desk {
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowTextW(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageNameW(IntPtr h, uint f, StringBuilder s, ref uint n);
  [StructLayout(LayoutKind.Sequential)] struct Last { public uint size; public uint tick; }
  [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref Last l);
  // title and program path of the window in front, or null (a locked screen has none)
  public static string[] Front() {
    IntPtr h = GetForegroundWindow(); if (h == IntPtr.Zero) return null;
    StringBuilder t = new StringBuilder(1024); GetWindowTextW(h, t, 1024);
    uint pid; GetWindowThreadProcessId(h, out pid);
    string path = ""; IntPtr p = OpenProcess(0x1000, false, pid);
    if (p != IntPtr.Zero) { StringBuilder b = new StringBuilder(2048); uint n = 2048; if (QueryFullProcessImageNameW(p, 0, b, ref n)) path = b.ToString(); CloseHandle(p); }
    return new string[] { t.ToString(), path };
  }
  public static long IdleMs() { Last l = new Last(); l.size = 8; return GetLastInputInfo(ref l) ? unchecked((uint)Environment.TickCount - l.tick) : 0; }
}
'@
. (Join-Path $PSScriptRoot 'rules.ps1')

$utf8 = New-Object Text.UTF8Encoding($false)
function Read-Json([string]$path) { return [IO.File]::ReadAllText($path, $utf8) | ConvertFrom-Json }
# whole or not at all: the app may be reading
function Write-Json([string]$path, $value) {
  $tmp = "$path.tmp"
  [IO.File]::WriteAllText($tmp, (ConvertTo-Json $value -Depth 6), $utf8)
  if (Test-Path -LiteralPath $path) { [IO.File]::Replace($tmp, $path, [NullString]::Value) } else { [IO.File]::Move($tmp, $path) }
}

$rules = Read-Json (Join-Path $PSScriptRoot 'rules.json')
$cache = Join-Path $Data '.cache'
[void][IO.Directory]::CreateDirectory($cache)
$outFile = Join-Path $cache 'watch.json'
$controlFile = Join-Path $cache 'watch-control.json'
$settingsFile = $Settings

$script:lists = $null; $script:settingsAt = 0
$script:paused = $false; $script:cleared = 0
$script:state = New-State; $script:known = @(); $script:shown = ''; $script:wrote = 0
$script:about = @{}; $script:media = $null
$epoch = [DateTime]::new(1970, 1, 1, 0, 0, 0, [DateTimeKind]::Utc)
function Get-Now { return [long]([DateTime]::UtcNow - $epoch).TotalMilliseconds }

# A file that cannot be read watches nothing; a list that is missing is the built-in one.
function Update-Settings {
  $at = 0
  if (Test-Path -LiteralPath $settingsFile) { $at = [IO.File]::GetLastWriteTimeUtc($settingsFile).Ticks }
  if ($at -eq $script:settingsAt -and $script:lists) { return }
  try {
    $s = Read-Json $settingsFile
    if ($null -eq $s) { throw 'empty' }
    $l = @{ windows = $s.windows -eq $true; media = $s.media -eq $true }
    foreach ($k in 'neverApps', 'neverWords', 'sites', 'games') { $v = Get-Prop $s $k; $l[$k] = if ($null -eq $v) { $rules.defaults.$k } else { $v } }
    $script:lists = $l
    $script:settingsAt = $at
  } catch { $script:lists = $null }
}
function Update-Control {
  if (-not (Test-Path -LiteralPath $controlFile)) { $script:paused = $false; return }
  try {
    $c = Read-Json $controlFile
    $script:paused = $c.paused -eq $true
    $clear = [long](Get-Prop $c 'clear')
    if ($clear -gt $script:cleared) { $script:cleared = $clear; $script:state = New-State; $script:known = @() }
  } catch { $script:paused = $true }
}

$asTask = @([WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$managerType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$propsType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
function Wait-For($op, $type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  if (-not $task.Wait(1000)) { throw 'no answer' }
  return $task.Result
}
function Get-Media {
  $list = @()
  try {
    if (-not $script:media) { $script:media = Wait-For ($managerType::RequestAsync()) $managerType }
    foreach ($s in $script:media.GetSessions()) {
      try {
        $p = Wait-For ($s.TryGetMediaPropertiesAsync()) $propsType
        $list += @{ app = $s.SourceAppUserModelId; title = [string]$p.Title; artist = [string]$p.Artist; playing = [string]$s.GetPlaybackInfo().PlaybackStatus -eq 'Playing' }
      } catch { }
    }
  } catch { $script:media = $null }
  return , $list
}
function Get-Front {
  $f = [Desk]::Front()
  if (-not $f) { return @{ app = 'lockapp'; title = ''; path = ''; about = '' } }
  $path = $f[1]
  if (-not $path) { return $null }
  if (-not $script:about.ContainsKey($path)) {
    $d = ''
    try { $d = [Diagnostics.FileVersionInfo]::GetVersionInfo($path).FileDescription } catch { }
    if (-not $d) { $d = [IO.Path]::GetFileNameWithoutExtension($path) }
    $script:about[$path] = $d
  }
  return @{ app = [IO.Path]::GetFileNameWithoutExtension($path); title = $f[0]; path = $path; about = $script:about[$path] }
}

function Write-Watch($status, $sound) {
  $now = $null
  if ($status -in 'on', 'hidden' -and $script:state.now) { $n = $script:state.now; $now = [ordered]@{ kind = $n.kind; what = $n.what; where = $n.where; since = $n.since } }
  $l = $script:lists
  $out = [ordered]@{ v = 1; state = $status; windows = [bool]($l -and $l.windows); media = [bool]($l -and $l.media); now = $now; sound = $sound; recent = @($script:state.recent) }
  $text = ConvertTo-Json $out -Depth 6 -Compress
  $at = Get-Now
  # a sign of life once a minute; in between only news
  if ($text -eq $script:shown -and $at - $script:wrote -lt 60000) { return }
  $out.at = $at
  Write-Json $outFile $out
  $script:shown = $text; $script:wrote = $at
}

function Invoke-Look {
  $status = 'on'; $sound = $null
  Update-Settings
  Update-Control
  if (-not $script:lists) { $status = 'broken' }
  elseif ($script:paused) { $status = 'paused' }
  elseif (-not $script:lists.windows -and -not $script:lists.media) { $status = 'none' }
  if ($status -ne 'on') { $script:state = @{ now = $null; next = $null; recent = $script:state.recent } }
  else {
    $l = $script:lists
    $media = @(); if ($l.media) { $media = Get-Media }
    $window = $null; if ($l.windows) { $window = Get-Front }
    $sight = Get-Sight $rules $l $window $media
    $away = Test-Away $sight $media ([Desk]::IdleMs())
    if (-not $l.windows) { $away = $false }
    if ($sight.seen -and $sight.seen.what -and $l.sites.PSObject.Properties[$sight.seen.where]) { $script:known = @(@($sight.seen.what) + @($script:known | Where-Object { $_ -ne $sight.seen.what }) | Select-Object -First 20) }
    # music is heard, not looked at: a tab of a music site is told as sound only
    if ($sight.seen -and $sight.seen.kind -eq 'listen') { $sight.seen = $null }
    $script:state = Step-Watch $script:state $sight $away (Get-Now)
    if ($away) { $status = 'away' } elseif ($sight.hidden) { $status = 'hidden' }
    $front = $sight.seen; if (-not $front) { $front = $script:state.now }
    $sound = Get-Sound $rules $l $media $script:known $front
    if ($sight.locked) { $sound = $null }
  }
  Write-Watch $status $sound
}

# a look that fails is tried again in five seconds; the file grows old meanwhile and the app says so
try {
  while (-not $parent.HasExited) {
    try { Invoke-Look } catch { }
    [void]$parent.WaitForExit(5000)
  }
} finally {
  $script:state = New-State
  try { Write-Watch 'off' $null } catch { }
  $mutex.ReleaseMutex()
}
