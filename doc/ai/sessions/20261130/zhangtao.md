## 2026-11-30 17:37:52 +08:00 人工智能训练师平台与攻略上线

- 用户要求将现有练习平台和考试攻略部署到 superalex.enilu.cn 的英文子路径；采用 ai-trainer/，平台入口 https://superalex.enilu.cn/ai-trainer/，攻略 https://superalex.enilu.cn/ai-trainer/plan.html。
- 使用 cloud-host-deploy 技能，通过 Motty 已授权主机核对域名解析、root 账号、端口、服务器站点说明和有效 Nginx 配置，nginx -t 通过。
- 新增 ai-trainer/ 发布副本，含 900 道理论题、40 道实操题、28 天计划、原实操 PDF、40 份素材 ZIP 及分题 Markdown，共 91 文件、约 237 MiB。平台增加攻略入口，攻略链接适配站内路径；原始 Excel、聊天截图、工具和 QA 未公开。
- 新增 prepare-ai-trainer.py，按白名单从证书项目整理发布内容；deploy-superalex.sh 增加 --only ai-trainer，实际 dry-run 与发布均仅同步该目录。保留本地原有 README、index、RevealWorld 和历史会话等无关改动。
- 业务发布提交 e7c15a8868941b8fbbb7afc85ce556d14f6ef138，经 origin/main 推送及服务器 git pull --ff-only；未使用跨机文件拷贝。归档提交仅更新本会话，随后服务器同步同一提交，不改变已发布业务文件。
- 线上备份 /root/backups/superalex-20261130-173433。未修改 Nginx、未重启服务、未动 homework 或 game 文件；服务器站点说明已更新并备份为本次备份目录内 SERVER-SITES.before-ai-trainer.md。
- 验证：本地浏览器答题判分、刷新保存、实操笔记、攻略日期/勾选/笔记、素材下载和 390px 手机布局通过。平台逻辑和全部素材与源项目哈希相同；91 个服务器发布文件与 Git checkout SHA-256 一致。
- 公网：全部 91 个资源 HEAD 为 200，PDF/ZIP Content-Length 与本地一致；浏览器首次加载超过 30 秒，排查无外部依赖，延长测试导航等待后通过相同核心流程，未发现脚本错误或失败响应。首页、MornGo、math20、game、homework/login 为 200，homework 未登录为预期 302。
- 发布前后原首页、math20/game.js、Nginx 配置 SHA-256 均不变。原平台 localStorage 键 zhilian-ai-trainer-v1 与攻略键 trainer-level3-plan-v1、数据结构均保持不变；本地文件与 HTTPS 来源隔离，需要分别导入两类记录，没有云同步。
- 风险/边界：素材包含大模型，首次 Git 推送耗时较长；平台仍不运行 Python，等价代码与开放方案需自行核验；本次未重新专业审校题库答案或确认正式考试规则。
- 会话校验：确认本段存在、入口/提交/备份/验证/记录迁移说明齐全；本次会话单独提交，原有未提交内容保持原状。
