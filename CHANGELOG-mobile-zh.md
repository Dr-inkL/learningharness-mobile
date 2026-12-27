# LearningHarness 移动版变更摘要

本仓库基于 LearnHarness `v0.9.3`（Amos Blomqvist）与 LearnHarness for Android（Vyas Devgna，commit `23b7d4c1`）整合；来源与许可证详见 [SOURCE.md](SOURCE.md)。

## 0.9.3-android.13（versionCode 90313）

- 修复手机/窄屏布局下侧边栏抽屉在点击会话（路由变化）后不自动收起的问题：compact layout 判定现在读取实时 `window.matchMedia`，修复 90312 内部候选中的回归。
- 内部重构（不改变功能、界面文案与中文语言层）：
  - 手机形态判定收敛到 `components/phone-form-factor.ts` 单一模块（`phone` 短边 ≤480 与 `compact layout` 宽 ≤767 两个命名判定）。
  - 题目角色与到达状态统一由 `src/core/question-core.ts` 分类器决定（native / plugin、fresh / queued）。
  - 快捷键提示统一由 `components/ui/hint.tsx` 负责，手机端不渲染快捷键后缀、内联提示与 `aria-keyshortcuts`。
  - 服务商 Key 编辑行抽成共享 `key-editor` module，内联编辑器与 Add-provider 行共用同一实现。
  - 手机设置弹窗样式合并为单一 `@media (max-width: 767px)` 块；开关 48px 触控几何改由 `Toggle` 的 `.lh-toggle` class 管理并移除 `!important`。
- 90312 为内部候选版本，未公开发布，其改动包含在 90313 中。
- 安装包：`learnharness-selfhost-0.9.3-android.13-release.apk`（90,564,239 字节，SHA-256 `825c66b719da924b060b572012b3aa80fe1867c24b6d7fea6abc96527100219f`）；applicationId 保持 `ai.learnharness.android.selfhost`，可覆盖升级并保留已有学习数据。

## 0.9.3-android.11（versionCode 90311）

- Android 桌面显示名由「LearnHarness 自建版」改为「LearningHarness 移动版」。
- applicationId 保持 `ai.learnharness.android.selfhost`，可覆盖升级并保留已有学习数据。
- 整理公开源码、代码来源标注与 GitHub Release 分发。

## 0.9.3-android.10（versionCode 90310）

- 设置 → 服务商：API Key 编辑行在手机端改为两行布局（名称 + 输入框；保存/取消/删除靠右），修复输入框被挤成窄竖框的问题；桌面端保持单行。

## 0.9.3-android.9（versionCode 90309）

- 行间公式：保留左右滑动，补齐纵向空间，修复高公式上下被裁切。
- 手机会话顶栏：第二行高度由 48px 缩至约 38.4px（缩小 20%），「计划 + 覆盖率环 + 教学」整组靠右。
- 设置弹窗文字恢复原有字号（撤销 90308 中试行的 14px 放大）。

## 0.9.3-android.7（versionCode 90307）

- 取消会话自动滚动跟随：老师流式回复不会自动移动视口；进入会话/用户主动发送消息/点击 ↓ 仅滚动一次；查找、引用、计划等显式跳转保留。

## 0.9.3-android.6（versionCode 90306）

- 预测题到达默认折叠为「预测 … 回答 ↓」普通折叠条，点击或 Enter 才展开；校验题 reveal 与阅读思考不受影响。

## 0.9.3-android.5（versionCode 90305）

- 手机端隐藏快捷键总表、快捷键提示和全局快捷键分发，保留普通输入、局部 Enter 提交与弹出层 Escape；设置中移除 Keyboard 页并兼容深链回退。

## 0.9.3-android.4（versionCode 90304）

- vivo/OriginOS/手机端界面修复：主题卡片、会话顶栏图标与标题换行、模型/主题菜单视口适配、连接中断错误提示中文化等。

## 0.9.3-android.1 – 0.9.3-android.3

- 基于 LearnHarness `v0.9.3` 与 Vyas Android 宿主的独立运行整合、中文语言层、ARM64 Android 自建版打包与正式签名分发基础版本。
