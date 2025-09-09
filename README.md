# Gofor Web Serial 串口工具

[English README](README.en.md)

一款简洁的、现代化、基于 Web Serial 的串口调试工具。纯前端静态页面，无需后端，支持文本/HEX 收发、校验注入、快捷发送、导入导出、多语言与小工具栏。

- 在线体验：<https://serial.gofor.ltd>
- GitHub：<https://github.com/goforstudio/gofor-web-serial>
- Gitea：<https://gitea.gofor.ltd/GoforStudio/gofor-web-serial>

## 功能特性

- 串口连接：选择端口，设置波特率/数据位/停止位/校验位，DTR/RTS 控制
- 接收显示：文本/HEX 切换；HEX 片段自动聚合（缓冲合并，减少拆包/粘包影响）；时间戳；清屏与保存日志
- 发送能力：文本/HEX；可选自动换行；可选定时发送
- 校验注入：None / Modbus CRC16 / ADD8；附加位置支持“末尾”或“第 N 字节后”，对常规发送与快捷发送均生效
- 快捷发送：列表增删改（双击编辑名称/备注），每条可独立切换 HEX；支持 JSON 导入/导出
- 工具箱：进制转换（十进制/十六进制/二进制，HEX 自动分组更易读）
- 多语言：中文 / English 运行时切换
- 主题与细节：Diegetic 主题、本地字体与在线字体优化、细腻滚动条、透明硬边、统一控件尺寸
- 元信息：版本来自根目录 `version` 文件；MIT 许可；本地 Tabler 图标精简雪碧图

## 快速开始

Web Serial 仅在“安全环境”可用（HTTPS 或 `http://localhost`）。请使用支持 Web Serial 的现代浏览器（推荐 Chrome/Edge 89+）。

- 直接访问在线体验：<https://serial.gofor.ltd>
- 本地预览（任选其一）
	- 使用任意静态服务器于项目根目录启动（推荐 VS Code Live Server / Nginx / Node/Go/Python 简易静态服）。
	- 打开页面后点击“连接串口…”，在浏览器弹窗中选择端口并授权。

> 提示：`file://` 直开本地 HTML 往往不被视为安全环境，可能无法访问串口。

## 使用说明（速览）

- 接收区：选择显示模式（文本/HEX），必要时清屏或保存日志。
- 发送区：输入要发送的数据；按需开启 HEX 模式、自动换行、定时发送；如启用校验，会按设置自动追加校验位。
- 校验：
	- ADD8：对全部字节求和取低 8 位（1 字节）。
	- Modbus CRC16：多项式 0xA001，小端 2 字节（低字节在前）。
	- 位置：选择“末尾追加”或“第 N 字节后插入”。
- 快捷发送：右侧列表可添加多条目（大框=数据，小框=备注），支持逐条 HEX 切换、双击修改、导入/导出 JSON。
- 工具箱：基础进制转换，支持更易读的分组 HEX 显示。
- 设置持久化：常用选项与快捷发送会保存在本地（cookies/localStorage）。

### 快捷发送导入/导出格式

- JSON 数组，示例：

```json
[ 
	{ "name": "读版本", "data": "010300000001", "hex": true, "note": "示例" },
	{ "name": "心跳", "data": "Hello", "hex": false }
]
```

## 浏览器支持

- 推荐：Chrome / Edge 89+（默认支持 Web Serial）
- 暂不支持：Safari、Firefox（截至撰写时 Web Serial 未稳定可用）

## 部署

- 这是纯静态站点：将以下文件/目录部署到任意静态空间（需 HTTPS）：
	- `index.html`, `style.css`, `app.js`
	- `icons/`（SVG 雪碧图）、`version`, `LICENSE`
- 所有资源使用相对路径，适合二级路径部署；若放在子路径，请确保服务器正确返回 SVG MIME 类型。

## 故障排查

- 看不到任何串口：
	- 检查是否在 HTTPS 或 localhost；确认浏览器版本支持 Web Serial。
	- 端口授权被拒绝或记忆的权限失效，重新点击“连接串口…”授权。
- 无法打开端口：
	- 串口被其他程序占用（串口监视器/IDE），请关闭后重试；检查驱动是否安装。
- 收到乱码或长度异常：
	- 校验串/编码/换行设置不匹配；HEX 与文本模式切换检查；波特率等参数核对。
- HEX 显示有微小延迟：
	- 组件会短暂缓冲以聚合片段，提升日志可读性（避免碎片化）。

## 开发

- 无构建步骤，直接编辑 `index.html` / `style.css` / `app.js`。
- 版本号位于根目录 `version` 文本文件，发布时可手动更新。

> 可选本地预览命令（任选其一，仅供参考）：
>
> - Node：`npx http-server . -p 8080`  或  `npx serve .`
> - Python：`python -m http.server 8080`

## 许可与致谢

- 许可证：MIT（见根目录 `LICENSE`）
- 图标：Tabler Icons（MIT）
- 背景与 Logo：使用在线图床链接（版权与署名见页面注释/站点说明）

---

如有建议或问题，欢迎提交 Issue / PR（GitHub/Gitea 皆可）。
