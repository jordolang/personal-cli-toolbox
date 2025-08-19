# CTTcustom.ps1
# Custom overrides and additions for CTT

# Preserve reference to upstream Show-Help, if it exists, before we override it
if (-not (Get-Variable -Name Upstream_Show_Help -Scope Script -ErrorAction SilentlyContinue)) {
    $script:Upstream_Show_Help = $null
}
$existingShowHelp = Get-Command Show-Help -CommandType Function -ErrorAction SilentlyContinue
if ($existingShowHelp) {
    $script:Upstream_Show_Help = $existingShowHelp.ScriptBlock
}

function Show-Help {
    [CmdletBinding()]
    param()

    # Call original Show-Help if we preserved it
    if ($script:Upstream_Show_Help) {
        & $script:Upstream_Show_Help
    }

    Write-Host ""
    Write-Host "=== Custom Aliases & Commands ===" -ForegroundColor Cyan

    $printed = $false

    # If a global hashtable of custom aliases was provided, print it first
    if (Get-Variable -Name CTT_CustomAliases -Scope Global -ErrorAction SilentlyContinue) {
        try {
            $CTT_CustomAliases.GetEnumerator() |
                Sort-Object Name |
                ForEach-Object {
                    # Highlight alias name, then target in gray
                    Write-Host ("  {0}" -f $_.Name) -ForegroundColor Yellow -NoNewline
                    Write-Host (" -> {0}" -f $_.Value) -ForegroundColor DarkGray
                    $printed = $true
                }
        } catch {
            Write-Host "  (Failed to enumerate CTT_CustomAliases)" -ForegroundColor DarkGray
        }
    }

    # Also enumerate PowerShell aliases available in this session (exclude ReadOnly/Constant)
    try {
        $aliases = Get-Alias |
            Where-Object {
                $opt = $_.Options.ToString()
                ($opt -notmatch 'ReadOnly') -and ($opt -notmatch 'Constant')
            } |
            Sort-Object Name
        foreach ($a in $aliases) {
            Write-Host ("  {0}" -f $a.Name) -ForegroundColor Yellow -NoNewline
            Write-Host (" -> {0}" -f $a.Definition) -ForegroundColor DarkGray
            $printed = $true
        }
    } catch {
        # ignore
    }

    # If a global list of custom commands was provided, print them
    if (Get-Variable -Name CTT_CustomCommands -Scope Global -ErrorAction SilentlyContinue) {
        try {
            foreach ($c in $CTT_CustomCommands) {
                if ($c -is [string]) {
                    Write-Host ("  {0}" -f $c) -ForegroundColor Yellow
                } elseif ($c.PSObject.Properties.Match('Name').Count -and $c.PSObject.Properties.Match('Usage').Count) {
                    Write-Host ("  {0}" -f $c.Name) -ForegroundColor Yellow -NoNewline
                    Write-Host (": {0}" -f $c.Usage) -ForegroundColor DarkGray
                    if ($c.PSObject.Properties.Match('Description').Count -and $c.Description) {
                        Write-Host ("       {0}" -f $c.Description) -ForegroundColor DarkGray
                    }
                }
                $printed = $true
            }
        } catch {
            Write-Host "  (Failed to enumerate CTT_CustomCommands)" -ForegroundColor DarkGray
        }
    }

    # Explicitly surface notable custom commands if present
    foreach ($cmdName in @('merge-and-deploy','deploy-to-production')) {
        $cmd = Get-Command -Name $cmdName -ErrorAction SilentlyContinue
        if ($cmd) {
            Write-Host ("  {0}" -f $cmdName) -ForegroundColor Yellow -NoNewline
            Write-Host " -> (function/command available)" -ForegroundColor DarkGray
            $printed = $true
        }
    }

    # Functions defined in profile locations
    try {
        $profileRoot = Join-Path $HOME 'Documents\PowerShell'
        $profileFuncs = Get-Command -CommandType Function |
            Where-Object {
                $_.ScriptBlock -and $_.ScriptBlock.File -and 
                ($_.ScriptBlock.File -like "$profileRoot*" -or $_.ScriptBlock.File -like "*CTTcustom.ps1*")
            } |
            Sort-Object Name
        foreach ($f in $profileFuncs) {
            Write-Host ("  {0}" -f $f.Name) -ForegroundColor Yellow -NoNewline
            Write-Host (" -> (function in profile)" ) -ForegroundColor DarkGray
            $printed = $true
        }
    } catch {}

    if (-not $printed) {
        Write-Host "  (No custom aliases/commands found.)" -ForegroundColor DarkGray
    }

    Write-Host ""
    Write-Host "=== Notable NPM Commands ===" -ForegroundColor Cyan

    # If there's a package.json in the current directory, show its scripts
    if (Test-Path -LiteralPath "./package.json") {
        try {
            $pkg = Get-Content -Raw -LiteralPath "./package.json" | ConvertFrom-Json -ErrorAction Stop
            if ($pkg.scripts) {
                Write-Host "  package.json scripts:" -ForegroundColor Green
                $pkg.scripts.PSObject.Properties |
                    Sort-Object Name |
                    ForEach-Object {
                        Write-Host ("    npm run {0}" -f $_.Name) -ForegroundColor Yellow -NoNewline
                        Write-Host (" -> {0}" -f $_.Value) -ForegroundColor DarkGray
                    }
            }
        } catch {
            Write-Host "  (Could not parse package.json)" -ForegroundColor DarkGray
        }
    }

    $npmList = @(
        @{ cmd = "npm -v"; desc = "Show npm version" },
        @{ cmd = "node -v"; desc = "Show Node.js version" },
        @{ cmd = "npm install"; desc = "Install dependencies from package.json" },
        @{ cmd = "npm ci"; desc = "Clean install using package-lock.json" },
        @{ cmd = "npm run dev"; desc = "Start development server (if defined)" },
        @{ cmd = "npm run build"; desc = "Build the project (if defined)" },
        @{ cmd = "npm test"; desc = "Run tests (if defined)" },
        @{ cmd = "npm run lint"; desc = "Run linter (if defined)" },
        @{ cmd = "npm run format"; desc = "Run formatter (if defined)" },
        @{ cmd = "npm outdated"; desc = "Check for outdated packages" },
        @{ cmd = "npm audit"; desc = "Run a security audit" },
        @{ cmd = "npm prune --production"; desc = "Remove devDependencies from node_modules" },
        @{ cmd = "npx <package>@latest"; desc = "Execute a package without installing globally" }
    )

    foreach ($n in $npmList) {
        Write-Host ("  {0}" -f $n.cmd) -ForegroundColor Yellow -NoNewline
        Write-Host (" -> {0}" -f $n.desc) -ForegroundColor DarkGray
    }
}

# If this file is dot-sourced or imported as a module, this ensures Show-Help is the exported version
try { Export-ModuleMember -Function Show-Help } catch { }

