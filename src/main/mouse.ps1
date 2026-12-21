# Which mouse buttons (middle, side buttons) go down, for her keys (mousewatch.js): one "down <key>" line each.
# Polled, so nothing is hooked into Windows. Stops by itself when Capri is gone.
param([int[]]$Keys, [int]$Parent)
Add-Type -Namespace W -Name K -MemberDefinition '[DllImport("user32.dll")] public static extern short GetAsyncKeyState(int vKey);'
$down = @{}
foreach ($k in $Keys) { $down[$k] = $false }
$tick = 0
while ($true) {
  foreach ($k in $Keys) {
    $now = ([W.K]::GetAsyncKeyState($k) -band 0x8000) -ne 0
    if ($now -and -not $down[$k]) { [Console]::Out.WriteLine("down $k"); [Console]::Out.Flush() }
    $down[$k] = $now
  }
  Start-Sleep -Milliseconds 25
  $tick++
  if ($tick % 40 -eq 0 -and $Parent -gt 0 -and -not (Get-Process -Id $Parent -ErrorAction SilentlyContinue)) { exit }
}
