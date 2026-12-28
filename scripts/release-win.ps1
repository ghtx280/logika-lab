$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$stamp = Get-Date -Format 'yyMMddHHmm'
$version = "0.0.$stamp"
node -e "const fs=require('fs'); const v=process.argv[1]; for (const f of ['package.json','src-tauri/tauri.conf.json']) { const d=JSON.parse(fs.readFileSync(f,'utf8')); d.version=v; fs.writeFileSync(f, JSON.stringify(d,null,2)+'\n'); }" $version
if (-not (Test-Path 'resources\python\win32-x64')) { node scripts/fetch-python.mjs --target=win32-x64 }
node scripts/build-runtime.mjs --target=win32-x64
npm run check
npm run build
$env:LOGIKA_LAB_URL = 'https://logika-lab-d3249d.vercel.app'
Push-Location src-tauri
cargo build --release
Pop-Location
New-Item -ItemType Directory -Force 'dist\releases' | Out-Null
$out = "dist\releases\LogikaLab-$stamp-win-x64.exe"
Copy-Item 'src-tauri\target\release\logika-lab.exe' $out
$hash = (Get-FileHash $out -Algorithm SHA256).Hash.ToLower()
"$hash  LogikaLab-$stamp-win-x64.exe" | Set-Content "$out.sha256"
Write-Host "Built $out version $version"
