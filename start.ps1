# 启动本地预览（PowerShell 版）
# 提示：本机 PowerShell 执行策略是默认的 Restricted，直接双击 .ps1 会被拦下。
# 推荐双击同目录的 start.cmd；或者右键本文件 →「使用 PowerShell 运行」。

Set-Location $PSScriptRoot

# Node 已装在 C:\Users\jacky\nodejs 并加入用户 PATH，新开的终端能直接用。
npm run dev
