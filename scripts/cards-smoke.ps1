param([string]$Email)
$base = 'http://127.0.0.1:4000/api/v1'
$login = Invoke-RestMethod "$base/auth/login" -Method Post -ContentType 'application/json' -Body (@{ email = $Email; password = 'Str0ngPass!' } | ConvertTo-Json)
$h = @{ Authorization = "Bearer $($login.accessToken)" }
function Code($method, $path) { try { (Invoke-WebRequest "$base$path" -Headers $h -Method $method -UseBasicParsing).StatusCode } catch { [int]$_.Exception.Response.StatusCode } }

$list = (Invoke-RestMethod "$base/workouts" -Headers $h).workouts
"WORKOUTS ($($list.Count)): " + (($list | ForEach-Object { "$($_.name)[$($_.level),$($_.estimatedMinutes)m,$($_.exerciseCount)ex,fav=$($_.isFavorite),img=$([bool]$_.imageUrl)]" }) -join ' | ')

$today = (Invoke-RestMethod "$base/workouts/today" -Headers $h).workout
"TODAY: $($today.name) $($today.estimatedMinutes)m $($today.exerciseCount) exercises img=$([bool]$today.imageUrl)"

$target = ($list | Where-Object { $_.name -eq 'Leg Day Strength' }).id
$f1 = Invoke-RestMethod "$base/workouts/$target/favorite" -Headers $h -Method Put
$f2 = Invoke-RestMethod "$base/workouts/$target/favorite" -Headers $h -Method Put
$afterAdd = (Invoke-RestMethod "$base/workouts" -Headers $h).workouts
"FAVORITE add twice -> $($f1.isFavorite), $($f2.isFavorite); list now first = $($afterAdd[0].name) (favorites sort first), fav rows for it = $((& 'D:\xampp\mysql\bin\mysql.exe' -u root -h 127.0.0.1 -N -e "SELECT COUNT(*) FROM gym_fitness_app.favorite_workouts f JOIN gym_fitness_app.workout_plans p ON p.id=f.workout_plan_id JOIN gym_fitness_app.users u ON u.id=f.user_id WHERE p.public_id='$target' AND u.email='$Email'") | Select-Object -First 1) (must be 1)"
$r1 = Invoke-RestMethod "$base/workouts/$target/favorite" -Headers $h -Method Delete
$r2 = Invoke-RestMethod "$base/workouts/$target/favorite" -Headers $h -Method Delete
"UNFAVORITE twice -> $($r1.isFavorite), $($r2.isFavorite) (both false, no error)"
"BAD id -> $(Code 'Put' '/workouts/not-a-uuid/favorite') (expect 400)"
"UNKNOWN plan -> $(Code 'Put' '/workouts/6f1c0e44-0000-4000-8000-000000000000/favorite') (expect 404)"

$a = (Invoke-RestMethod "$base/articles" -Headers $h).articles
"ARTICLES ($($a.Count)): " + (($a | ForEach-Object { "#$($_.tag) '$($_.title.Substring(0,[Math]::Min(35,$_.title.Length)))...' by $($_.authorName)" }) -join ' | ')
"first article newest? $($a[0].publishedAt) >= $($a[-1].publishedAt)"
try { Invoke-WebRequest "$base/articles" -UseBasicParsing | Out-Null; "articles no token -> unexpected success" } catch { "ARTICLES no token -> $([int]$_.Exception.Response.StatusCode) (expect 401)" }
