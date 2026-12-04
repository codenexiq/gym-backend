param([string]$Email)
$base = 'http://127.0.0.1:4000/api/v1'
$today = (Get-Date).ToString('yyyy-MM-dd')
$login = Invoke-RestMethod "$base/auth/login" -Method Post -ContentType 'application/json' -Body (@{ email = $Email; password = 'Str0ngPass!' } | ConvertTo-Json)
$h = @{ Authorization = "Bearer $($login.accessToken)" }
function Post($path, $body) { Invoke-RestMethod "$base$path" -Headers $h -Method Post -ContentType 'application/json' -Body ($body | ConvertTo-Json) }
function Status($path, $body) {
  try { (Invoke-WebRequest "$base$path" -Headers $h -Method Post -ContentType 'application/json' -Body ($body | ConvertTo-Json) -UseBasicParsing).StatusCode } catch { [int]$_.Exception.Response.StatusCode }
}

$n = Invoke-RestMethod "$base/nutrition/daily?date=$today" -Headers $h
"NUTRITION eaten=$($n.caloriesEaten) goal=$($n.calorieGoal) left=$($n.caloriesLeft) burned=$($n.caloriesBurned) | protein $($n.macros.protein.value)/$($n.macros.protein.goal) carbs $($n.macros.carbs.value)/$($n.macros.carbs.goal) fat $($n.macros.fat.value)/$($n.macros.fat.goal) | meals: $(($n.meals | ForEach-Object { "$($_.mealType)=$($_.name)($($_.calories))" }) -join '; ')"

$s = Invoke-RestMethod "$base/activity/steps?date=$today" -Headers $h
$hourSum = ($s.hourly | Measure-Object -Property steps -Sum).Sum
"STEPS $($s.steps)/$($s.stepGoal) toGo=$($s.stepsToGo) km=$($s.distanceKm) kcal=$($s.caloriesBurned) min=$($s.activeMinutes) hours=$($s.hourly.Count) hourlySum=$hourSum (must equal steps)"

$w = Invoke-RestMethod "$base/hydration/daily?date=$today" -Headers $h
"HYDRATION total=$($w.totalMl)/$($w.goalMl) glass=$($w.glassMl) entries=$(($w.entries | ForEach-Object { "$($_.amountMl)ml $($_.drinkName)" }) -join '; ')"
$logSum = ($w.entries | Measure-Object -Property amountMl -Sum).Sum
"   entries sum=$logSum vs total=$($w.totalMl) (must match)"

# Writes
$m = Post '/nutrition/meals' @{ date = $today; mealType = 'dinner'; name = 'Test pasta'; calories = 500; proteinG = 20; carbsG = 70; fatG = 12 }
"ADD MEAL -> eaten now $($m.caloriesEaten) (was $($n.caloriesEaten), +500), left $($m.caloriesLeft), meals=$($m.meals.Count)"
$w2 = Post '/hydration/logs' @{ date = $today; amountMl = 500; drinkName = 'Water' }
"ADD WATER 500 -> total $($w2.totalMl) (was $($w.totalMl)), entries $($w2.entries.Count)"
$w3 = Post '/hydration/logs' @{ date = $today; amountMl = 330; drinkName = 'Coffee' }
"ADD CUSTOM 330 Coffee -> total $($w3.totalMl), last entry = $($w3.entries[-1].drinkName)"
$q = Post '/activity/quick-log' @{ type = 'water'; date = $today; amountMl = 250 }
$w4 = Invoke-RestMethod "$base/hydration/daily?date=$today" -Headers $h
"HOME QUICK-LOG water 250 -> hydration total $($w4.totalMl) (expect $($w3.totalMl + 250)), entries $($w4.entries.Count) (expect $($w3.entries.Count + 1)), home total $($q.waterMl)"

# Validation
"BAD meal (no name) -> $(Status '/nutrition/meals' @{ date = $today; mealType = 'lunch'; name = ''; calories = 100 }) (expect 400)"
"BAD meal type -> $(Status '/nutrition/meals' @{ date = $today; mealType = 'brunch'; name = 'x'; calories = 100 }) (expect 400)"
"BAD water 5000 -> $(Status '/hydration/logs' @{ date = $today; amountMl = 5000 }) (expect 400)"
try { Invoke-WebRequest "$base/hydration/daily?date=$today" -UseBasicParsing | Out-Null; "no token -> unexpected success" } catch { "NO TOKEN -> $([int]$_.Exception.Response.StatusCode) (expect 401)" }
