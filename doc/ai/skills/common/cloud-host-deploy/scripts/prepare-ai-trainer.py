"""从证书项目整理可发布静态文件，保留题库和学习记录格式。"""

import argparse
from pathlib import Path
import shutil


def prepare(source, destination):
    platform = source / "人工智能训练师资料" / "练习平台"
    guide = source / "人工智能训练师三级-考试攻略计划-v1.0.html"
    required = ["index.html", "styles.css", "app.js", "data.js", "practical-data.js",
                "practical-engine.js", "practical-view.js", "README.md"]
    for name in required:
        if not (platform / name).is_file():
            raise FileNotFoundError(platform / name)
    if not guide.is_file():
        raise FileNotFoundError(guide)
    destination.mkdir(parents=True, exist_ok=True)
    for name in required:
        shutil.copy2(platform / name, destination / name)
    assets = destination / "assets"
    assets.mkdir(exist_ok=True)
    for item in (platform / "assets").iterdir():
        if item.is_file() and item.suffix.lower() in {".pdf", ".zip"}:
            shutil.copy2(item, assets / item.name)
    shutil.copytree(platform / "assets" / "markdown", assets / "markdown", dirs_exist_ok=True)

    index = (destination / "index.html").read_text(encoding="utf-8")
    index = index.replace("无需登录，可离线使用", "无需登录，记录仅在本机")
    index = index.replace('class="topbar-right">', 'class="topbar-right"><a class="study-plan-link" href="plan.html">考试攻略与计划</a>')
    index = index.replace("本地学习版", "浏览器学习版")
    index = index.replace("styles.css", "styles.css?v=20261130-1")
    (destination / "index.html").write_text(index, encoding="utf-8")
    with (destination / "styles.css").open("a", encoding="utf-8") as handle:
        handle.write('\n/* 线上版攻略入口；不改变原有学习布局和记录结构。 */\n.study-plan-link{color:#24684d;font-size:14px;font-weight:600;white-space:nowrap;text-decoration:none;padding:8px 10px;border:1px solid #d8e5dd;border-radius:8px}\n@media(max-width:600px){.topbar-right .local-status,.topbar-right .avatar{display:none}.study-plan-link{font-size:13px;padding:7px 8px}.topbar{gap:8px}.breadcrumb{font-size:12px}}\n')

    content = guide.read_text(encoding="utf-8")
    content = content.replace("人工智能训练师资料/练习平台/", "")
    content = content.replace("人工智能训练师资料/人工智能训练师_3级_操作技能复习题及答案合并.pdf", "assets/操作技能复习题及答案.pdf")
    content = content.replace('<a href="ScreenShot_2026-11-30_165100_396.png">项目内考试交流截图</a>', '项目内考试交流截图（截图保留在本地原项目）')
    content = content.replace("<b>离线使用：</b>在项目根目录双击 HTML 即可使用，页面不依赖网络库。题库、Markdown、PDF 和截图链接依赖同目录项目资料；仅下载这一份 HTML 时，计划和笔记功能仍可使用，资料链接需回到完整项目目录访问。浏览器对本地文件存储的支持可能不同，请定期导出。打印前会自动展开全部题目与计划。", "<b>线上使用：</b>通过本页顶部入口返回练习平台，分题资料、PDF 和素材包可在站内访问。学习记录与计划笔记仅保存在当前浏览器，没有账号或云端同步；从本地文件迁移或更换设备时，请分别导出、导入平台记录和计划记录。打印前会自动展开全部题目与计划。")
    (destination / "plan.html").write_text(content, encoding="utf-8")
    with (destination / "README.md").open("a", encoding="utf-8") as handle:
        handle.write('''

## SuperAlex 线上版维护

- 平台入口：`https://superalex.enilu.cn/ai-trainer/`。
- 考试攻略：`https://superalex.enilu.cn/ai-trainer/plan.html`。
- 本目录由证书项目生成，仅发布页面、数据、实操 PDF、Markdown 和素材 ZIP；原始 Excel、交流截图、工具及 QA 文件不发布。
- 同步：在 SuperAlex 根目录运行 `python doc/ai/skills/common/cloud-host-deploy/scripts/prepare-ai-trainer.py "<证书项目根目录>"`，检查后提交并推送。
- 服务器拉取后先执行 `bash doc/ai/skills/common/cloud-host-deploy/scripts/deploy-superalex.sh --only ai-trainer --dry-run`，再去掉 `--dry-run` 发布；不需要修改 Nginx。
- 保留原平台存储键 `zhilian-ai-trainer-v1` 和攻略存储键 `trainer-level3-plan-v1`；数据结构不变。浏览器按来源隔离，本地文件记录不会自动迁移到 HTTPS 域名，需导出再导入。同源同浏览器后续发布保留已有进度。
- 计划与平台记录独立；两类记录均须分别备份。没有跨设备自动同步，也不在服务端执行 Python。
- 三个较大素材包含 ONNX 模型，单包约 31–91 MiB，保持原包完整；页面打开不会自动下载素材包。
''')
    files = [p for p in destination.rglob("*") if p.is_file()]
    print(f"已整理 {len(files)} 个文件，合计 {sum(p.stat().st_size for p in files) / 1048576:.1f} MiB")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="证书项目根目录")
    args = parser.parse_args()
    prepare(args.source.resolve(), Path(__file__).resolve().parents[6] / "ai-trainer")
