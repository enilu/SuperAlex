# SuperAlex cloud-host 部署 Gotchas

## 同域名三个根，不要当成一个站

`superalex.enilu.cn` 的 Nginx 把三条路径指到三个目录：

| URL | 磁盘目录 | 本仓库？ |
| --- | --- | --- |
| `/` | `/opt/microapp-store/site/superalex` | 是 |
| `/homework/` | 反代 `127.0.0.1:8085`（学习工作台）；`/homework/files/` → `/opt/microapp-store/site/homework/files/` 静态直出 | 服务走 Git 部署；站点目录只剩回滚静态页 |
| `/game/` | `/opt/microapp-store/site/game` | 否 |

把 SuperAlex 同步到 `/opt/microapp-store/site/` 或带 `--delete` 清站点父目录，会毁掉回滚静态页或其它 H5 游戏。

部署 homework 时只覆盖回滚用页面（`index.html`、`assets/`、`data/homework.json`）。`files/` 约 900MB，只在服务器；`assets/vendor/`（PDF.js）也只在服务器。备份 homework 脚本用硬链接处理 `files/`，不要额外整目录复制。

## SERVER-SITES.md 会过期

`/root/SERVER-SITES.md` 写明自己是人工快照。部署前要再读它，但排障仍以 `nginx -T`、`ls`、`ss -lntp` 为准。不要把整份文件粘进 skill 或 Git。

站点地图没变时，不要为了「做完部署」去改这篇文档。路径、location、域名或启用关系变了，才更新「最近核对」时间和表格。

## 不要用 --delete

线上根目录可能有仓库没有的历史文件（例如旧 `assets/`）。默认同步是覆盖同名文件，不删除线上多余项。

## 部署走 git 拉取，不要跨机拷贝

规范流程：本地提交并 `git push origin main` → 服务器 `cd /root/workspace/SuperAlex && git pull --ff-only` → 在该目录运行部署脚本。脚本检测到站点目录和 `/root/SERVER-SITES.md` 都在本机时自动进入 `local` 模式，直接覆盖站点目录。

- 禁止用 `scp`、`sftp`、`rsync`、`tar | ssh` 把文件从开发机拷到服务器（开发机也没有 `rsync`）。
- 本地忘记 push 就在服务器上部署，发布的是旧代码。`git status -sb` 必须显示与 `origin/main` 一致。
- 不要在服务器仓库里手工改文件：会被下次 `git pull` 覆盖或造成冲突，改动一律回到本地仓库提交。
- 通过 DBX 登录目标服务器后执行脚本的 `local` 模式；不使用开发机经独立 SSH 直传的 `remote` 模式。

## homework 缓存版本必须三处一起改

改 `homework/index.html`、`assets/js/app.js`、`assets/css/style.css` 或 `data/homework.json` 后，同步提升：

- `index.html` 里 CSS / pdf.min.js / app.js 的 `?v=`
- `app.js` 里 `homework.json?v=`

漏改任意一处，访问者会继续用旧页面或旧目录。细则见 `homework/README.md`。

## 线上落后于仓库

2026-09-22 核对：线上还没有 `PinyinMatch/`、`ColorMatch/`，首页也可能偏旧。全量部署会把这两个游戏带上去，这是预期差异，不是事故。先 `--dry-run` 让用户看见新增目录。

## 不要部署开发资产

`doc/`、`templates/`、`.git`、`.claude`、`.trae`、会话记录、`node_modules`、`*.log` 都不应出现在公网站点。`TangPoem/tools` 等游戏目录内的辅助文件可以跟着游戏走，但不要把仓库级 AI 目录传上去。

## Nginx 变更

`sites-enabled` 里既有软链接也有普通文件。SuperAlex 当前是软链接，改 `sites-available` 即可。改完只能 `reload`，不要无故 `restart`。

- `superalex.enilu.cn` 自 2026-09-27 起 HTTPS 全站（Certbot 管理，HTTP 301 到 HTTPS）；改 80/443 配置后确认 443 块与重定向仍在。
- `/homework/` 是反代（`proxy_pass http://127.0.0.1:8085`），`/homework/files/` 靠更长前缀的 alias 直出；两个 location 顺序与前缀长度不要动错。
- 服务器到 `github.com:443` 的 HTTPS 目前不通，仓库 remote 已改 SSH `git@github.com:enilu/SuperAlex.git`，不要改回 HTTPS。

## 权限

线上目录目前是宽权限。部署时不要「顺手 chmod 777」，也不要在未要求时收紧权限导致 Nginx 读失败。
