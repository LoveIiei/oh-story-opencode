# oh-story-opencode Setup Script (Windows)
param(
    [string]$Target = "",
    [string]$Source = "",
    [switch]$Force
)

$ErrorActionPreference = "Stop"
$scriptVersion = "1.0.0"

Write-Host @"
============================================================
  oh-story-opencode Setup v$scriptVersion
============================================================
"@

# ─── Helpers ───

function Test-OhStoryRepo {
    param([string]$Path)
    return (Test-Path (Join-Path $Path ".opencode\skills\story-setup\SKILL.md") -PathType Leaf)
}

function Test-UserProject {
    param([string]$Path)
    # A user project is a directory that is NOT the oh-story-opencode repo itself
    return (-not (Test-OhStoryRepo $Path))
}

function Copy-DirectoryMerge {
    param(
        [string]$SourceDir,
        [string]$DestDir,
        [switch]$SkipExisting
    )
    if (-not (Test-Path $SourceDir)) { return }
    if (-not (Test-Path $DestDir)) {
        New-Item -ItemType Directory -Path $DestDir -Force | Out-Null
    }

    $skipDirs = @('node_modules', '.git')
    Get-ChildItem -Path $SourceDir -Recurse | Where-Object {
        $skipDirs -notcontains $_.Name -and
        ($_.FullName -split '[\\/]' | Where-Object { $skipDirs -contains $_ }).Count -eq 0
    } | ForEach-Object {
        $relativePath = $_.FullName.Substring($SourceDir.Length).TrimStart('\')
        $destPath = Join-Path $DestDir $relativePath
        if ($_.PSIsContainer) {
            if (-not (Test-Path $destPath)) {
                New-Item -ItemType Directory -Path $destPath -Force | Out-Null
            }
        } else {
            $destDirPath = Split-Path $destPath -Parent
            if (-not (Test-Path $destDirPath)) {
                New-Item -ItemType Directory -Path $destDirPath -Force | Out-Null
            }
            if ($SkipExisting -and (Test-Path $destPath)) {
                Write-Host "  SKIP: $relativePath (already exists)"
            } else {
                Copy-Item -Path $_.FullName -Destination $destPath -Force
                Write-Host "  COPY: $relativePath"
            }
        }
    }
}

function Merge-OpenCodeConfig {
    param(
        [string]$TemplatePath,
        [string]$TargetPath
    )

    if (-not (Test-Path $TemplatePath)) {
        Write-Warning "Template opencode.json not found at: $TemplatePath"
        return
    }

    # Read template config
    $template = Get-Content -Raw -Path $TemplatePath | ConvertFrom-Json

    # Read target config (if exists)
    $target = $null
    if (Test-Path $TargetPath) {
        $target = Get-Content -Raw -Path $TargetPath | ConvertFrom-Json
    } else {
        $target = [PSCustomObject]@{}
    }

    $changes = @()

    # Helper: collect existing array items safely
    function Get-JsonArray {
        param($Obj, $PropName)
        if ($Obj -eq $null) { return @() }
        try {
            $val = $Obj.$PropName
            if ($val -eq $null) { return @() }
            if ($val -is [array]) { return @($val) }
            return @($val)
        } catch { return @() }
    }

    # Merge instructions (unique paths, append new ones)
    $existingInstr = Get-JsonArray $target "instructions"
    if ($template.PSObject.Properties.Name -contains "instructions") {
        $allInstr = @($existingInstr)
        foreach ($instr in $template.instructions) {
            if ($instr -notin $allInstr) {
                $allInstr += $instr
                $changes += "+ instructions: $instr"
            }
        }
        if ($allInstr.Count -gt 0) {
            $target | Add-Member -MemberType NoteProperty -Name "instructions" -Value $allInstr -Force
        }
    }

    # Merge skills.paths (unique paths, append new ones)
    if ($template.PSObject.Properties.Name -contains "skills") {
        $existingPaths = @()
        if ($target.PSObject.Properties.Name -contains "skills") {
            $existingPaths = Get-JsonArray $target.skills "paths"
        }
        $allPaths = @($existingPaths)
        if ($template.skills.PSObject.Properties.Name -contains "paths") {
            foreach ($p in $template.skills.paths) {
                if ($p -notin $allPaths) {
                    $allPaths += $p
                    $changes += "+ skills.paths: $p"
                }
            }
        }
        if (-not ($target.PSObject.Properties.Name -contains "skills")) {
            $target | Add-Member -MemberType NoteProperty -Name "skills" -Value ([PSCustomObject]@{}) -Force
        }
        $target.skills | Add-Member -MemberType NoteProperty -Name "paths" -Value $allPaths -Force
    }

    # Merge agent definitions (only add if not exists)
    if ($template.PSObject.Properties.Name -contains "agent") {
        if (-not ($target.PSObject.Properties.Name -contains "agent")) {
            $target | Add-Member -MemberType NoteProperty -Name "agent" -Value ([PSCustomObject]@{}) -Force
        }
        foreach ($agentName in $template.agent.PSObject.Properties.Name) {
            if (-not ($target.agent.PSObject.Properties.Name -contains $agentName)) {
                $target.agent | Add-Member -MemberType NoteProperty -Name $agentName -Value ($template.agent.$agentName) -Force
                $changes += "+ agent: $agentName"
            }
        }
    }

    # Merge command definitions (only add if not exists)
    if ($template.PSObject.Properties.Name -contains "command") {
        if (-not ($target.PSObject.Properties.Name -contains "command")) {
            $target | Add-Member -MemberType NoteProperty -Name "command" -Value ([PSCustomObject]@{}) -Force
        }
        foreach ($cmdName in $template.command.PSObject.Properties.Name) {
            if (-not ($target.command.PSObject.Properties.Name -contains $cmdName)) {
                $target.command | Add-Member -MemberType NoteProperty -Name $cmdName -Value ($template.command.$cmdName) -Force
                $changes += "+ command: $cmdName"
            }
        }
    }
    # Preserve $schema if target had it
    if (-not ($target.PSObject.Properties.Name -contains '$schema') -and $template.PSObject.Properties.Name -contains '$schema') {
        $target | Add-Member -MemberType NoteProperty -Name '$schema' -Value $template.'$schema' -Force
    }

    # Write merged config
    $json = $target | ConvertTo-Json -Depth 10 -Compress
    # Pretty-print with 2-space indent
    Set-Content -Path $TargetPath -Value $json -Encoding UTF8

    if ($changes.Count -gt 0) {
        Write-Host "  opencode.json merged ($($changes.Count) additions):"
        foreach ($c in $changes) { Write-Host "    $c" }
    } else {
        Write-Host "  opencode.json: no new entries to add"
    }
}

# ─── Main ───

$isOhStory = Test-OhStoryRepo (Get-Location)
$sourcePath = ""
$targetPath = ""

if ($isOhStory) {
    Write-Host "Detected: oh-story-opencode source repository"
    Write-Host "Mode: Deploy TO a target user project"
    $sourcePath = Resolve-Path (Get-Location)

    if (-not $Target) {
        $Target = Read-Host "Enter target project directory path"
    }
    if (-not (Test-Path $Target)) {
        Write-Error "Target directory does not exist: $Target"
        exit 1
    }
    $targetPath = Resolve-Path $Target
} else {
    Write-Host "Detected: User project directory"
    Write-Host "Mode: Deploy FROM a source oh-story-opencode clone"
    $targetPath = Resolve-Path (Get-Location)

    if ($Source) {
        $sourcePath = Resolve-Path $Source -ErrorAction SilentlyContinue
    }
    if (-not $sourcePath) {
        if (-not $Source) {
            $Source = Read-Host "Enter source oh-story-opencode directory path"
        }
        if (-not (Test-Path $Source)) {
            Write-Error "Source directory does not exist: $Source"
            exit 1
        }
        $sourcePath = Resolve-Path $Source
    }
    if (-not (Test-OhStoryRepo $sourcePath)) {
        Write-Error "Source directory does not appear to be an oh-story-opencode clone: $sourcePath"
        exit 1
    }
}

Write-Host ""
Write-Host "Source: $sourcePath"
Write-Host "Target: $targetPath"
Write-Host ""

# Confirm unless -Force
if (-not $Force) {
    $confirm = Read-Host "Proceed with deployment? [Y/n]"
    if ($confirm -ne "" -and $confirm -ne "Y" -and $confirm -ne "y") {
        Write-Host "Aborted."
        exit 0
    }
}

# ─── Step 1: Copy .opencode/ directory ───
Write-Host "── Copying .opencode/ directory ──"
Copy-DirectoryMerge -SourceDir (Join-Path $sourcePath ".opencode") -DestDir (Join-Path $targetPath ".opencode") -SkipExisting

# ─── Step 2: Merge opencode.json ───
Write-Host "── Merging opencode.json ──"
Merge-OpenCodeConfig -TemplatePath (Join-Path $sourcePath "opencode.json") -TargetPath (Join-Path $targetPath "opencode.json")

# ─── Step 3: Copy templates/ directory (rules, templates) ───
Write-Host "── Copying templates/ directory ──"
Copy-DirectoryMerge -SourceDir (Join-Path $sourcePath "templates") -DestDir (Join-Path $targetPath "templates") -SkipExisting

# ─── Step 4: Copy AGENTS.md template to target if not exists ───
$agentsTmplPath = Join-Path $sourcePath "templates\AGENTS.md.tmpl"
$agentsDestPath = Join-Path $targetPath "AGENTS.md"
if ((Test-Path $agentsTmplPath) -and -not (Test-Path $agentsDestPath)) {
    Copy-Item -Path $agentsTmplPath -Destination $agentsDestPath
    Write-Host "  COPY: AGENTS.md (from template)"
} elseif (Test-Path $agentsDestPath) {
    Write-Host "  SKIP: AGENTS.md (already exists)"
}

# ─── Step 5: Copy context template to 追踪/ if not exists ───
$ctxTmplPath = Join-Path $sourcePath "templates\上下文.md.tmpl"
$trackingDir = Join-Path $targetPath "追踪"
$ctxDestPath = Join-Path $trackingDir "上下文.md"
if (Test-Path $ctxTmplPath) {
    if (-not (Test-Path $trackingDir)) {
        New-Item -ItemType Directory -Path $trackingDir -Force | Out-Null
    }
    if (-not (Test-Path $ctxDestPath)) {
        Copy-Item -Path $ctxTmplPath -Destination $ctxDestPath
        Write-Host "  COPY: 追踪/上下文.md (from template)"
    } else {
        Write-Host "  SKIP: 追踪/上下文.md (already exists)"
    }
}

# ─── Step 6: Create .story-deployed ───
$deployDate = Get-Date -Format "yyyy-MM-dd"
"$scriptVersion`n$deployDate" | Set-Content -Path (Join-Path $targetPath ".story-deployed") -Encoding UTF8
Write-Host "  CREATED: .story-deployed (v$scriptVersion, $deployDate)"

# ─── Complete ───
Write-Host @"

============================================================
  Deployment Complete!
============================================================

Next steps:
  1. Restart your OpenCode session in this project
  2. Use /story or say "开始写书" to enter the writing flow
  3. Available agents: @story-architect @character-designer
     @narrative-writer @consistency-checker @story-researcher
     @story-explorer @chapter-extractor

Happy writing!
"@
