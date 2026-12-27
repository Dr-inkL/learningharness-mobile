# 代码来源、归属与许可证

本仓库（`Dr-inkL/learningharness-mobile`，项目显示名 **learningharness移动版 / LearningHarness 移动版**）是非官方社区移动版。当前发布版本为 `0.9.3-android.13`（versionCode `90313`）。本项目不隶属于 LearnHarness 上游，也未获上游作者或原 Android 宿主作者的官方背书。

## 上游代码来源

### 1. LearnHarness（核心项目）

- 项目：LearnHarness
- 作者：Amos Blomqvist
- 仓库：<https://github.com/amosblomqvist/learnharness>
- 固定来源版本：`v0.9.3`
- 上游 commit：`0f4252e283bce5b37b1f91fe8e6f505287e307d5`
- 许可证：GNU Affero General Public License v3.0 only（AGPL-3.0-only）
- 包含内容：教学引擎、Web 界面、系统提示词、知识图谱、插件系统、应用图标及上游文档等。

### 2. LearnHarness for Android（Android 宿主与独立打包适配）

- 项目：LearnHarness for Android（Unofficial standalone Android adaptation of LearnHarness）
- 作者/维护者：Vyas Devgna
- 仓库：<https://github.com/vyas-devgna/learnharness-android>
- 固定来源 commit：`23b7d4c1910b48002e952a443b43ead29962ed37`
- 许可证：GNU Affero General Public License v3.0 only（AGPL-3.0-only）
- 包含内容：Android WebView 宿主、SAF 文件选择、前台运行服务、打包/启动脚本及原始 Android 适配代码等。

### 3. 本仓库的移动版整合与修改

- 维护者：[Dr-inkL](https://github.com/Dr-inkL)
- 基础：将上述 Vyas 的 Android 宿主与上游 LearnHarness `v0.9.3` 整合，并在此基础上进行移动端适配。
- 主要新增/修复（按版本）：
  - Android 自建版运行、中文语言层与国产手机界面适配；
  - 手机端主题卡片、会话顶栏、错误提示、路径输入、绘制参考宽度等修复；
  - 手机端隐藏快捷键总表、快捷键提示与全局快捷键分发，保留普通输入与局部 Enter/Escape；
  - 预测题到达后默认折叠为「预测 … 回答 ↓」，点击/Enter 展开；
  - 取消会话自动滚动跟随：老师流式回复不再移动视口；进入会话/用户主动发送/点击 ↓ 只滚一次；
  - 行间公式保留左右滑动并补齐纵向空间；手机顶栏第二行右对齐并缩小 20%；服务商 Key 编辑行在手机改为两行布局；
  - 90311：Android 桌面显示名改为「LearningHarness 移动版」，applicationId 保持 `ai.learnharness.android.selfhost` 以兼容覆盖升级与数据保留；
  - 90313：修复手机/窄屏布局下侧边栏抽屉在点击会话或路由变化后不自动收起的问题；内部重构：手机形态判定收敛到单一模块、题目角色与到达状态统一分类器、快捷键提示统一归属、共享 Key 编辑行、合并手机设置弹窗样式并改由 `.lh-toggle` 管理开关几何（不改变界面文案与中文语言层）。
- 详细版本摘要见 [CHANGELOG-mobile-zh.md](CHANGELOG-mobile-zh.md)。

## 许可证与第三方声明

- 根目录 [LICENSE](LICENSE) 为上游 **GNU AGPL-3.0-only** 许可证文本；本仓库的修改同样按 AGPL-3.0-only 分发。
- 原上游 README 与版权/归属说明保留在同目录 [README.md](README.md) 与 [CREDITS.md](CREDITS.md) 中（README 顶部加入本移动版来源说明）。
- 第三方依赖、字体、运行时与插件许可保留在各自目录（如 `docs/licenses/`、插件 `LICENSE` / `THIRD-PARTY.md`）中。
- **签名密钥不在仓库中**：vivo 正式签名密钥与口令保存在维护者离线位置，不随源码或 Release 分发。
- `tests/fixtures/security-tls/key.pem` 只是测试夹具用的自签名测试密钥，不是发布签名密钥，也不用于任何真实服务。

## 非官方声明

LearnHarness 名称、应用图标与上游代码的相关权利归其原作者所有。Android 宿主原始代码的相关权利归 Vyas Devgna 所有。本移动版仅由 Dr-inkL 维护，不代表上游立场，也未获得上游或原 Android 作者背书。
