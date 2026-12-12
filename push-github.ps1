param([string]$Message)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$repository = 'https://github.com/HikiLeo/interactive-character-list.git'

function Invoke-Git {
    & git @args
    if ($LASTEXITCODE -ne 0) {
        throw "Git завершился с кодом $LASTEXITCODE."
    }
}

Push-Location -LiteralPath $PSScriptRoot
try {
    $pushUrls = @(Invoke-Git remote get-url --push --all origin)
    if ($pushUrls.Count -ne 1 -or $pushUrls[0] -cne $repository) {
        throw "Адрес origin для отправки должен быть $repository"
    }

    $branch = Invoke-Git branch --show-current
    if (-not $branch) {
        throw 'Переключись на рабочую ветку перед отправкой.'
    }

    Invoke-Git add -A
    & git diff --cached --quiet --exit-code
    switch ($LASTEXITCODE) {
        0 { Write-Host 'Новых изменений для коммита нет.' }
        1 {
            Invoke-Git diff --cached --stat
            if ([string]::IsNullOrWhiteSpace($Message)) {
                $Message = Read-Host 'Сообщение коммита'
            }
            if ([string]::IsNullOrWhiteSpace($Message)) {
                throw 'Введи сообщение коммита.'
            }
            Invoke-Git commit -m $Message
        }
        default { throw 'Не удалось проверить подготовленные изменения.' }
    }

    $secret = Read-Host 'Вставь токен GitHub и нажми Enter' -AsSecureString
    try {
        if ($secret.Length -eq 0) {
            throw 'Токен пуст. Локальный коммит можно отправить при следующем запуске.'
        }

        $credential = [System.Management.Automation.PSCredential]::new('HikiLeo', $secret)
        $bytes = [Text.Encoding]::UTF8.GetBytes('HikiLeo:' + $credential.GetNetworkCredential().Password)
        try {
            $header = 'Authorization: Basic ' + [Convert]::ToBase64String($bytes)
            $pushEnvironment = @{
                GIT_TERMINAL_PROMPT = '0'
                GIT_TRACE_CURL = '0'
                GIT_CURL_VERBOSE = '0'
                GIT_CONFIG_COUNT = '2'
                GIT_CONFIG_KEY_0 = "http.$repository.extraHeader"
                GIT_CONFIG_VALUE_0 = $header
                GIT_CONFIG_KEY_1 = 'http.followRedirects'
                GIT_CONFIG_VALUE_1 = 'false'
            }
            $previous = @{}
            foreach ($key in $pushEnvironment.Keys) {
                $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
            }
            try {
                foreach ($key in $pushEnvironment.Keys) {
                    [Environment]::SetEnvironmentVariable($key, $pushEnvironment[$key], 'Process')
                }
                Invoke-Git -c credential.helper= push --set-upstream origin "HEAD:refs/heads/$branch"
            } finally {
                foreach ($key in $previous.Keys) {
                    if ($null -eq $previous[$key]) {
                        Remove-Item -LiteralPath "Env:$key" -ErrorAction SilentlyContinue
                    } else {
                        [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process')
                    }
                }
            }
        } finally {
            [Array]::Clear($bytes, 0, $bytes.Length)
        }
    } finally {
        $secret.Dispose()
    }
} finally {
    Pop-Location
}
