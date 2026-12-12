# Synthesises the how-to video's narration (scripts/media/howto-narration.json) with a local Windows voice.
#   powershell -ExecutionPolicy Bypass -File scripts/howto-voice.ps1 [-Voice "Microsoft Mark"] [-Rate 0.92] [-OutDir path]
# Each line's "say" is an SSML fragment: <say-as interpret-as="characters"> spells UPI / UTR / OTP letter by letter,
# <phoneme> gives Saathi its Hindi sound, <break> adds a pause. "show" is the caption.
# Output: docs/video/narration/NN.wav (one file per line). Nothing leaves the machine.
param([string]$Voice = 'Microsoft Mark', [double]$Rate = 0.92, [string]$OutDir = '')
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]

# await a WinRT IAsyncOperation<T> from Windows PowerShell
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
  })[0]
function Await($op, [Type]$type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  $task.Wait(-1) | Out-Null
  $task.Result
}

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$lines = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'scripts/media/howto-narration.json') | ConvertFrom-Json
$out = if ($OutDir) { $OutDir } else { Join-Path $root 'docs/video/narration' }
New-Item -ItemType Directory -Force $out | Out-Null

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$v = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -eq $Voice } | Select-Object -First 1
if (-not $v) { throw "Voice '$Voice' is not installed" }
$synth.Voice = $v
# the SSML <prosody rate> attribute is ignored by these voices: set the rate on the synthesizer
$synth.Options.SpeakingRate = $Rate

$i = 0
foreach ($line in $lines) {
  $text = $line.say
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>$text</speak>"
  $stream = Await ($synth.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  $null = Await ($reader.LoadAsync([uint32]$stream.Size)) ([uint32])
  $bytes = New-Object byte[] ([int]$stream.Size)
  $reader.ReadBytes($bytes)
  $file = Join-Path $out ('{0:D2}.wav' -f $i)
  [IO.File]::WriteAllBytes($file, $bytes)
  $i++
}
Write-Output "wrote $i narration files to $out"
