$base = 'http://127.0.0.1:4000/api/v1'
$email = "dash$(Get-Random)@gym.com"
$today = (Get-Date).ToString('yyyy-MM-dd')
$tz = [int](-([TimeZoneInfo]::Local.GetUtcOffset([DateTime]::UtcNow).TotalMinutes))

$reg = Invoke-RestMethod "$base/auth/register" -Method Post -ContentType 'application/json' -Body (@{ fullName = 'Dash Test'; email = $email; password = 'Str0ngPass!' } | ConvertTo-Json)
$h = @{ Authorization = "Bearer $($reg.accessToken)" }
"EMAIL=$email"

function Get-Json($path) { Invoke-RestMethod "$base$path" -Headers $h -Method Get }
function Try-Status($path, $method = 'Get', $body = $null) {
  try {
    $args = @{ Uri = "$base$path"; Headers = $h; Method = $method; UseBasicParsing = $true }
    if ($body) { $args.ContentType = 'application/json'; $args.Body = ($body | ConvertTo-Json) }
    (Invoke-WebRequest @args).StatusCode
  } catch { [int]$_.Exception.Response.StatusCode }
}

# 1. Empty account: zeros, no workout.
$d0 = Get-Json "/activity/daily?date=$today"
"1. empty daily -> steps=$($d0.steps) goal=$($d0.stepGoal) percent=$($d0.goalPercent) hr=$($d0.avgHeartRate)"
$w0 = Get-Json '/workouts/today'
"2. today's workout (before seed) -> $(if ($w0.workout) { $w0.workout.name } else { 'null' })"

# 3-5. Quick log.
$water1 = Invoke-RestMethod "$base/activity/quick-log" -Headers $h -Method Post -ContentType 'application/json' -Body (@{ type = 'water'; date = $today; amountMl = 250 } | ConvertTo-Json)
$water2 = Invoke-RestMethod "$base/activity/quick-log" -Headers $h -Method Post -ContentType 'application/json' -Body (@{ type = 'water'; date = $today; amountMl = 250 } | ConvertTo-Json)
"3. water 250 + 250 -> $($water1.waterMl) then $($water2.waterMl) (expect 250 then 500)"
$sleep = Invoke-RestMethod "$base/activity/quick-log" -Headers $h -Method Post -ContentType 'application/json' -Body (@{ type = 'sleep'; date = $today; minutes = 450 } | ConvertTo-Json)
"4. sleep 450 -> $($sleep.sleepMinutes) (water kept: $($sleep.waterMl))"
$weight = Invoke-RestMethod "$base/activity/quick-log" -Headers $h -Method Post -ContentType 'application/json' -Body (@{ type = 'weight'; date = $today; weightKg = 71.5 } | ConvertTo-Json)
$me = Get-Json '/users/me'
"5. weight 71.5 -> profile weight now $($me.profile.weightKg)"

# 6-8. Validation and auth.
"6. bad date -> $(Try-Status '/activity/daily?date=nope') (expect 400)"
"7. negative water -> $(Try-Status '/activity/quick-log' 'Post' @{ type = 'water'; date = $today; amountMl = -5 }) (expect 400)"
"8. unknown quick-log type -> $(Try-Status '/activity/quick-log' 'Post' @{ type = 'beer'; date = $today }) (expect 400)"
try { Invoke-WebRequest "$base/stats/progress?date=$today" -UseBasicParsing | Out-Null; "9. stats without token -> unexpected success" } catch { "9. stats without token -> $([int]$_.Exception.Response.StatusCode) (expect 401)" }

# 10. Empty stats: defaults must apply (range=week, tzOffset=0).
$s0 = Get-Json "/stats/progress?date=$today"
"10. empty stats (defaults applied) -> range=$($s0.range) workouts=$($s0.workoutsDone)/$($s0.workoutsGoal) bars=$($s0.bars.Count) delta=$($s0.workoutsDeltaPercent)"
