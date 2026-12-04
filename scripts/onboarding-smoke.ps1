$base = 'http://localhost:4000/api/v1'
$email = "onb$(Get-Random)@gym.com"
function Call($path, $body, $token, $method = 'POST') {
  $headers = @{ 'Content-Type' = 'application/json' }
  if ($token) { $headers['Authorization'] = "Bearer $token" }
  try {
    $r = Invoke-WebRequest "$base$path" -Method $method -Headers $headers -Body ($body | ConvertTo-Json) -UseBasicParsing
    return @{ code = [int]$r.StatusCode; body = ($r.Content | ConvertFrom-Json) }
  } catch {
    $resp = $_.Exception.Response
    return @{ code = if ($resp) { [int]$resp.StatusCode } else { 0 }; body = $null }
  }
}
$reg = Call '/auth/register' @{ fullName='Alex Morgan'; email=$email; password='Str0ngPass!' }
$t = $reg.body.accessToken
"1. register -> $($reg.code)"
$send = Call '/auth/email/send-code' @{} $t
"2. send verification code -> $($send.code)  devCode=$($send.body.devCode)"
$bad = Call '/auth/email/verify' @{ code='0000' } $t
"3. wrong OTP (unless lucky) -> $($bad.code) (expect 400)"
$ok = Call '/auth/email/verify' @{ code=$send.body.devCode } $t
"4. correct OTP -> $($ok.code) (expect 200)"
$goal = Call '/users/me/profile' @{ goal='build_muscle' } $t 'PATCH'
"5. save goal -> $($goal.code)  goal=$($goal.body.profile.goal)"
$body = Call '/users/me/profile' @{ gender='male'; age=26; weightKg=72; heightCm=178; activityLevel='active'; completeOnboarding=$true } $t 'PATCH'
"6. save body profile -> $($body.code)  age=$($body.body.profile.age) weight=$($body.body.profile.weightKg) activity=$($body.body.profile.activityLevel) onboarded=$($body.body.onboardingCompleted) emailVerified=$($body.body.emailVerified)"
$me = Call '/users/me' @{} $t 'GET'
"7. get me -> $($me.code)  fullName=$($me.body.fullName) goal=$($me.body.profile.goal) gender=$($me.body.profile.gender)"
$invalid = Call '/users/me/profile' @{ activityLevel='superhero' } $t 'PATCH'
"8. invalid activity level -> $($invalid.code) (expect 400)"
$noauth = Call '/users/me' @{} $null 'GET'
"9. get me without token -> $($noauth.code) (expect 401)"
