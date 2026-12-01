# 前端国际化检测与修正验收

检测日期：2026-11-30。范围为当前 Web、Qt 桌面和 KMP 移动端，不包含已退役的实验客户端。本文记录初始检测基线和修正后的逐项验收；语言协议仍以[本地化参考](../reference/LOCALIZATION.md)为准，测试要求仍以[测试策略](TESTING.md)为准。

## 本轮修正验收

以下为 2026-11-30 修正阶段的当前结果。后面的 QT/SH/KM 问题明细、旧数量和旧行号保留为**修正前基线**，不代表当前仍存在这些缺陷。Web/Qt 仍为英语与简体中文；KMP 仍为英语、CN 简体、SG 简体，原有地区回退策略不变。

### 17 组实现与证据

| 编号 | 当前实现 | 验证证据与边界 |
| --- | --- | --- |
| QT01 | 已修复。五处文件框标题及文件类型筛选使用原生资源 | Bridge 原生对象回归；真实 Windows 中英标题、中文“所有文件 (*)”；系统按钮单列限制 |
| QT02 | 已修复。最小启动资源、Profile 只读恢复和锁后原子写入 | 中英启动失败在 Vue 挂载前的断言；非法/外来 Profile、写入失败、真实进程重启；占用时不改写标记 |
| QT03 | 已修复。原生错误保留稳定代码及可选语义参数，未知故障本地后备，正常取消静默 | 全部当前 API 分类资源契约；HTTP 参数回归、未知代码及取消回归；不展示任意异常正文 |
| QT04 | 已修复。`app:locale` 与 `PlayerWindow.retranslate` 同步全部控件 | 加载/失败/重试对象回归；真实 MP4/WebM 播放与暂停时切换，不重置源和位置；真实会话双向切换 |
| QT05 | 已修复。原生 JSON 词典对齐与 Python UI sink 门禁并入 `qt` | 门禁及违规/合规样本；不宣称 AST 检查覆盖全部间接数据流 |
| SH01 | 已修复。入口失败使用独立最小 JSON 资源 | 两种语言在应用尚未挂载时的长期回归，不透出异常正文 |
| SH02 | 已修复。三种认证表单响应式 schema，并重新校验已显示错误 | 未触碰必填字段、空串、格式、最大/最小长度及确认密码跨字段；持续挂载中英双向切换；真实浏览器登录校验 |
| SH03 | 已修复。状态、代理/通知选项与系统根节点在展示时翻译 | 已挂载组件双向切换；真实文件移动/复制选择器；用户文件名与团队名不翻译 |
| SH04 | 已修复。队列、预览/版本/巡检错误及确认框保存描述；桥接不改写队列/事件 | 旧代码队列不变、未知旧数据后备、结构化参数；语言保存失败时 Web/Qt 同步回滚；旧账号请求不得覆盖新选择 |
| SH05 | 已修复。任务状态/类型、审计动作/目标及死信分类使用本地标签 | 对当前后端固定审计动作建立枚举契约；原始审计数据/代码仍可在诊断详情或原对象查询 |
| SH06 | 已修复。上传及 JSON 下载错误保留 `code/messageKey/messageParams` | 上传存储及消息描述回归；HTTP 参数不丢失，不反向解析译文 |
| SH07 | 已修复。应用语言格式化数字/日期，统一 B/KiB 等容量和英语数量分支 | 数字分组、非法容量、相对时间、邀请/成员/文件/任务数量单复数；原始数值输入保持机器格式 |
| KM01 | 已修复。审计动作/目标和任务失败/成功参数映射为资源 | 后端固定团队审计动作门禁、已知/未知值回归；原始审计详情保持可查询 |
| KM02 | 已修复。窄 `DisplayFormatter` 平台接口与统一容量/数量 | 固定上海时区测试偏移时刻、无时区墙上时间、非法日期；文件/版本/回收站/通知/成员/邀请/任务复用；三目录各 616 键 |
| KM03 | 已修复。OnlyOffice 脚本/编辑器错误只传受控类别和 `UiMessage` | Kotlin/嵌入脚本门禁及 Debug/Release 编译；签名字段不重写；真实第三方编辑器另外按下表验收 |
| KM04 | 已修复。Worker/UIDT 每次更新读取当前语言；频道/标题/正文/动作一致 | 同一 Context/批次 ID 的中英更新及频道检查；受控真实流式下载中双向切换、单请求及 MD5；设备调度基础回归 |
| KM05 | 已修复。门禁增加 iOS source set、嵌入脚本及有限枚举契约 | 主机、完整设备套件和 iOS 元数据编译；不能据静态扫描宣称全部间接展示无漏译 |

### Web 检查

- `pnpm test`：52 个文件、256 项通过，两份主词典各 1247 个叶子键，结构与每个复数分支的插值契约一致。
- Web 生产构建及类型检查通过；日常 `frontend/dist` 未被覆盖。构建使用 Qt 验证器和独立 Compose 副本。
- 全量 Playwright core/office：44 项中 41 项通过、3 项按配置跳过（`test-results/web/i18n-live-run.log`，摘要 `i18n-full-summary.json`）。后续当前构建的四项国际化真实旅程再次通过。跳过的是数仓业务分析及两项存储巡检 opt-in 场景，本轮没有部署它们的额外组合，不能算已验收。
- 新增长期回归位于 [i18n-lifecycle.test.ts](../../frontend/src/__tests__/i18n-lifecycle.test.ts)、[locale-sync.test.ts](../../frontend/src/platform/__tests__/locale-sync.test.ts)、[startup.test.ts](../../frontend/src/platform/__tests__/startup.test.ts) 和 [business-labels.test.mjs](../../frontend/scripts/business-labels.test.mjs)。原观察探针未作为“缺陷应存在”的断言保留。

### Qt 检查

- `verify-all.ps1 -Module qt`：通过，142 项 Python、36 项桌面 Vitest、33 项共享 Web 回归，原生门禁、类型检查、隔离构建及资源清理均通过。报告：`test-results/desktop/d8637a6579/results.json`。
- 真实 Qt/Vue/后端专项通过：登录、重载、刷新、原生下载 MD5、三次语言切换与原生持久化、进程重启恢复、切服/退出及桥接安全。PDF 在两种应用语言下真实渲染并打开内部菜单。报告：`test-results/desktop/5ff88dc8da/results.json`。
- Windows 原生文件框通过 computer-use 实际读取标题和控件；应用英文标题下系统“打开/取消”仍为中文。补齐了应用可控制的文件类型筛选，中文标题和“所有文件 (*)”已实测。

### KMP 移动端检查

- `verify-all.ps1 -Module mobile-unit`：134 项主机测试、Debug/Release（含 R8）、资源门禁和 iOS 共享源码元数据编译通过。新增平台格式化、数量分支及包含花括号的用户参数回归；插值只处理模板，不重新解释文件名里的占位符。
- API 28/34 使用只读 AVD 完整设备套件，覆盖语言资源、UI、Keystore/SAF、流式下载、WorkManager/UIDT 适用路径及通知语言。最终 API 28 为 45 项全部通过；API 34 为 45 项中 44 项通过、1 项 WorkManager 平台条件跳过。
- 通知的网络回归在同一受控下载响应的多个真实进度回调中切换语言，验证正文/标题/动作，并断言单请求、字节数及 MD5；另有同 Context/批次的频道更新断言。它不等同于所有厂商系统的后台长时间调度或真实用户服务器全旅程认证。
- iOS 当前有 Foundation 格式化 actual，实现进入元数据编译；本轮没有完整 iOS 应用、模拟器或真机验收。

### 真实嵌入组件与系统限制

| 组件 | 已验证 | 保留的限制 |
| --- | --- | --- |
| OnlyOffice | Word/Excel/PowerPoint 中英文签名语言及正式就绪事件；真实三种团队文档保存回调/版本；个人和团队只读、权限入口、脚本失败及功能开关 | SDK 内部弹窗由组件语言实现；未逐条触发所有许可/厂商故障，不改写签名配置或透出原始事件 |
| Grafana | 真实管理员偏好 en-US ↔ zh-Hans 与 Grafana 页面用户语言同步 | 不扩展组件自身不支持的语言 |
| Qt 内建 PDF | 两种应用语言均加载真实 PDF，页面有内容；实际打开内部菜单，外层标题和按钮随应用语言切换 | 本机内部菜单始终为系统中文；未用私有脚本改写 Chromium 查看器。AX/CDP 未提供内部标签，结论来自菜单截图人工核对 |
| Windows 文件选择框 | 英文/中文应用标题；中文文件类型筛选 | “打开/取消”、导航及上下文菜单跟随系统中文，不随应用即时切换 |
| 浏览器原生 confirm/prompt | 应用提供的正文仍通过资源，应用确认模态框已保存描述并响应切换 | 浏览器自身按钮/阻塞期间文字由浏览器控制，不承诺应用内即时重译 |

### 隔离与验收环境

真实联调用全新随机密钥、独立 Compose 项目/容器名/端口/网络/卷，配置只在带所有权标记的临时目录；没有覆盖工作区已有配置。功能验收限流在测试成功或失败后恢复，最终删除所属测试卷及临时配置。测试账号和文件均使用运行 ID；Qt 的含凭据 Profile 在成功/失败路径清理，不把认证正文、签名 URL、Token 或 Cookie 写入报告。浏览器专项关闭 trace/video/screenshot。

实现没有修改后端 HTTP 接口或数据库 migration，没有推送远程仓库。收尾完成：所属 14 个容器、11 个卷和 1 个网络及临时配置已删除；两台只读 AVD 和本轮启动的 ADB 已关闭。统一验证额外生成的九份缺失工作区 env 在逐一核对仍与模板一致后移除。134 项主机测试、两套最终设备检查及 Debug/Release/iOS 元数据组合复验通过（`test-results/i18n-mobile-device28-final.log`、`i18n-device34-final.log`）；文档 72 个相对链接有效，`git diff --check` 通过。生成密钥对报告的精确匹配扫描为零。

## 修正前检测结论

三端均已实现国际化基础设施，但尚未覆盖全部用户流程。主要遗漏集中在原生对话框、启动失败、异常码展示、已保存译文的语言切换、业务枚举和第三方界面错误。

中文字符串本身不等于未实现国际化：翻译资源中的中文、语言自称、测试中的中文文件名均合理。Qt 的 `media_strings.py` 已按语言选择中英文，属于简易独立词典；真正的问题是它未与桌面整体语言生命周期统一，且原生其他界面没有使用该机制。

| 客户端 | 已覆盖 | 主要缺口 |
| --- | --- | --- |
| Qt 桌面 | 共享 Vue 页面、18 个传输错误映射、原生播放器的中英文词典 | 文件选择框和启动提示固定英文；原生错误未完整映射；播放器语言没有持续同步 |
| Web | 两份各 1139 个叶子键的词典、语言持久化、账号偏好、语义消息解析 | 登录及找回密码校验、部分状态和选项的语言切换；任务枚举、异常及格式化边界 |
| KMP 移动端 | 英语、CN 简体、SG 简体各 524 个资源键；Store 保留语义消息；系统应用语言和通知基础场景 | 审计及失败任务中的协议值；日期直接展示；OnlyOffice 原始异常；运行批次中的通知语言快照 |

本次没有发现 Web 静态字面量引用缺失的翻译键，也没有发现 KMP 三个词典的键集合或占位符不一致。现有门禁和回归通过，不能据此认定所有国际化流程完整。

## 检测方法与证据强度

- **运行复现**：直接执行实际组件、实际浏览器或 Qt 对象，观察到具体旧语言、固定文案或未映射代码。
- **静态确认**：源码的数据流明确会直接展示原文或保留语言快照，本轮未触发对应完整用户旅程。
- **待联调**：依赖外部服务、系统原生控件或特定运行时条件，尚不能判定实际界面是否有缺陷。

扫描覆盖 `frontend/src` 的 117 个非测试 Vue/TypeScript 文件、`desktop` 的六个主要运行时 Python 文件，以及 KMP 生产 source set 和 Android 应用壳的 69 个 Kotlin 文件。Web 提取到 1399 处字面量翻译引用；另外检查了 Vue 模板和脚本中能静态确定的插值参数。动态键、服务端数据和第三方 UI 另按调用链检查，不计入字面量引用数量。

优先级中的 P1 表示应优先修正的用户可见问题，P2 表示边界一致性、较低频路径或防回归建设；不代表生产安全漏洞等级。

## Qt 桌面检测

### QT01 原生文件选择框标题固定英文

**P1，运行复现。** [app.py](../../desktop/app.py) 第 371、377、380、396、399 行分别为默认下载目录、文件夹上传、文件上传、文件夹下载和文件下载选择框传入固定英文标题。共五个调用点、四种标题，例如 `Choose upload files` 和 `Save download`。

在真实 Qt Bridge 分发这些命令、拦截文件选择器并模拟取消的检查中，`QLocale` 分别设为 `en-US` 和 `zh-CN`，五个标题完全一致。该检查验证应用传入的标题，不等同于人工验收 Windows 文件选择器内部按钮。

修正时为所有应用提供的标题使用资源键，并传递当前应用语言。系统文件选择器自带按钮和上下文菜单可能由操作系统决定语言，应单独记录能力边界，不通过替换文件选择器标题声称已经覆盖系统全部文字。

### QT02 原生启动失败没有本地化路径

**P1，静态确认。** [app.py](../../desktop/app.py) 第 481–505 行的六种 `StartupError`，以及第 547–548、598 行的通用失败正文和消息框标题均固定英文。涉及页面资源缺失、服务器地址、端口、Profile 归属、Profile 锁、端口占用和权限等场景。

此时 Vue 尚未正常挂载，不能依赖页面的 `t()`。应由原生层保存或读取一个最小语言偏好，以系统语言作为首次启动后备；异常保留稳定代码，消息框显示本地资源。继续保留当前不直接暴露异常正文的约束。

### QT03 原生错误到用户提示的映射不完整

**P1，运行复现与静态确认。** [transferErrors.ts](../../frontend/src/platform/transferErrors.ts) 只有 18 个显式映射，未知代码原样返回；[qt.ts](../../frontend/src/platform/qt.ts) 用结果构造 `Error.message`，设置面板、上传下载和队列调用方会直接显示该字符串。

例如在中英文两种语言下，`AUTH_EXPIRED`、`HTTP_404`、`API_409001`、`COMMAND_FAILED`、`INVALID_PROXY`、`BRIDGE_NOT_READY` 都仍返回原代码。HTTP/API 类代码由 [network.py](../../desktop/network.py) 动态产生，`TRANSFER_IO_FAILED` 由 [engine.py](../../desktop/engine.py) 的异常归类产生，因此只统计显式 `raise` 不能得到完整契约。

对 `app.py`、`engine.py`、`network.py`、`transport.py` 中直接构造原生业务异常的固定代码检查，共发现 42 个不同代码，其中 13 个在上述映射中。剩余 29 个是**需逐项审查的候选**，不是 29 个均已证实可见的界面缺陷：`SESSION_CHANGED` 等内部取消应抑制提示，启动专用代码也应在相应层处理。

未映射候选：

```text
API_SCOPE_DENIED AUTH_EXPIRED AUTH_REQUIRED DOWNLOAD_INCOMPLETE DUPLICATE_SOURCE
ENGINE_CLOSED INVALID_ACCOUNT INVALID_API_BASE INVALID_API_RESPONSE INVALID_COMMAND
INVALID_CONCURRENCY INVALID_DOWNLOAD_DIRECTORY INVALID_DOWNLOAD_RESPONSE
INVALID_DOWNLOAD_SIZE INVALID_DOWNLOAD_TREE INVALID_DRAG_REGION INVALID_LOCAL_STATE
INVALID_PROXY INVALID_RATE_LIMIT INVALID_SOURCE INVALID_THEME INVALID_UPLOAD_STATUS
INVALID_WEB_BASE MEDIA_SUPERSEDED NO_FILES SESSION_CHANGED TASK_NOT_FOUND
UNKNOWN_COMMAND WEBCHANNEL_RESOURCE_MISSING
```

修正时将桥接错误保留为结构化代码与参数。为正常可预期故障补齐资源；HTTP/API 动态代码按已知语义分类；未知故障显示本地化通用提示，内部代码放入受控诊断信息。不要把所有未知字符串当作可以直接展示的正文。[现有错误测试](../../desktop/tests/web/errors.test.ts) 明确断言未知代码原样返回，修正时必须调整此旧契约。

### QT04 原生播放器使用打开时的语言快照

**P1，部分运行复现。** [preview.ts](../../frontend/src/stores/preview.ts) 打开视频时传 `locale`；[app.py](../../desktop/app.py) 第 412 行把所有 `zh*` 归为 `zh-CN`，其他值归为英语。当前没有全局 `app:locale` 或等效语言同步命令，已有播放器不会跟随个人设置语言变化。

[media.py](../../desktop/media.py) 的 `loading()` 只更新播放按钮和加载提示，没有同时更新音量、全屏、重试按钮。真实 `PlayerWindow` 先以英文创建，再调用中文 `loading()`，结果为中文播放/加载提示与英文 `Volume`、`Full screen` 并存。`load()` 完成后会更新更多控件，不能将该中间状态等同于整个播放过程一直混合语言。

修正时建立原生应用语言状态，并让播放器全部可见文字在同一 `retranslate` 路径更新。重试请求中的旧 `locale` 也应更新。`media_strings.py` 可以继续作为原生专用资源，但应明确语言名称、后备规则和键完整性检查，避免扩大当前按元组位置选语言的实现。

### QT05 原生词典不在当前硬编码门禁覆盖范围

**P2，静态确认。** Web 检查只遍历 Vue/TypeScript；Qt 统一回归没有验证原生全部可见标题与错误文案。`media_strings.py` 的中文属于已有词典，不应作为禁止中文的违规删除；应补充原生 UI sink 检查和资源键检查，以发现 QT01、QT02 这类固定英文。

## Web 与 Qt 共享页面检测

### SH01 页面初始化失败固定英文

**P1，静态确认。** [main.ts](../../frontend/src/main.ts) 第 12 行直接给 `root.textContent` 赋英文。Qt 连接确认失败、页面依赖加载或应用初始化失败都可能进入此路径，而且此路径早于完整 i18n 初始化。

修正时使用一个可独立加载的最小启动文案资源，按已保存语言和系统语言解析；不要要求故障中的完整应用成功启动后才能展示本地化错误。

### SH02 表单校验保留旧语言并泄漏 Zod 默认英文

**P1，运行复现。** [LoginPage.vue](../../frontend/src/pages/auth/LoginPage.vue) 第 17–20 行与 [ForgotPasswordPage.vue](../../frontend/src/pages/auth/ForgotPasswordPage.vue) 第 16、20–23 行在 setup 时构造含译文的固定 schema；切换语言不重建校验消息。

真实 Chromium 检查顺序与结果：

| 操作 | 结果 |
| --- | --- |
| 系统浏览器语言为英语，应用保存语言为中文，进入登录页直接提交 | 两个未触碰的字段显示 `Required` |
| 分别输入后清空两个字段，再提交 | 显示“请输入用户名”“请输入密码” |
| 使用页面语言选择器切到英文并重新提交 | 标题变成 `Welcome back`，两个错误仍是中文 |

该浏览器检查拦截了 API 请求，没有连接真实后端。组件级检查也复现了两种缺口。

修正时对所有认证表单使用依赖当前语言的 schema，或在渲染时解析语义错误；同时覆盖 `undefined`、空串、格式非法、长度和跨字段校验。只给 `.min()` 指定译文不能覆盖 Zod 的 `required_error` 等默认路径。[RegisterPage.vue](../../frontend/src/pages/auth/RegisterPage.vue) 已使用 computed schema，可作为响应式结构参考，但仍需检查未触碰字段的默认错误，不能仅凭使用 computed 判定所有校验已覆盖。

### SH03 状态表和选项在 setup 中提前翻译

**P1 为持续显示的传输状态，其他页面快照为 P2。** 以下结构保存了调用 `t()` 后的字符串，而非资源键或响应式结果：

| 文件及位置 | 对象 | 证据与影响 |
| --- | --- | --- |
| [TransferQueue.vue](../../frontend/src/components/file/TransferQueue.vue) 17–24 行 | 8 个状态标签 | 组件运行复现；标题和按钮能切语言，状态保留旧语言；Qt 持续挂载的队列受影响 |
| [UploadQueue.vue](../../frontend/src/components/file/UploadQueue.vue) 15–22 行 | 8 个上传状态标签 | 静态确认；Web 持续显示的上传队列受影响 |
| [DesktopSettingsPanel.vue](../../frontend/src/components/layout/DesktopSettingsPanel.vue) 29–33 行 | 3 个代理模式 | 组件运行复现；重新挂载面板会重新翻译 |
| [NotificationsPage.vue](../../frontend/src/pages/NotificationsPage.vue) 26–42 行 | 15 个筛选选项 | 组件运行复现；当前常规切语言需先进入资料页，重新进入通知页通常会重新挂载，影响应按保留页面或外部偏好同步场景评估 |
| [AdminUserFiles.vue](../../frontend/src/pages/admin/AdminUserFiles.vue) 26 行 | 根目录导航名称 | 静态确认；普通目录名称应保持用户数据，只转换系统根节点 |
| [FolderPickerModal.vue](../../frontend/src/components/file/FolderPickerModal.vue) 36、41、64 行 | 系统根节点与加载错误 | 静态确认；打开时会重建根节点，已经打开后的语言变化不重建 |

修正时让固定状态表保存 key，在模板、computed 或 label 函数中翻译。对导航结构区分系统标签与用户文件名。验收应覆盖组件持续挂载、重新打开和语言保存失败回滚，避免只测冷启动。

### SH04 状态和队列保存译文导致切换失效

**P1，运行复现与静态确认。** [transferErrors.ts](../../frontend/src/platform/transferErrors.ts) 的 `queueMessages()` 会原地把 `node.error` 从错误码改成译文；同一数据经 [qt.ts](../../frontend/src/platform/qt.ts) 和桌面封装可能重复处理。英文 `DISK_FULL` 被翻译后切到中文，再调用 `queueMessages()`，仍得到原英文，因为原代码已丢失。只有收到含原代码的新队列快照才可能恢复。

同类语言快照还存在于 [upload.ts](../../frontend/src/stores/upload.ts) 的续传及失败 `error`、[OnlyOfficeEditor.vue](../../frontend/src/components/file/OnlyOfficeEditor.vue) 的错误状态、[PublicSharePage.vue](../../frontend/src/pages/PublicSharePage.vue) 的错误状态，以及通用确认框 Store 中保存的标题和正文。OnlyOffice 组件级检查复现了旧语言错误正文与新语言“重试”按钮并存；其余为静态确认，当前 UI 是否允许在相应弹层内切语言需分别评估。

修正时在 Store、队列和可恢复任务中保留 `{ code/key, params }`，展示层按当前语言解析，不在桥接入口破坏原始数据。短暂 toast 不必追溯翻译已经消失的提示；持续显示或可恢复的错误必须保留原语义。

### SH05 任务中心和部分业务值直接展示协议代码

**P1 为任务状态，审计技术详情为 P2。** [TeamSettingsPage.vue](../../frontend/src/pages/TeamSettingsPage.vue) 第 659、667 行直接展示 `task.taskType` 与 `task.status`，中文用户仍会看到 `AUDIT_EXPORT`、`SUCCEEDED` 等值。第 622–624 行活动元信息、第 863–865 行审计直接展示动作、目标类型和诊断详情。

管理员的 [AdminDeadLetters.vue](../../frontend/src/pages/admin/AdminDeadLetters.vue) 同时存在“筛选项已翻译、数据行仍显示原始 category/status”的情况。管理日志中原始动作码、request ID、trace ID 和诊断正文有排障意义，应保留，不把所有英文日志认定为漏译；任务状态徽标、类别和用户主标题应另外显示本地化名称。

修正时为有限枚举建立受类型约束的标签映射，未知值给出本地化后备，原码放到技术详情。审计记录原文不应在数据库中改写为某种界面语言。

### SH06 上传错误丢弃结构化参数

**P2，静态确认。** [upload.ts](../../frontend/src/stores/upload.ts) 第 520–522 行只读取 `messageKey` 并调用 `resolveMessage(key)`，丢弃 `messageParams`。当前资源中 `error.validation`、`error.missingParameter`、`error.invalidParameter` 分别需要 `fields` 或 `name`。这与 Axios client 和下载路径传入参数的做法不一致。

修正时保留并传递全部受控参数，验证字段错误、缺失参数和非法参数。不要把错误原始正文作为补救。静态字面量插值检查没有报错，是因为这里使用动态服务端 key，需要专门契约测试。

### SH07 日期 数字与英语复数的国际化尚未统一

**P2，静态确认。** [useFormatters.ts](../../frontend/src/composables/useFormatters.ts) 的完整日期使用应用 locale，但相对时间词典固定为 `{count} minutes/hours/days ago`，会生成 `1 minutes ago` 等结果。容量、百分比与进度使用字符串拼接或 `toFixed()`；[WarehouseTrend.vue](../../frontend/src/components/admin/WarehouseTrend.vue) 的数字使用无参数 `toLocaleString()`，依赖宿主语言而非应用选择。

当前中英文的小数和常用单位差异有限，技术单位 `B/KiB/MB/GB` 本身不应机械翻译；应统一数字、精度、单位和日期策略，英语数量采用复数规则，并确保图表提示与列表采用同一应用 locale。协议中的 ISO 日期与机器字段继续保留稳定格式。

## KMP 移动端检测

### KM01 审计主标题和任务失败参数仍是协议值

**P1 为用户主文案，原始诊断详情为 P2，静态确认。** [TeamGovernanceScreens.kt](../../mobile/shared/src/commonMain/kotlin/com/betterclouddrive/mobile/app/TeamGovernanceScreens.kt) 第 265、283 行以 `log.action` 作为卡片和弹窗标题，目标类型、日期和详情也直接插入。第 408–409 行将 `taskType` 原始参数或 `task.taskType` 插入 `TaskFailed` / `TaskSucceeded`，中文失败资源为 `{0}执行失败`，会组合出 `AUDIT_EXPORT执行失败` 这类混合文案。

修正时把已知动作、目标类型和任务类型映射为 `MobileString`；失败信息复用已经存在的任务类型标签。原始审计详情和 trace 字段放在可展开诊断区，保留原值，不改写服务端审计事实。

### KM02 文件 通知和成员时间没有统一按应用语言格式化

**P2，静态确认。** [PersonalBrowserScreen.kt](../../mobile/shared/src/commonMain/kotlin/com/betterclouddrive/mobile/app/PersonalBrowserScreen.kt) 第 1026 行的 `formatDate()` 仅截取前 19 位并替换 `T`，被个人、团队、回收站和版本界面复用；[NotificationsScreen.kt](../../mobile/shared/src/commonMain/kotlin/com/betterclouddrive/mobile/app/NotificationsScreen.kt) 第 107 行及 [TeamAuthorizationScreens.kt](../../mobile/shared/src/commonMain/kotlin/com/betterclouddrive/mobile/app/TeamAuthorizationScreens.kt) 第 358 行直接显示服务端时间。

已有分享/审计筛选通过 `LocalDateTimeService` 使用平台格式化，形成不一致。修正时明确服务端无时区字段的解释规则，再统一日期服务，避免把带偏移时间简单截断为本地时间。`formatFileSize()`、预览和个人容量也有多份手工格式化实现；KMP 英文 `tag_file_count` 为 `{0} items`，需要覆盖单数数量。

### KM03 OnlyOffice 原始 JavaScript 错误进入产品页面

**P1，静态确认。** [AndroidOfficeRenderer.kt](../../mobile/shared/src/androidMain/kotlin/com/betterclouddrive/mobile/platform/AndroidOfficeRenderer.kt) 第 73、77–78、86 行把事件 JSON 或 `String(error)` 放入 HTML 正文和 `OfficeError` 参数。共享资源虽翻译了前缀，但异常正文没有本地化。

这不仅存在于 Debug 诊断页：[SearchPreviewScreens.kt](../../mobile/shared/src/commonMain/kotlin/com/betterclouddrive/mobile/app/SearchPreviewScreens.kt) 第 338–339 行及 [TeamScreens.kt](../../mobile/shared/src/commonMain/kotlin/com/betterclouddrive/mobile/app/TeamScreens.kt) 第 1015 行会在个人/团队产品预览中显示该状态。

修正时把脚本加载、网络、文档权限和编辑器错误转换为稳定的受控类别；产品界面显示 `UiMessage`，诊断信息按既有脱敏规则单独处理。不要把原始事件 JSON 或异常直接作为产品消息参数。本轮未连接真实 DocumentServer，未检验各错误类别的实际触发和第三方自带弹窗。

### KM04 长时间运行的通知正文捕获旧语言

**P2，静态确认，运行中切换场景待验证。** [AndroidTransferRuntime.kt](../../mobile/shared/src/androidMain/kotlin/com/betterclouddrive/mobile/platform/AndroidTransferRuntime.kt) 第 235、254 行在 Worker/Job 开始时捕获 `strings`，随后回调用该快照生成正文；但通知标题、动作按钮和 channel 名称通过 `transferNotification()` 重新解析当前语言。

若批次跨越应用语言变化且未被系统重建，正文可能使用旧语言而标题/按钮已变化。现有设备测试每次创建新通知，不能覆盖这个生命周期。修正时在通知更新边界读取当前资源，或明确响应语言变化重建通知；在 API 28 WorkManager 与 API 34 UIDT 分别验证。不能以本次静态结果宣称已复现真实系统通知混合语言。

### KM05 门禁和测试没有覆盖全部展示路径

**P2，静态确认。** [build.gradle.kts](../../mobile/build.gradle.kts) 的 `checkMobileI18n` 检查键、占位符和几类直接字符串调用，但不会发现变量间接传入 `Text()`、多行/嵌入 JavaScript 的错误正文、业务枚举及已捕获的语言对象。

当前 source set 没有独立 iOS 平台 UI 实现；本次 iOS 元数据入口执行成功，不代表完整 iOS 应用或设备国际化测试。后续补充平台实现时应把新 source set 纳入扫描，避免门禁仅枚举 Android 和 commonMain。

## 初始检测阶段通过的检查（修正前）

| 检查 | 本轮结果 | 覆盖边界 |
| --- | --- | --- |
| `pnpm run check:i18n` | 通过 | 现有 Web 硬编码规则；不覆盖 Python 和所有间接 UI sink |
| Web 两份词典与引用扫描 | 各 1139 键；1399 处字面量引用无缺失；可静态确定的调用未发现缺失插值 | 动态后端 key 另检查；英语资源中的“简体中文”为语言自称，属于合理例外 |
| `pnpm test -- --reporter=dot` | 48 文件、242 项通过 | 现有全量 Web 单元测试 |
| 定向 i18n 观察探针 | 8 项通过 | 断言当前缺口确实存在，**不是证明缺陷已修复**；运行后已移除临时探针 |
| 真实 Chromium 登录旅程 | 复现英文默认校验与切换后旧语言错误 | 本地 Vite + 拦截 API，不连接后端；服务和浏览器随后关闭 |
| `verify-all.ps1 -Module qt` | 通过 | 133 Python、36 桌面 Vitest、29 共享 Web 场景、类型检查和隔离构建 |
| Qt 原生对象定向检查 | 复现五处固定英文标题及播放器加载中混合语言 | 使用 Qt Bridge/PlayerWindow，文件选择器模拟取消，不是原生窗口人工验收 |
| KMP 三个资源 XML | 每份 524 键，键集合一致，CN/SG 内容相同 | CN/SG 分别维护是当前明确策略，不按重复翻译算缺陷 |
| `verify-all.ps1 -Module mobile-unit` | 通过，130 主机测试、无失败/跳过；Debug/Release 构建通过 | 包含 `checkMobileI18n` 和 iOS 共享元数据入口；iOS 平台任务为 `NO-SOURCE`，没有 iOS 应用验收 |
| API 34 设备语言专项 | 7 项通过 | 四种资源环境、已知/未知通知消息、应用语言清单、通知标题与动作 |
| API 28 设备语言专项 | 6 项通过 | 不运行 Android 13 专属语言清单用例，其余与 API 34 相同 |

Qt 统一验证报告为 `test-results/desktop/3829cff9cd/results.json`，仅保留非敏感结果；构建工作目录由验证器清理，日常 `frontend/dist` 未被覆盖。主机与设备测试报告位于 Gradle 常规生成目录，不加入版本控制。

设备专项通过 Gradle wrapper 的 `:androidApp:connectedDebugAndroidTest` 与 `-Pandroid.testInstrumentationRunnerArguments.class` 选择方法，并分别绑定本轮只读 AVD `emulator-5580`（API 34）和 `emulator-5582`（API 28）。方法清单如下：

- `ProductShellDeviceTest#transferNotificationUsesCurrentApplicationLanguage`
- `ProductShellDeviceTest#android13LanguageSettingsExposeOnlySupportedLocales`，仅 API 34。
- `FeatureScreenDeviceTest#englishResourceEnvironmentRendersDefaultCatalog`
- `FeatureScreenDeviceTest#mainlandResourceEnvironmentRendersSimplifiedChineseCatalog`
- `FeatureScreenDeviceTest#singaporeResourceEnvironmentRendersSimplifiedChineseCatalog`
- `FeatureScreenDeviceTest#traditionalChineseResourceEnvironmentFallsBackToEnglish`
- `FeatureScreenDeviceTest#notificationsRenderLocalizedKnownAndGenericMessages`

复用的 AVD 以 `-read-only -no-snapshot -no-window` 启动，未使用个人设备或保存应用状态。本轮模拟器随后关闭。统一移动端验证入口额外创建的九份缺失本地 env 模板，在核对仍与模板一致后移除；没有启动使用这些配置的服务。标准本地依赖、忽略的构建产物与测试结果保留，不含真实测试账号或凭据。

## 初始检测阶段待联调的边界

1. OnlyOffice 的文档/表格/演示编辑器、无许可提示、脚本加载失败、权限错误及重新打开后的语言。后端 [OfficeController.java](../../backend/betterclouddrive-web/src/main/java/com/betterclouddrive/web/controller/OfficeController.java) 已读取账号语言，[OnlyOfficeService.java](../../backend/betterclouddrive-web/src/main/java/com/betterclouddrive/web/service/OnlyOfficeService.java) 已将语言写入签名配置；不能简单认定“未传语言”，也不应在客户端随意改写签名配置。
2. Grafana 在账号语言修改后的实际界面、Qt/WebEngine 内建 PDF 工具栏、浏览器 `confirm/prompt` 自带按钮与 Windows 原生文件选择器内部文字。它们可能跟随系统或第三方设置，应区分应用自己提供的正文和组件内部文字。
3. KMP 在真实长批次执行中修改语言、Activity 重建、系统通知频道名称，以及 Media3、日期和时间选择器的实际语言。现有设备专项只证明资源和新建通知等列出的场景。
4. 不支持语言和地区的行为：Web/Qt 的 `zh-Hans` 与 KMP 的 `zh-CN`/`zh-SG` 是既有不同策略；KMP 的繁体/无地区中文回退英语已有明确设计与测试，不将该行为单独算漏译。

初始检测阶段没有启动 Docker、数据库或真实业务后端，也没有创建测试账号；修正阶段的真实联调见上文。已确认的缺口可在纯本地组件、浏览器与设备资源测试中验证，部署完整服务不会代替这些缺失的断言。上述外部组件矩阵应在后续修正验收时补齐，不能将本报告理解为所有第三方 UI 均已人工验收。

## 建议修正顺序与完成标准

### 第一批 统一错误和持续状态的语义边界

优先处理 QT03、SH02、SH04、SH06、KM03。统一保留 key/code 与参数，展示时翻译；覆盖未触碰表单、未知故障、HTTP/API 分类、服务端参数和语言保存失败回滚。保留现有身份隔离和取消语义，不以通用 toast 掩盖 `SESSION_CHANGED` 等正常取消。

### 第二批 补齐 Qt 原生语言生命周期

处理 QT01、QT02、QT04、QT05、SH01。增加最小启动资源与原生语言同步，使文件选择、启动失败、播放器初始/加载/失败/重试/已打开状态都使用当前语言。语言只影响界面，不进入传输身份、授权或凭据持久化。

### 第三批 修正共享页面与移动端业务展示

处理 SH03、SH05、SH07、KM01、KM02、KM04。将持续显示的状态、筛选和系统根节点改为按当前语言解析；为有限枚举建立映射；统一日期、数字和复数。保持用户文件名、团队名、审计事实与协议字段不被翻译。

### 第四批 将缺口变成可阻止回归的检查

- Web 扫描扩展到 `textContent/innerText` 等展示位置，补充状态在 setup 提前翻译、未知错误直出和动态参数契约检查；采用明确例外，避免禁止技术标识或语言自称。
- Qt 增加 Python 原生 UI sink 和完整错误契约的检查；测试不再要求未知错误直接展示机器代码。
- KMP 增加变量间接展示、嵌入 WebView 文案和 source set 覆盖检查；通知必须测一次批次跨语言切换。
- 三端验收同时覆盖中文→英语、英语→中文、冷启动、持久化恢复、账号偏好恢复、保存失败回滚、未知资源和错误回退。
- 共同文案协议变化后运行受影响后端契约、Web、Qt、KMP 主机与 API 28/34 设备检查，再运行真实 Office/通知/传输旅程。不要仅用“所有词典键相同”代替用户流程断言。

修正后应逐项更新本报告的证据状态或链接到对应提交及新验收记录；不要把观察缺口存在的临时探针直接转成长期断言，以免把当前问题固化为正确行为。
