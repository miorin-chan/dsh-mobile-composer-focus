# 项目文档

- [产品设计](../DESIGN.md)记录目标体验与成功标准。
- [项目约定](../AGENTS.local.md)记录开发与验证规则。

## 聚焦边界

开关对所有设备生效。`conversation.input.overlay` 挂载或会话 ID 改变时，插件在 DSH 的 `InputBar` 执行完聚焦逻辑后，
只检查一次当前卡片的 `[data-composer-input]:focus`，有焦点就释放。
后续点击和键盘操作沿用原生行为。

## 验证

在 DSH `0.3.0-rc.4` 一次性 Web profile 中，用 Chrome 桌面窗口和触屏模拟分别新建会话、切回旧会话。
启用时输入框未保持焦点，停用后恢复原生聚焦。
首次点击和触屏点按均能进入编辑，触屏点按后可输入中文。
升级 DSH 后运行 `npm test` 和 `npm run check`，再复核聚焦时机、插槽和输入框标记。
