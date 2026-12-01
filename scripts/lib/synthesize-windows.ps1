param(
  [Parameter(Mandatory = $true)][string]$ConfigPath,
  [Parameter(Mandatory = $true)][string]$OutputPath
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesisStream, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1
$asSpeechTask = $asTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
$voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object {
  $_.Language -eq 'id-ID'
} | Select-Object -First 1
if (-not $voice) { throw 'No Indonesian Windows voice (id-ID) is installed. Supply --audio-dir or use --tts gemini.' }

$config = Get-Content -Raw -Encoding UTF8 -LiteralPath $ConfigPath | ConvertFrom-Json
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
try {
  $synth.Voice = $voice
  Write-Output ('Windows TTS: ' + $voice.DisplayName)
  for ($index = 0; $index -lt $config.narasi.Count; $index++) {
    $operation = $synth.SynthesizeTextToStreamAsync($config.narasi[$index])
    $task = $asSpeechTask.Invoke($null, @($operation))
    $task.GetAwaiter().GetResult() | Out-Null
    $stream = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($task.Result)
    try {
      $output = [System.IO.File]::Create((Join-Path $OutputPath ('raw-line' + ($index + 1) + '.wav')))
      try { $stream.CopyTo($output) } finally { $output.Dispose() }
    } finally { $stream.Dispose() }
  }
} finally { $synth.Dispose() }
