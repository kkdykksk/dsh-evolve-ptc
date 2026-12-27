# Evolve PTC 0.5.0

[中文说明](../README.zh.md) · [English](../README.md) · [本地验收清单](LOCAL-ACCEPTANCE.zh.md)

**只选一种桌面安装方式。** 解压 GitHub Actions 产物后，先核对 SHA256SUMS，再选择下表的安装包。安装前备份 profile，升级后重启 DSH 并刷新页面。

| 使用场景 | 安装包 |
| --- | --- |
| 新的桌面 profile，需要两种模式 | `full/dsh-evolve-ptc-0.5.0.tgz` |
| 已安装 Deep，或只需 Evolve | `standalone/dsh-evolve-ptc-0.5.0.tgz` |
| 单独验证上游原版 | `reference/dsh-deep-ptc-mode-3.5.0.tgz` |
| dsh-TUI，依赖上游 3.5.0 后端 | `terminal/dsh-deep-ptc-tui-3.5.0-tui.tgz` |

在 DSH 插件管理器选择对应的 tgz 文件。不要在同一 profile 同时启用完整版和原版 Deep。完整版和独立版是同名插件的两种构建，目录名用来区分两者。

Choose **full** for a fresh desktop profile or **standalone** to keep an existing Deep installation. Verify SHA256SUMS first. Install one archive through the DSH plugin manager, restart DSH and reload the web client. Use **reference** for a separate baseline profile. **terminal** is the upstream TUI package and depends on the original Deep 3.5.0 backend.

Full and terminal builds require a DSH release candidate starting at 0.3.0-rc.1 and Node.js `^24.22.3 || >=26.13.1`. The Evolve-only package retains the earlier Node.js and DSH requirements.
