$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function Get-CreatorFlowArtifact($name,$url,$sha){
    if (!(Test-Path -LiteralPath $name)) { Invoke-WebRequest -Uri $url -OutFile $name }
    if ((Get-FileHash -LiteralPath $name).Hash -ne $sha) { throw "Checksum failed for $name" }
}
function Expand-CreatorFlowArtifact($file,$folder){
    if (Test-Path $folder) { return }
    & .\node_modules\7zip-bin\win\x64\7za.exe x $file "-o$folder" '-xr!default_app.asar'
    if ($LASTEXITCODE) { throw "Extraction failed for $file" }
}
Get-CreatorFlowArtifact runtime.zip 'https://npmmirror.com/mirrors/electron/42.11.18/electron-v42.11.18-win32-x64.zip' '95DB2E9CDBE61D292F28BA42E863518B605115A79E6AEBB3C21D5A99B28F35BA'
Get-CreatorFlowArtifact nsis.7z 'https://npmmirror.com/mirrors/electron-builder-binaries/nsis-3.0.4.1/nsis-3.0.4.1.7z' '9877DF902530F96357D13A7A31AE2B9DF67F48B11FFC9A1700A7C961574EC5FA'
Expand-CreatorFlowArtifact runtime.zip payload
Expand-CreatorFlowArtifact nsis.7z nsis
if (Test-Path payload/electron.exe) { Rename-Item -LiteralPath payload/electron.exe -NewName CreatorFlow.exe }
New-Item -ItemType Directory -Force payload/resources/app,../release | Out-Null
