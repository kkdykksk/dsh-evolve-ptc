# Evolve PTC 0.6.2

[中文说明](../README.zh.md) · [English](../README.md) · [本地验收清单](LOCAL-ACCEPTANCE.zh.md)

## 安装或升级

1. 备份当前配置、会话、Evolve 数据和项目卡。建议先在新的测试配置中安装。0.5.0 双预设已合并，原 Evolve 预设和配置标识保持不变。旧 `deep-ptc` 会话与独立设置不会自动迁移，请保留原配置以便继续处理或回退。
2. 选择目标提交对应的绿色 [Evolve checks](https://github.com/kkdykksk/dsh-evolve-ptc/actions/workflows/check.yml?query=branch%3Afeat%2Fevolve-deep-3.5)，下载并解压 `evolve-ptc-packages`。按照 `SHA256SUMS` 检查选中的文件。`BUILD.json` 记录源码提交和内置引擎版本。各子目录的 `CONTENTS.sha256` 可在 tgz 解包后的 `package/` 内校验每个文件。
3. **桌面版**在插件管理器导入 `desktop/dsh-evolve-ptc-0.6.2.tgz`。**dsh-TUI** 单独安装 `terminal/dsh-evolve-ptc-0.6.2-tui.tgz`。两个包都包含后端。同一配置只启用一份，请勿同时启用原版 Deep，以免事件和路由冲突。
4. 重启 DSH，桌面版刷新页面，新建 **进化 PTC** 会话。打开设置，搜索 `taskSystem`，按 Enter 定位任务系统。在插件管理器核对当前版本和代码来源，确认与 `BUILD.json` 一致。新建任务卡时检查「执行步骤」「交付物」预览。旧任务卡可继续处理。

适用于 0.3.0-rc.1 起的 DSH RC 版本，Node.js 须满足 `^24.22.3 || >=26.13.1`。如使用目录链接安装，请保留源码目录。回退时停用新版并恢复备份。

也可在桌面版使用插件工具，将路径替换为实际的绝对路径。

```js
plugin_manager({ action: "install_bundle", target: "C:/path/desktop/dsh-evolve-ptc-0.6.2.tgz" })
```

## Quick start

Verify your archive against `SHA256SUMS`. Install either the desktop or the terminal tgz in a fresh profile. Keep existing Deep sessions in the original profile. Reload DSH, start an Evolve PTC session and search for `taskSystem` in the desktop settings.
