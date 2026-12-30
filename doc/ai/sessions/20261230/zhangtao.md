## 2026-12-30 08:27:00 +08:00 离谱早报第 05—07 期入库，/zaobao 纳入统一部署

- 起因：用户问「离谱早报是不是有发布到线上的说明」。核对后确认——部署总说明 `doc/ai/skills/common/cloud-host-deploy/SKILL.md` 只有「游戏站」和「homework」两个目标，`deploy-superalex.sh` 的同步清单里也没有早报目录；`LipuZaobao/README.md` 只写了打印。线上 `/zaobao/` 实际是 12-24 手工放的一次 3 期版（`Last-Modified` 12-24 02:13 GMT），01—03 期 HTML/PDF 在线，04 期与合订本封面一直没发。
- 本次补的内容：
  - 第 05 期（夏天离太阳更远 / 铁比木头凉 / 一滴水 = 200 倍全球沙滩）、第 06 期（X 光片是反着的影子 / 3D 打印挤了一千层牙膏 / 冰山浮着因为冰「胖」）、第 07 期（飞机窗户为什么是圆的 / 转一转分生熟 / 满杯水加糖不溢）三期 HTML + PDF 进 `zaobao/`；只放成品，生成管线仍留在本机 `D:\ai_workspace\离谱早报`。
  - `zaobao/index.html` 目录页同步到 7 期：新增 05/06/07 三张卡片、07 期标「最新」、04 期降为普通、`count-pill` 改 7 期；末尾补一张「合订本封面」卡片；新增 `.stripe-pink/.stripe-sky/.stripe-gold` 三种渐变色条。
  - `LipuZaobao/README.md` 补期次表 05—07 行，并新增「线上发布」小节：在线地址、五步发布流程、以及「卡片硬编码、漏改会出现文件上线而目录页仍旧」的坑，还有用 `Content-Type` 判是否真同步的验收法。
  - `deploy-superalex.sh` payload 加 `LipuZaobao`，验收 URL 加 `http://superalex.enilu.cn/zaobao/`；`SKILL.md` 目标表加「部署离谱早报 / 上线 /zaobao」一行、发布内容清单补 `zaobao/` 并写清卡片维护规则。
  - 根站 `index.html` 首页加「离谱早报」入口卡片，指向 `zaobao/`（此前站点首页没有任何 `/zaobao` 入口）。
- 线上部署：服务器仓库 `/root/workspace/SuperAlex` `git pull --ff-only` 后执行 `deploy-superalex.sh`（local 模式，先 `--dry-run` 看清单），备份到 `/root/backups/superalex-<时间戳>`。
- 验收口径：`/zaobao/` 目录页显示 7 期；01—07 期各 6 个文件 + 封面 2 个，PDF 必须 `Content-Type: application/pdf`（该目录会把缺失文件兜回目录页，200 + `text/html` 等于没发）；首页与 `/homework/`、`/game/` 仍 200。
- 路径修正：线上 `/zaobao/` 并不是 Nginx 的 location 规则，而是静态根 `/opt/microapp-store/site/superalex` 下恰好有一个同名目录 `zaobao/`（12-24 手工放进去的 3 期版）。为让仓库目录与线上 URL 一致、脚本能直出，本次把仓库目录 `LipuZaobao/` 改名为 `zaobao/`；`deploy-superalex.sh` 的 payload 随之改成 `zaobao`。

## 2026-12-30 08:35:00 +08:00 离谱早报完成线上部署（7 期 + 封面全部上线）

- 服务器仓库 `/root/workspace/SuperAlex` 已 `git pull --ff-only` 到 `fbcf5e7`（目录 `LipuZaobao/` 改名 `zaobao/` 后）。
- `deploy-superalex.sh --dry-run` 清单确认含 `zaobao`，正式执行（local 模式），线上备份 `/root/backups/superalex-20261230-082926`。
- 线上验收（全部 https）：
  - `/zaobao/` 200 `text/html` 15188 字节，页内显示「已更新 7 期」，14 个期次链接 + 合订本封面卡片。
  - 第 04 / 06 / 07 期 HTML、PDF 与封面 PDF 均 200 且 `Content-Type` 正确（如第 07 期 PDF 644787、封面 PDF 585993）。
  - 站点首页 200 且新增「离谱早报」入口卡指向 `zaobao/`；`/MornGo/index.html` 仍 200；`/homework/` 302 → `/homework/login`（原本如此，非回归）。
- 顺带把首页 HTML 注释里残留的「目录在 LipuZaobao/」改为 `zaobao/`。
- 结论：线上 `/opt/microapp-store/site/superalex/zaobao` 已从 12-24 的 3 期版更新为 7 期 + 封面版；以后发新期只需「本地出成品 → 复制进 `zaobao/` → 改目录页卡片与期数 → 提交推送 → 服务器 pull + 跑部署脚本 → 用 Content-Type 验收」。
