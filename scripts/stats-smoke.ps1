param([string]$Email)
$base = 'http://127.0.0.1:4000/api/v1'
$today = (Get-Date).ToString('yyyy-MM-dd')
$tz = [int](-([TimeZoneInfo]::Local.GetUtcOffset([DateTime]::UtcNow).TotalMinutes))
"today=$today tzOffset=$tz"

$login = Invoke-RestMethod "$base/auth/login" -Method Post -ContentType 'application/json' -Body (@{ email = $Email; password = 'Str0ngPass!' } | ConvertTo-Json)
$h = @{ Authorization = "Bearer $($login.accessToken)" }

$d = Invoke-RestMethod "$base/activity/daily?date=$today" -Headers $h
"DAILY steps=$($d.steps)/$($d.stepGoal) pct=$($d.goalPercent) kcal=$($d.caloriesBurned)/$($d.calorieGoal) kcalPct=$($d.caloriesPercent) active=$($d.activeMinutes) water=$($d.waterMl) sleep=$($d.sleepMinutes) hr=$($d.avgHeartRate)"

$w = (Invoke-RestMethod "$base/workouts/today" -Headers $h).workout
"WORKOUT $($w.name) | $($w.estimatedMinutes) min | $($w.exerciseCount) exercises | $($w.level)"

foreach ($range in 'week', 'month', 'year') {
  $s = Invoke-RestMethod "$base/stats/progress?range=$range&date=$today&tzOffset=$tz" -Headers $h
  $bars = ($s.bars | ForEach-Object { "$($_.label)=$($_.value)$(if ($_.highlighted) { '*' })" }) -join ' '
  "STATS[$range] $($s.periodStart)..$($s.periodEnd) workouts=$($s.workoutsDone)/$($s.workoutsGoal) delta=$($s.workoutsDeltaPercent)% volume=$($s.totalVolumeKg)kg ($($s.volumeDeltaKg)) kcal=$($s.caloriesBurned) ($($s.caloriesDeltaPercent)%) time=$($s.timeTrainedMinutes)m ($($s.timeDeltaMinutes))"
  "   bars: $bars"
}
