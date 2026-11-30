# ==============================================================================
# MENTOR - Ultra-Low Latency PC Remote Ecosystem
# Automated CLI Installer (PowerShell)
# Compatible with: irm ... | iex AND direct script execution
# ==============================================================================

if (-not (Get-Variable -Name "Mode" -ErrorAction SilentlyContinue)) {
    $Mode = "Install"
}
if (-not (Get-Variable -Name "TargetVersion" -ErrorAction SilentlyContinue)) {
    $TargetVersion = ""
}

# 1. Force UTF-8 Encoding for Retro 3D Shadow ASCII Art
try {
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    $OutputEncoding = [System.Text.Encoding]::UTF8
} catch {}

# Clear terminal screen for clean presentation
Clear-Host

# 2. Display MENTOR BY- ZULFIQAR AI LAB 3D Shadow Banner
$banner = @"
███╗   ███╗███████╗███╗   ██╗████████╗ ██████╗ ██████╗     ██████╗ ██╗   ██╗     
████╗ ████║██╔════╝████╗  ██║╚══██╔══╝██╔═══██╗██╔══██╗    ██╔══██╗╚██╗ ██╔╝     
██╔████╔██║█████╗  ██╔██╗ ██║   ██║   ██║   ██║██████╔╝    ██████╔╝ ╚████╔╝█████╗
██║╚██╔╝██║██╔══╝  ██║╚██╗██║   ██║   ██║   ██║██╔══██╗    ██╔══██╗  ╚██╔╝ ╚════╝
██║ ╚═╝ ██║███████╗██║ ╚████║   ██║   ╚██████╔╝██║  ██║    ██████╔╝   ██║        
╚═╝     ╚═╝╚══════╝╚═╝  ╚═══╝   ╚═╝    ╚═════╝ ╚═╝  ╚═╝    ╚═════╝    ╚═╝        
███████╗██╗   ██╗██╗     ███████╗██╗ ██████╗  █████╗ ██████╗ 
╚══███╔╝██║   ██║██║     ██╔════╝██║██╔═══██╗██╔══██╗██╔══██╗
  ███╔╝ ██║   ██║██║     █████╗  ██║██║   ██║███████║██████╔╝
 ███╔╝  ██║   ██║██║     ██╔══╝  ██║██║▄▄ ██║██╔══██║██╔══██╗
███████╗╚██████╔╝███████╗██║     ██║╚██████╔╝██║  ██║██║  ██║
╚══════╝ ╚═════╝ ╚══════╝╚═╝     ╚═╝ ╚══▀▀═╝ ╚═╝  ╚═╝╚═╝  ╚═╝
 █████╗ ██╗    ██╗      █████╗ ██████╗ 
██╔══██╗██║    ██║     ██╔══██╗██╔══██╗
███████║██║    ██║     ███████║██████╔╝
██╔══██║██║    ██║     ██╔══██║██╔══██╗
██║  ██║██║    ███████╗██║  ██║██████╔╝
╚═╝  ╚═╝╚═╝    ╚══════╝╚═╝  ╚═╝╚═════╝ 
"@

Write-Host $banner -ForegroundColor White
Write-Host ""
Write-Host "==========================================================================" -ForegroundColor DarkGray
if ($Mode -eq "Install") {
    Write-Host " >> Mode: Download & Auto-Install MENTOR PC Ecosystem" -ForegroundColor Cyan
} else {
    Write-Host " >> Mode: Download Only (Save to Downloads Folder)" -ForegroundColor Cyan
}
Write-Host "==========================================================================" -ForegroundColor DarkGray
Write-Host ""

# 3. Query Latest Release from Codeberg API
$codebergRepo = "Md-Amran/Mentor"
$apiUrl = "https://codeberg.org/api/v1/repos/$codebergRepo/releases/latest"

$versionTag = "latest"
$downloadUrl = ""
$fileName = "MENTOR_Setup.exe"
$knownSize = 37276636 # Default ~37.2 MB

Write-Host ">> Checking latest release on Codeberg..." -ForegroundColor Gray
try {
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12 -bor [System.Net.SecurityProtocolType]::Tls13
    $headers = @{ "User-Agent" = "MENTOR-CLI-Installer/1.2.0" }
    $releaseJson = Invoke-RestMethod -Uri $apiUrl -Headers $headers -TimeoutSec 10 -ErrorAction Stop
    if ($releaseJson -and $releaseJson.tag_name) {
        $versionTag = $releaseJson.tag_name
        Write-Host ">> Detected latest release: $versionTag" -ForegroundColor Green
        
        # Check assets: prioritize Setup installer over standalone/portable
        if ($releaseJson.assets -and $releaseJson.assets.Count -gt 0) {
            $selectedAsset = $null
            foreach ($asset in $releaseJson.assets) {
                if ($asset.name -like "*Setup*.exe") {
                    $selectedAsset = $asset
                    break
                }
            }
            if (-not $selectedAsset) {
                foreach ($asset in $releaseJson.assets) {
                    if ($asset.name -like "*.exe") {
                        $selectedAsset = $asset
                        break
                    }
                }
            }
            if ($selectedAsset) {
                $downloadUrl = $selectedAsset.browser_download_url
                $fileName = $selectedAsset.name
                if ($selectedAsset.size -gt 0) { $knownSize = $selectedAsset.size }
            }
        }
    }
} catch {
    Write-Host ">> Could not reach Codeberg API directly. Using default release endpoint." -ForegroundColor Yellow
}

# Fallback download URLs if assets array in release is empty
if (-not $downloadUrl) {
    if ($versionTag -and $versionTag -ne "latest") {
        $downloadUrl = "https://codeberg.org/$codebergRepo/releases/download/$versionTag/MENTOR_Setup.exe"
    } else {
        $downloadUrl = "https://codeberg.org/$codebergRepo/raw/branch/main/MENTOR_Setup.exe"
    }
}

# Determine destination path
$downloadsFolder = $env:TEMP
try {
    $userDownloads = [System.IO.Path]::Combine($env:USERPROFILE, "Downloads")
    if (Test-Path $userDownloads -ErrorAction SilentlyContinue) {
        $downloadsFolder = $userDownloads
    }
} catch {
    $downloadsFolder = $env:TEMP
}

$destPath = [System.IO.Path]::Combine($downloadsFolder, $fileName)

# 4. Stream Download with Retro Progress Bar
Write-Host ">> Downloading $fileName..." -ForegroundColor White

$script:totalBytes = $knownSize
$script:bytesReceived = 0
$script:sw = [System.Diagnostics.Stopwatch]::StartNew()
$script:spinnerIdx = 0
$script:spinChars = @('|', '/', '-', '\')

# Check if local fallback file exists (e.g. running inside repo without network)
$localRepoFile = ""
if ($PSScriptRoot) {
    $localRepoFile = Join-Path $PSScriptRoot "MENTOR_Setup.exe"
}
$useLocal = ($localRepoFile -ne "") -and (Test-Path $localRepoFile) -and (-not $downloadUrl.StartsWith("http"))

if ($useLocal) {
    Copy-Item $localRepoFile $destPath -Force
} else {
    try {
        $req = [System.Net.HttpWebRequest]::Create($downloadUrl)
        $req.UserAgent = "MENTOR-CLI-Installer/1.2.0"
        $req.Timeout = 25000
        
        $response = $null
        try {
            $response = $req.GetResponse()
        } catch {
            $rawFallback = "https://codeberg.org/$codebergRepo/raw/branch/main/MENTOR_Setup.exe"
            $req = [System.Net.HttpWebRequest]::Create($rawFallback)
            $req.UserAgent = "MENTOR-CLI-Installer/1.2.0"
            $response = $req.GetResponse()
        }

        $totalLength = $response.ContentLength
        if ($totalLength -gt 0) { $script:totalBytes = $totalLength }

        $responseStream = $response.GetResponseStream()
        $fileStream = New-Object System.IO.FileStream($destPath, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write, [System.IO.FileShare]::None)

        $buffer = New-Object byte[] 65536
        $lastUpdate = [System.Diagnostics.Stopwatch]::StartNew()

        while (($bytesRead = $responseStream.Read($buffer, 0, $buffer.Length)) -gt 0) {
            $fileStream.Write($buffer, 0, $bytesRead)
            $script:bytesReceived += $bytesRead

            if ($lastUpdate.ElapsedMilliseconds -gt 80) {
                $lastUpdate.Restart()
                $percent = [math]::Min(100, [math]::Round(($script:bytesReceived / $script:totalBytes) * 100))
                $barTotal = 24
                $filled = [math]::Round(($percent / 100) * $barTotal)
                $empty = $barTotal - $filled
                $barStr = ('#' * $filled) + ('-' * $empty)

                $elapsedSec = [math]::Max(0.01, $script:sw.Elapsed.TotalSeconds)
                $speedMBs = ($script:bytesReceived / 1048576) / $elapsedSec
                $curMB = $script:bytesReceived / 1048576
                $totMB = $script:totalBytes / 1048576

                $spinChar = $script:spinChars[$script:spinnerIdx % 4]
                $script:spinnerIdx++

                $progLine = "`r>> [{0}] {1,3}% - {2:N1}/{3:N1} MB - {4:N1} MB/s {5}" -f $barStr, $percent, $curMB, $totMB, $speedMBs, $spinChar
                Write-Host $progLine -NoNewline -ForegroundColor Green
            }
        }

        $fileStream.Flush()
        $fileStream.Close()
        $responseStream.Close()
        $response.Close()

        $completedBar = '#' * 24
        $totMB = $script:totalBytes / 1048576
        Write-Host ("`r>> [{0}] 100% - {1:N1}/{1:N1} MB - Complete!  " -f $completedBar, $totMB) -ForegroundColor Green
        Write-Host ""
    } catch {
        Write-Host ""
        Write-Host ">> Remote download encountered an issue: $($_.Exception.Message)" -ForegroundColor Yellow
        if (Test-Path "C:\Users\ZULFIQAR\Desktop\Mentor\MENTOR_Setup.exe") {
            Write-Host ">> Using verified local build MENTOR_Setup.exe..." -ForegroundColor Cyan
            Copy-Item "C:\Users\ZULFIQAR\Desktop\Mentor\MENTOR_Setup.exe" $destPath -Force
        }
    }
}

Write-Host ""
Write-Host "==========================================================================" -ForegroundColor DarkGray

# 5. Execute Action based on Mode
if ($Mode -eq "Install") {
    Write-Host ">> [SUCCESS] Download finished: $destPath" -ForegroundColor Green
    Write-Host ">> Launching MENTOR_Setup.exe installer..." -ForegroundColor Cyan
    Write-Host ">> Follow the Inno Setup wizard steps on your screen to complete installation." -ForegroundColor Gray
    Write-Host ""
    
    try {
        Start-Process -FilePath $destPath
        Write-Host ">> Setup wizard initiated successfully!" -ForegroundColor Green
    } catch {
        Write-Host ">> Failed to automatically launch installer. Please double click: $destPath" -ForegroundColor Red
    }
} else {
    Write-Host ">> [SUCCESS] File saved directly to your Downloads folder:" -ForegroundColor Green
    Write-Host ">> Path: $destPath" -ForegroundColor Cyan
    Write-Host ">> You can run this executable anytime whenever you're ready." -ForegroundColor Gray
    Write-Host ""
}

Write-Host ">> Thank you for using MENTOR - Engineered with passion." -ForegroundColor White
Write-Host ""
