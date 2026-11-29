## 2026-11-29 12:05:18 +08:00 math20 新增九九乘法口诀练习

- 用户要求参考数学运算练习新增 99 乘法口诀练习，每题给出三个选项；确认并入 math20、只做 1-9 全表、每局 20 题。
- 在 math20 运算模式新增“九九乘法口诀”，从 45 条口诀中随机抽取 20 道且不重复；乘法模式固定三选一，干扰项优先取相邻口诀结果，1×1 等候选不足时用相近数值补齐。
- 答对/答错反馈显示对应口诀，如“三七二十一”“二五一十”；补充玫红主题样式，历史记录运算模式显示“乘法口诀”。localStorage 键名 `math20_answer_history` 与数据结构未变，仅新增 `mathMode=multiplication` 取值。
- 验证：`node --check game.js` 通过；临时 Node 脚本校验 20 题不重复、45 条口诀各生成 200 次选项均为 3 个唯一选项且包含正确答案、口诀文本正确；本地 `http://127.0.0.1:8089/math20/` 浏览器实测入口按钮、“2 × 3 = ?”题目、3 个选项和进度 1/20 均正常。
- 风险：乘法模式会忽略开始页已选的“填写模式”，固定使用三选一；20/100 以内难度选择对乘法不生效。
- 发布：本地提交 `db7ec5f` 已推送 `origin/main`；服务器 `/root/workspace/SuperAlex` fast-forward 到 `db7ec5f` 后执行 `deploy-superalex.sh` 正式发布，线上备份 `/root/backups/superalex-20261129-121258`。
- 公网抽检：首页、`math20/index.html`、`math20/game.js`、`MornGo/index.html`、`/game/` 均为 200，`/homework/` 为 302（未登录跳转）；首页与 math20 页面含“九九乘法口诀”，game.js 含 `MultiplicationHelper` 与 `generateMultiplicationOptions`。
- 说明：本次发布同时带上 main 上已有的 FitLog 骑行记录提交；未改 Nginx、未动 `homework/files/`，未发布 RevealWorld 等未提交内容。
