Set-Location 'D:\Projects\TrackingApp\frontend'
Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
npm run dev -- --host 0.0.0.0 --port 3000
