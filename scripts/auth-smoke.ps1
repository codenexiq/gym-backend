$base = 'http://localhost:4000/api/v1/auth'
$email = "test$(Get-Random)@gym.com"
function Call($path, $body, $token) {
  $headers = @{ 'Content-Type' = 'application/json' }
  if ($token) { $headers['Authorization'] = "Bearer $token" }
  try {
    $r = Invoke-WebRequest "$base$path" -Method Post -Headers $headers -Body ($body | ConvertTo-Json) -UseBasicParsing
    return @{ code = [int]$r.StatusCode; body = ($r.Content | ConvertFrom-Json) }
  } catch {
    $resp = $_.Exception.Response
    $code = if ($resp) { [int]$resp.StatusCode } else { 0 }
    return @{ code = $code; body = $null }
  }
}
$reg = Call '/register' @{ fullName='Alex Morgan'; email=$email; password='Str0ngPass!' }
"1. register -> $($reg.code) (expect 201)  hasAccess=$([bool]$reg.body.accessToken)"
$dup = Call '/register' @{ fullName='Alex'; email=$email.ToUpper(); password='Str0ngPass!' }
"2. duplicate email uppercase -> $($dup.code) (expect 409)"
$weak = Call '/register' @{ fullName='X'; email="w$(Get-Random)@gym.com"; password='123' }
"3. weak password + short name -> $($weak.code) (expect 400)"
$login = Call '/login' @{ email=$email; password='Str0ngPass!' }
"4. login -> $($login.code) (expect 200)  hasRefresh=$([bool]$login.body.refreshToken)"
$badlogin = Call '/login' @{ email=$email; password='wrong' }
"5. wrong password -> $($badlogin.code) (expect 401)"
$refreshed = Call '/refresh' @{ refreshToken=$login.body.refreshToken }
"6. refresh -> $($refreshed.code) (expect 200)  newAccess=$([bool]$refreshed.body.accessToken)"
$reuse = Call '/refresh' @{ refreshToken=$login.body.refreshToken }
"7. reuse old refresh token -> $($reuse.code) (expect 401, rotated)"
$forgot = Call '/forgot-password' @{ email=$email }
"8. forgot-password -> $($forgot.code) (expect 200)  devCode=$($forgot.body.devCode)"
$reset = Call '/reset-password' @{ token=$forgot.body.devCode; password='NewStr0ng!' }
"9. reset-password -> $($reset.code) (expect 200)"
$loginNew = Call '/login' @{ email=$email; password='NewStr0ng!' }
"10. login with new password -> $($loginNew.code) (expect 200)"
$logout = Call '/logout' @{ refreshToken=$loginNew.body.refreshToken }
"11. logout -> $($logout.code) (expect 204)"
