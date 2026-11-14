# 2026-11-14 会话记录

## 2026-11-14 10:09:42 +08:00 语文预习要求：定位与实施方案

- 用户要求在 SuperAlex 家庭工作台增加二年级第一学期语文预习要求，包含读、标、圈、写、思五项，内容以用户原文为准。
- 已阅读聚合工作区入口、项目 README、homework README、项目通用与 Codex 技能，确认实际应用为 homework Flask 工作台。
- 拟在总览页现有作业清单下增加常驻说明面板，标题为“二年级第一学期语文预习要求”，按读、标、圈、写、思逐项展示，复用现有面板样式及语义化列表；仅总览显示。
- 预计只改 homework/templates/overview.html 与本会话记录；无需数据迁移或 localStorage 改动。
- 项目 README 明确要求编写代码前描述方案并等待用户批准，本轮完成定位和可审阅方案，代码尚未修改，等待批准。
- 保留开始时已有 README.md、index.html、旧会话和 RevealWorld 等未提交改动；未部署。
- 校验：确认模板和侧边栏入口对应关系；会话文件写入后读回并执行 git diff --check。

## 2026-11-14 10:10:56 +08:00 语文预习要求：实施完成

- 用户确认“确定，落地”，已按方案修改 homework/templates/overview.html。
- 总览页作业清单下新增“二年级第一学期语文预习要求”，使用现有 panel 样式、有序列表及加粗的读、标、圈、写、思标签，保留用户完整要求，包括三遍朗读、自然段与小节号、两类生字标记、P116 词语、描写与组两个词语、课后习题。
- 通过 kind 条件只在总览展示，校内和校外作业页不重复展示。无数据库或 localStorage 变更。
- 验证：homework 下 python -m pytest tests/test_smoke.py -q，8 passed；Flask/Jinja 三种 kind 渲染校验通过，确认五项内容完整且仅总览出现。测试临时目录位于聚合工作区 runtime/20261114/superalex-pytest。
- 保留所有已有无关改动；未提交、未部署。未做浏览器视觉检查。
- 会话已读回，git diff --check 通过。

## 2026-11-14 10:16:28 +08:00 语文预习要求：线上发布完成

- 用户明确授权发布到线上，按 cloud-host-deploy 技能执行 homework 发布，功能提交 a377d20；仅提交本次模板与本日会话，保留已有无关改动。
- Motty 工具未加载且配置的本机 HTTP MCP 端点不可达，改用 tabby-bridge。先列出连接，按域名解析、端口和 root 账号核对 aliyun 连接，再按返回 ID 执行；身份与服务器站点文档确认目标为 cloud-host，未提取客户端凭据。
- 已核对服务器 SERVER-SITES.md 与 Nginx 有效配置，nginx -t 通过。服务器工作树干净，Git fast-forward 到 a377d20 且 HEAD 等于 origin/main；先 dry-run 再运行标准 deploy-homework.sh。
- 备份路径：/root/backups/homework-20261114-101456。依赖完成，数据库无待应用迁移，服务重启后 active；files 与 vendor 仅备份读取，无覆盖，未改 Nginx，未部署游戏首页或 game。
- 公网抽检通过：登录 200、工作台未登录 302、健康 200、首页 200、game 200、公开资料 200、私有资料未登录 401。
- 服务器 Jinja 模板渲染验证通过：五项要求完整且仅在总览出现；未做实际登录后的浏览器视觉检查。
- 标准脚本出现 Flask 版本属性弃用及 PDF 响应忽略空字节提示，退出码为 0，全部检查通过。
- 会话读回与 git diff --check 通过；会话归档单独提交推送，服务器仅拉取文档，无需再次重启服务。
