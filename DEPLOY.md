# 部署到 GitHub Pages（线路 B：提交代码自动发布）

目标网址：**https://jkyicyndi.com**

## 一、已经准备好的东西

| 文件 | 作用 |
| --- | --- |
| `.github/workflows/deploy.yml` | 推代码后自动装依赖、构建、发布到 Pages |
| `public/CNAME` | 告诉 GitHub Pages 这个站绑定 `jkyicyndi.com` |
| `.gitignore` | 排除 `node_modules/`、`dist/` |
| `.git` 仓库 | 已初始化，已有首次提交 |

本地验证过的命令：

```powershell
npm run build     # 成功，dist/ 里只有 4 个文件（含 CNAME）
```

## 二、只你能做的三件事

### 1. 买域名

`jkyicyndi.com` 目前**未被注册**（DNS 查不到任何记录）。需要你本人下单，因为涉及付款和实名认证：

| 渠道 | 价格参考 | 说明 |
| --- | --- | --- |
| 阿里云 / 腾讯云 | 约 60–85 元/年 | 中文界面，需实名认证（1–3 天） |
| Cloudflare Registrar | 按成本价，约 $10/年 | 需国际信用卡，无实名 |
| Namecheap / Porkbun | 约 $10–15/年 | 同上 |

买完拿到两样东西：**域名管理后台的登录权** 和 **DNS 解析权**。

> 用 GitHub Pages 托管，服务器在国外，**不需要 ICP 备案**。

### 2. 注册 GitHub 并建仓库

1. 注册/登录 https://github.com
2. 右上角 `+` → New repository
3. 仓库名随意（比如 `my-site`），可见性必须 **Public**
4. **不要**勾选 README / .gitignore / license，保持空仓库
5. 建完后记下仓库地址，形如 `https://github.com/<用户名>/my-site.git`

### 3. 把代码推上去

在本项目目录（`my-site`）执行，把 `<用户名>` 换成你的：

```powershell
git remote add origin https://github.com/<用户名>/my-site.git
git branch -M main
git push -u origin main
```

首次推送会要求登录。GitHub 早已不支持账号密码，需要用 **Personal Access Token**：

1. GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Generate new token，勾选 **repo** 权限
3. 复制生成的 `ghp_...`，在密码位置粘贴它

## 三、开启 Pages（关键，别选错）

推送成功后：

1. 仓库 → **Settings** → 左侧 **Pages**
2. **Source** 选 **GitHub Actions**（不是 Deploy from a branch）
3. 回到仓库 **Actions** 标签，能看到「部署到 GitHub Pages」正在跑
4. 等 1–2 分钟，跑完会显示一个 `github-pages` 环境地址

此时 `https://<用户名>.github.io/my-site/` 已经能访问了。

## 四、绑定自定义域名

### 4.1 加 DNS 记录

在域名服务商的解析后台，添加：

| 记录类型 | 主机记录 | 记录值 |
| --- | --- | --- |
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `<用户名>.github.io` |

> `@` 表示 `jkyicyndi.com` 本身；`www` 那条让 `www.jkyicyndi.com` 也能用。
> 如果服务商只允许 CNAME 指向域名，别用 CNAME 指向根域名——根域名必须用 A 记录。

### 4.2 在 Pages 里填域名

1. 仓库 → Settings → Pages → **Custom domain**
2. 填 `jkyicyndi.com`，点 Save
3. 等 DNS 检查通过（几分钟到几小时）
4. 勾选 **Enforce HTTPS**（证书由 GitHub 自动签发，免费）

### 4.3 确认

浏览器打开 `https://jkyicyndi.com`，看到网站就成了。

## 五、以后怎么更新

改完内容，三条命令：

```powershell
git add -A
git commit -m "更新文案"
git push
```

不用再手动构建——GitHub 的服务器会自动 `npm run build` 并发布。等一两分钟刷新即可。

## 六、这台机器的网络问题

实测结论：

| 目标 | 结果 |
| --- | --- |
| `github.com`（网页 + git 推送） | **连不上**，TLS 握手被中断 |
| `api.github.com` | 可访问（跳过证书吊销检查后 200） |
| 其他网站（Cloudflare 等） | 正常 |

所以 `git push` 现在会失败。解决办法二选一：

1. **开代理**：机器上残留了 `127.0.0.1:7892` 的代理配置（Clash 之类），启动它并让 Git 走代理：
   ```powershell
   git config --global http.proxy http://127.0.0.1:7892
   ```
2. **换用 Cloudflare Pages**：不需要 GitHub 也能部署，`dash.cloudflare.com` 在本机可访问。

## 七、常见问题

**Pages 页面 404？** 检查 Actions 是否成功、Source 是否选的是 GitHub Actions。

**开了 Pages 但新提交没生效？** Actions 里看构建日志，通常是 `npm install` 失败或 TypeScript 报错。

**域名打不开但 github.io 能开？** DNS 还没生效或记录填错，用 `nslookup jkyicyndi.com` 检查是否指向 `185.199.x.x`。
