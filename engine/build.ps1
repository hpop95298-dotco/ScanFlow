<#
.SYNOPSIS
  Configures, builds and tests the ScanFlow C++ engine.
.DESCRIPTION
  Uses CMake from PATH, or the copy bundled with Visual Studio / Build Tools.
  Output goes to engine/out/build. Requires network access on first configure
  (fetches nlohmann/json and GoogleTest with pinned SHA-256 hashes).
.EXAMPLE
  ./engine/build.ps1
  ./engine/build.ps1 -Config Debug -SkipTests
#>
param(
  [ValidateSet('Release', 'Debug')]
  [string]$Config = 'Release',
  [switch]$SkipTests
)

$ErrorActionPreference = 'Stop'
$engineDir = $PSScriptRoot
$buildDir = Join-Path $engineDir 'out/build'

function Find-CMake {
  $onPath = Get-Command cmake -ErrorAction SilentlyContinue
  if ($onPath) { return $onPath.Source }
  $vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
  if (Test-Path $vswhere) {
    $vsPath = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
    if ($vsPath) {
      $candidate = Join-Path $vsPath 'Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin\cmake.exe'
      if (Test-Path $candidate) { return $candidate }
    }
  }
  throw 'CMake not found. Install CMake, or Visual Studio Build Tools with the "Desktop development with C++" workload.'
}

$cmake = Find-CMake
$ctest = Join-Path (Split-Path $cmake) 'ctest.exe'
if (-not (Test-Path $ctest)) { $ctest = 'ctest' }

Write-Host "Using CMake: $cmake"
$buildTests = 'ON'
if ($SkipTests) { $buildTests = 'OFF' }
& $cmake -S $engineDir -B $buildDir "-DSCANFLOW_ENGINE_BUILD_TESTS=$buildTests"
if ($LASTEXITCODE -ne 0) { throw 'CMake configure failed.' }

& $cmake --build $buildDir --config $Config --parallel
if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }

if (-not $SkipTests) {
  & $ctest --test-dir $buildDir -C $Config --output-on-failure
  if ($LASTEXITCODE -ne 0) { throw 'Engine tests failed.' }
}

Write-Host "Engine built: $buildDir ($Config)"
