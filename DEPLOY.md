# 部署到 GitHub Pages（免费版）

目标网址：**https://<你的用户名>.github.io**

不花一分钱：托管免费、域名用 GitHub 送的子域名、HTTPS 证书免费自动签发。

## 一、已经准备好的东西

| 文件 | 作用 |
| --- | --- |
| `.github/workflows/deploy.yml` | 推代码后自动装依赖、构建、发布到 Pages |
| `.gitignore` | 排除 `node_modules/`、`dist/` |
| `.git` 仓库 | 已初始化，已有提交 |

本地已验证：`npm run build` 成功，`dist/` 里是纯静态文件。

> 注意：项目里**没有** `CNAME` 文件。这是故意的——一旦有 CNAME，GitHub 会强制走自定义域名，`github.io` 反而打不开。以后买了域名再加。

## 二、你要做的第一步：建仓库

1. 打开 https://github.com/new
2. **Repository name 必须填 `<你的用户名>.github.io`**

   > 比如用户名是 `abc123`，就填 `abc123.github.io`。
   > 这样网址是 `https://abc123.github.io`，**最干净**，不用改任何配置。
   > 如果填别的名字（如 `my-site`），网址会变成 `https://abc123.github.io/my-site/`，需要额外改 `base` 配置，容易白屏。

3. 可见性选 **Public**（免费账号私有仓库不能用 Pages）
4. 下面所有初始化选项（README / .gitignore / license）**全部不勾**
5. 点 Create repository

## 三、把代码推上去

建好后告诉我仓库地址，我执行：

```powershell
git remote add origin https://github.com/<用户名>/<用户名>.github.io.git
git push -u origin main
```

推送时会自动弹浏览器让你登录授权（Git Credential Manager），**不需要手输密码或 token**，点一下"授权"就行。

## 四、开启 Pages（你在网页上点两下）

1. 仓库 → **Settings** → 左侧 **Pages**
2. **Source** 选 **GitHub Actions**（不是 Deploy from a branch）
3. 打开仓库的 **Actions** 标签，能看到「部署到 GitHub Pages」在跑
4. 等 1–2 分钟，绿灯后访问 `https://<用户名>.github.io`

## 五、以后怎么更新

改完内容，三条命令：

```powershell
git add -A
git commit -m "更新文案"
git push
```

GitHub 的服务器会自动帮你 `npm install` + `npm run build` + 发布，等一两分钟刷新即可。**你电脑不用一直开着。**

## 六、以后想换成自己的域名（可选）

买好域名后（约 70 元/年）再做这三步：

1. 域名解析后台加记录：

   | 类型 | 主机记录 | 值 |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `<用户名>.github.io` |

2. 在 `public/` 下新建一个 `CNAME` 文件，内容只写域名（比如 `jkyicyndi.com`），提交推送。

3. 仓库 Settings → Pages → Custom domain 填入域名，等校验通过，勾选 Enforce HTTPS。

代码不用改，网址就从 `github.io` 平滑换过去。

## 七、常见问题

**Actions 跑失败？** 点进去看日志，多半是 `npm install` 网络问题或 TypeScript 报错，把红色那段发给我。

**页面 404？** 确认 Source 选的是 `GitHub Actions`；确认仓库是 Public。

**样式丢失/白屏？** 说明仓库名不是 `<用户名>.github.io`，需要给 `vite.config.ts` 加 `base: '/仓库名/'`，告诉我，我改。

**推送时弹的登录框关掉了？** 重新 `git push` 会自动再弹；或者跑 `git credential-manager github login`。
