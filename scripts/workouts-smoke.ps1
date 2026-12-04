param([string]$Email, [string]$OtherEmail)
$base = 'http://127.0.0.1:4000/api/v1'
function Login($e) { $r = Invoke-RestMethod "$base/auth/login" -Method Post -ContentType 'application/json' -Body (@{ email = $e; password = 'Str0ngPass!' } | ConvertTo-Json); @{ Authorization = "Bearer $($r.accessToken)" } }
$h = Login $Email
# A throwaway second member, to prove one member's private data stays hidden from another.
$otherEmail = "other$(Get-Random)@gym.com"
$reg = Invoke-RestMethod "$base/auth/register" -Method Post -ContentType 'application/json' -Body (@{ fullName = 'Other Member'; email = $otherEmail; password = 'Str0ngPass!' } | ConvertTo-Json)
$h2 = @{ Authorization = "Bearer $($reg.accessToken)" }
function Get-Json($path, $headers = $h) { Invoke-RestMethod "$base$path" -Headers $headers }
function Send($method, $path, $body, $headers = $h) {
  try {
    $r = Invoke-WebRequest "$base$path" -Headers $headers -Method $method -ContentType 'application/json' -Body ($body | ConvertTo-Json -Depth 6) -UseBasicParsing
    @{ code = [int]$r.StatusCode; body = if ($r.Content) { $r.Content | ConvertFrom-Json } else { $null } }
  } catch { @{ code = [int]$_.Exception.Response.StatusCode; body = $null } }
}

$cats = (Get-Json '/workouts/categories').categories
"CATEGORIES: " + (($cats | ForEach-Object { "$($_.category)=$($_.count)" }) -join ' ')
"  all have a cover image: $((($cats | Where-Object { -not $_.imageUrl }).Count) -eq 0)"

$strength = (Get-Json '/workouts?category=strength').workouts
"LIST strength: $($strength.Count) -> " + (($strength | ForEach-Object { $_.name }) -join ', ')
$inter = (Get-Json '/workouts?category=strength&level=intermediate').workouts
"LIST strength+intermediate: $($inter.Count) -> " + (($inter | ForEach-Object { $_.name }) -join ', ')
"BAD category -> $((Send 'Get' '/workouts?category=nope' $null).code) (expect 400)"

$upper = ((Get-Json '/workouts').workouts | Where-Object { $_.name -eq 'Upper Body Power' })
$d = Get-Json "/workouts/$($upper.id)"
$bench = $d.exercises[0]
"DETAIL $($d.name): $($d.estimatedMinutes)min $($d.estimatedCalories)kcal $($d.exercises.Count) moves, category=$($d.category)"
"  first move: $($bench.name) $($bench.sets)x$($bench.reps) @ $($bench.weightKg)kg, muscles $($bench.muscleGroup)+$($bench.secondaryMuscles -join '/'), $($bench.instructions.Count) steps, tip='$($bench.tip)'"

$lib = (Get-Json '/exercises?search=press').exercises
"EXERCISES search 'press': " + (($lib | ForEach-Object { $_.name }) -join ', ')
"EXERCISES search '%' (must not match everything): $((Get-Json '/exercises?search=%25').exercises.Count)"

# Custom workout
$squat = ((Get-Json '/exercises').exercises | Where-Object { $_.name -eq 'Back Squat' }).id
$row = ((Get-Json '/exercises').exercises | Where-Object { $_.name -eq 'Barbell Row' }).id
$new = Send 'Post' '/workouts' @{ name = 'Friday Pump Session'; category = 'strength'; level = 'intermediate'; estimatedMinutes = 45; exercises = @(@{ exerciseId = $squat; sets = 4; reps = 10; weightKg = 60 }, @{ exerciseId = $row; sets = 3; reps = 12; weightKg = 45 }) }
"CREATE custom -> $($new.code); '$($new.body.name)' $($new.body.exercises.Count) moves, kcal=$($new.body.estimatedCalories) (45x7=315)"
$mine = @((Get-Json '/workouts').workouts | Where-Object { $_.name -eq 'Friday Pump Session' })
$theirs = @((Get-Json '/workouts' $h2).workouts | Where-Object { $_.name -eq 'Friday Pump Session' })
"  custom workouts named Friday Pump Session in MY list: $($mine.Count) (>=1 expected), in the OTHER member's list: $($theirs.Count) (expect 0)"
"  other user opening it directly -> $((Send 'Get' "/workouts/$($new.body.id)" $null $h2).code) (expect 404)"
"CREATE with no exercises -> $((Send 'Post' '/workouts' @{ name = 'x'; estimatedMinutes = 30; exercises = @() }).code) (expect 400)"
"CREATE with missing exercise id -> $((Send 'Post' '/workouts' @{ name = 'x'; estimatedMinutes = 30; exercises = @(@{ exerciseId = 999999; sets = 3; reps = 10 }) }).code) (expect 400)"
"CREATE with empty name -> $((Send 'Post' '/workouts' @{ name = ' '; estimatedMinutes = 30; exercises = @(@{ exerciseId = $squat; sets = 3; reps = 10 }) }).code) (expect 400)"

# Complete a workout
$start = (Get-Date).ToUniversalTime().AddMinutes(-46).ToString('yyyy-MM-ddTHH:mm:ss.000Z')
$end = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ss.000Z')
$sets = @(@{ exerciseId = $bench.exerciseId; setNumber = 1; reps = 10; weightKg = 60 }, @{ exerciseId = $bench.exerciseId; setNumber = 2; reps = 10; weightKg = 60 }, @{ exerciseId = $d.exercises[1].exerciseId; setNumber = 1; reps = 12; weightKg = 40 })
$c = Send 'Post' "/workouts/$($upper.id)/complete" @{ startedAt = $start; endedAt = $end; sets = $sets }
"COMPLETE -> $($c.code); duration=$($c.body.durationSeconds)s (expect ~2760) kcal=$($c.body.caloriesBurned) volume=$($c.body.volumeKg)kg (expect 60*10+60*10+40*12=1680) sets=$($c.body.setsDone) name=$($c.body.workoutName)"
"COMPLETE end before start -> $((Send 'Post' "/workouts/$($upper.id)/complete" @{ startedAt = $end; endedAt = $start; sets = @() }).code) (expect 400)"
"COMPLETE in the future -> $((Send 'Post' "/workouts/$($upper.id)/complete" @{ startedAt = (Get-Date).ToUniversalTime().AddHours(2).ToString('yyyy-MM-ddTHH:mm:ss.000Z'); endedAt = (Get-Date).ToUniversalTime().AddHours(3).ToString('yyyy-MM-ddTHH:mm:ss.000Z'); sets = @() }).code) (expect 400)"
"COMPLETE duplicate set -> $((Send 'Post' "/workouts/$($upper.id)/complete" @{ startedAt = $start; endedAt = $end; sets = @(@{ exerciseId = $bench.exerciseId; setNumber = 1; reps = 5 }, @{ exerciseId = $bench.exerciseId; setNumber = 1; reps = 5 }) }).code) (expect 400)"
"COMPLETE someone else's private plan -> $((Send 'Post' "/workouts/$($new.body.id)/complete" @{ startedAt = $start; endedAt = $end; sets = @() } $h2).code) (expect 404)"

# Rating
"RATE 4 -> $((Send 'Patch' "/workouts/logs/$($c.body.logId)/rating" @{ rating = 4 }).code) (expect 204)"
"RATE 9 -> $((Send 'Patch' "/workouts/logs/$($c.body.logId)/rating" @{ rating = 9 }).code) (expect 400)"
"RATE other user's log -> $((Send 'Patch' "/workouts/logs/$($c.body.logId)/rating" @{ rating = 5 } $h2).code) (expect 404)"
"  saved rating in DB: $((& 'D:\xampp\mysql\bin\mysql.exe' -u root -h 127.0.0.1 -N -e "SELECT rating FROM gym_fitness_app.workout_logs WHERE public_id='$($c.body.logId)'") | Select-Object -First 1) (expect 4)"

$tz = [int](-([TimeZoneInfo]::Local.GetUtcOffset([DateTime]::UtcNow).TotalMinutes))
$today = (Get-Date).ToString('yyyy-MM-dd')
$s = Get-Json "/stats/progress?range=week&date=$today&tzOffset=$tz"
"STATS week now includes the new workout: workoutsDone=$($s.workoutsDone)"
try { Invoke-WebRequest "$base/workouts/categories" -UseBasicParsing | Out-Null; "no token -> unexpected success" } catch { "NO TOKEN -> $([int]$_.Exception.Response.StatusCode) (expect 401)" }
