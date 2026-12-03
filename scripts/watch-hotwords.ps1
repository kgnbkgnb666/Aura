$log = Join-Path (Split-Path -Parent $PSScriptRoot) 'logs/aura-sidecar.log'
$Host.UI.RawUI.WindowTitle = 'Aura · 热词召回'
Write-Host 'Aura 热词监视已就绪。按右 Alt 开始录音，中间转录更新时显示发音匹配结果。' -ForegroundColor Cyan
Write-Host '仅显示热词与召回耗时。按 Ctrl+C 停止监视。'
while (-not (Test-Path -LiteralPath $log)) {
    Start-Sleep -Milliseconds 250
}
Get-Content -LiteralPath $log -Encoding utf8 -Tail 0 -Wait | ForEach-Object {
    if ($_ -match '^(?<time>\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}) .*: \[hotwords\] (?<event>.*)$') {
        Write-Host ('{0}  {1}' -f $Matches.time, $Matches.event) -ForegroundColor Green
    }
}
