/**
 * Web Serial 串口调试工具
 * 基于 Web Serial API 实现的串口通信调试工具
 */
class SerialDebugger {
    /**
     * 构造函数 - 初始化串口调试器
     */
    constructor() {
        // 串口相关对象
        this.port = null;           // 串口对象
        this.reader = null;         // 读取器
        this.writer = null;         // 写入器
        this.keepReading = false;   // 持续读取标志

        // 快捷发送数据
        this.quickSendData = [];

        // 接收HEX聚合缓冲（仅在“仅显示HEX接收”模式下使用）
        this.rxHexBuffer = [];      // 暂存收到的字节（number 数组）
        this.rxHexTimer = null;     // 聚合定时器
        this.rxPacketTimeout = 80;  // 聚包超时，毫秒（可按需调整）

        // 初始化操作
        this.initElements();        // 初始化DOM元素
        this.bindEvents();          // 绑定事件
        this.checkWebSerialSupport(); // 检查浏览器支持
        this.loadQuickSendData();   // 加载快捷发送数据
        this.loadCheckboxCookies(); // 从 cookie 恢复复选项（全局+每项）
        this.renderQuickSendList(); // 渲染快捷发送列表
        this.updateQsHexCookie();   // 同步一次每项 HEX 勾选到 cookie
    // 初始化语言
    this.initI18n();
    // 获取版本号
    this.loadVersion();
    }

    /**
     * 初始化DOM元素引用
     */
    initElements() {
        // 控制按钮
        this.connectBtn = document.getElementById('connectBtn');
        this.disconnectBtn = document.getElementById('disconnectBtn');
        this.sendBtn = document.getElementById('sendBtn');
        this.clearBtn = document.getElementById('clearBtn');

        // 串口配置选项
        this.baudRateSelect = document.getElementById('baudRate');
        this.dataBitsSelect = document.getElementById('dataBits');
        this.stopBitsSelect = document.getElementById('stopBits');
        this.paritySelect = document.getElementById('parity');

        // 数据显示和输入区域
        this.receivedDataDiv = document.getElementById('receivedData');
        this.sentDataDiv = document.getElementById('sentData');
        this.sendInput = document.getElementById('sendInput');
        this.hexModeCheckbox = document.getElementById('hexMode');
        this.addNewlineCheckbox = document.getElementById('addNewline');
        this.hexDisplayModeCheckbox = document.getElementById('hexDisplayMode');
        // 校验码设置
        this.enableChecksum = document.getElementById('enableChecksum');
        this.checksumType = document.getElementById('checksumType');
        this.checksumPosMode = document.getElementById('checksumPosMode');
        this.checksumIndex = document.getElementById('checksumIndex');

        // 快捷发送相关元素
        this.addQuickSendBtn = document.getElementById('addQuickSendBtn');
        this.exportQuickSendBtn = document.getElementById('exportQuickSendBtn');
        this.importQuickSendBtn = document.getElementById('importQuickSendBtn');
        this.importFileInput = document.getElementById('importFileInput');
        this.quickSendList = document.getElementById('quickSendList');
        // 语言切换与可翻译节点
        this.langSelect = document.getElementById('langSelect');
        this.i18nNodes = {
            title: document.getElementById('title'),
            labelBaud: document.getElementById('labelBaud'),
            labelDataBits: document.getElementById('labelDataBits'),
            labelStopBits: document.getElementById('labelStopBits'),
            labelParity: document.getElementById('labelParity'),
            parityNone: document.getElementById('parityNone'),
            parityEven: document.getElementById('parityEven'),
            parityOdd: document.getElementById('parityOdd'),
            labelHexDisplay: document.getElementById('labelHexDisplay'),
            leftToolsTitle: document.getElementById('leftToolsTitle'),
            toolBaseconvTitle: document.getElementById('toolBaseconvTitle'),
            toolBaseconvToggle: document.getElementById('toolBaseconvToggle'),
            labelBin: document.getElementById('labelBin'),
            labelDec: document.getElementById('labelDec'),
            labelHex: document.getElementById('labelHex'),
            recvTitle: document.getElementById('recvTitle'),
            sentTitle: document.getElementById('sentTitle'),
            sendCtrlTitle: document.getElementById('sendCtrlTitle'),
            labelHexMode: document.getElementById('labelHexMode'),
            labelAddNewline: document.getElementById('labelAddNewline'),
            labelChecksum: document.getElementById('labelChecksum'),
            optChecksumNone: document.getElementById('optChecksumNone'),
            optChecksumCRC16: document.getElementById('optChecksumCRC16'),
            optChecksumADD8: document.getElementById('optChecksumADD8'),
            optPosEnd: document.getElementById('optPosEnd'),
            optPosIndex: document.getElementById('optPosIndex'),
            quickSendTitle: document.getElementById('quickSendTitle'),
            connectBtn: document.getElementById('connectBtn'),
            disconnectBtn: document.getElementById('disconnectBtn'),
            clearBtn: document.getElementById('clearBtn'),
            addQuickSendBtn: document.getElementById('addQuickSendBtn'),
            exportQuickSendBtn: document.getElementById('exportQuickSendBtn'),
            importQuickSendBtn: document.getElementById('importQuickSendBtn'),
            labelLanguage: document.getElementById('labelLanguage'),
            sendBtn: document.getElementById('sendBtn'),
        };
    // 左侧工具-进制转换
    this.convBin = document.getElementById('convBin');
    this.convDec = document.getElementById('convDec');
    this.convHex = document.getElementById('convHex');
    this.toolBaseconvToggle = document.getElementById('toolBaseconvToggle');
    this.toolBaseconvContent = document.getElementById('toolBaseconvContent');

        // 状态显示
        this.statusDiv = document.getElementById('status');
        this.warningDiv = document.getElementById('warning');
    }

    /** 从后端拉取版本号并写入页脚 */
    async loadVersion() {
        try {
            const el = document.getElementById('appVersion');
            if (!el) return;
            const resp = await fetch('/version', { cache: 'no-cache' });
            if (!resp.ok) throw new Error(String(resp.status));
            const txt = (await resp.text()).trim();
            el.textContent = txt || 'dev';
        } catch (e) {
            const el = document.getElementById('appVersion');
            if (el) el.textContent = 'dev';
        }
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        // 串口连接控制事件
        this.connectBtn.addEventListener('click', () => this.connect());
        this.disconnectBtn.addEventListener('click', () => this.disconnect());
        this.sendBtn.addEventListener('click', () => this.sendData());
        this.clearBtn.addEventListener('click', () => this.clearData());

        // 快捷发送管理事件
        this.addQuickSendBtn.addEventListener('click', () => this.addQuickSendItem());
        this.exportQuickSendBtn.addEventListener('click', () => this.exportQuickSendData());
        this.importQuickSendBtn.addEventListener('click', () => this.importFileInput.click());
        this.importFileInput.addEventListener('change', (e) => this.importQuickSendData(e));
        // 进制转换：相互联动
        const parseBin = (s) => {
            const v = (s || '').trim().replace(/\s+/g, '');
            if (!v) return null;
            if (!/^[01]+$/.test(v)) return NaN;
            return parseInt(v, 2);
        };
        const parseDec = (s) => {
            const v = (s || '').trim();
            if (!v) return null;
            if (!/^[+-]?\d+$/.test(v)) return NaN;
            return parseInt(v, 10);
        };
        const parseHex = (s) => {
            // 支持形如 "00 00 13 88" 或带下划线/0x 前缀
            const v = (s || '')
                .trim()
                .replace(/^0x/i, '')
                .replace(/[\s_]+/g, '');
            if (!v) return null;
            if (!/^[0-9a-fA-F]+$/.test(v)) return NaN;
            return parseInt(v, 16);
        };
        const setAll = (n, from) => {
            if (n == null) {
                // 清空其它
                if (from !== 'bin') this.convBin.value = '';
                if (from !== 'dec') this.convDec.value = '';
                if (from !== 'hex') this.convHex.value = '';
                return;
            }
            if (isNaN(n)) return; // 非法输入不联动
            const nn = n >>> 0; // 以无符号 32 位显示
            if (from !== 'bin') this.convBin.value = nn.toString(2);
            if (from !== 'dec') this.convDec.value = String(n);
            if (from !== 'hex') this.convHex.value = nn.toString(16).toUpperCase();
        };
        if (this.convBin && this.convDec && this.convHex) {
            this.convBin.addEventListener('input', () => setAll(parseBin(this.convBin.value), 'bin'));
            this.convDec.addEventListener('input', () => setAll(parseDec(this.convDec.value), 'dec'));
            this.convHex.addEventListener('input', () => setAll(parseHex(this.convHex.value), 'hex'));
        }
        if (this.toolBaseconvToggle && this.toolBaseconvContent) {
            this.toolBaseconvToggle.addEventListener('click', () => {
                const hidden = this.toolBaseconvContent.style.display === 'none';
                this.toolBaseconvContent.style.display = hidden ? '' : 'none';
                // 切换按钮文本根据语言
                const showText = (this.lang === 'en') ? 'Collapse' : '收起';
                const hideText = (this.lang === 'en') ? 'Expand' : '展开';
                this.toolBaseconvToggle.textContent = hidden ? showText : hideText;
            });
        }

        // 键盘事件 - 回车发送
        this.sendInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !this.sendBtn.disabled) {
                this.sendData();
            }
        });

        // 全局勾选项变化 -> 写入 cookie
        this.hexModeCheckbox.addEventListener('change', () => {
            this.setCookie('hexMode', this.hexModeCheckbox.checked ? '1' : '0', 365);
        });
        this.addNewlineCheckbox.addEventListener('change', () => {
            this.setCookie('addNewline', this.addNewlineCheckbox.checked ? '1' : '0', 365);
        });
        this.hexDisplayModeCheckbox.addEventListener('change', () => {
            this.setCookie('hexDisplayMode', this.hexDisplayModeCheckbox.checked ? '1' : '0', 365);
        });
        // 校验码设置事件
        const syncIndexEnable = () => {
            this.checksumIndex.disabled = this.checksumPosMode.value !== 'index' || !this.enableChecksum.checked;
        };
        this.enableChecksum.addEventListener('change', () => {
            this.setCookie('enableChecksum', this.enableChecksum.checked ? '1' : '0', 365);
            syncIndexEnable();
        });
        this.checksumType.addEventListener('change', () => {
            this.setCookie('checksumType', this.checksumType.value, 365);
        });
        this.checksumPosMode.addEventListener('change', () => {
            this.setCookie('checksumPosMode', this.checksumPosMode.value, 365);
            syncIndexEnable();
        });
        this.checksumIndex.addEventListener('change', () => {
            const v = parseInt(this.checksumIndex.value || '0', 10);
            this.setCookie('checksumIndex', isNaN(v) ? '' : String(v), 365);
        });
        // 初始同步禁用状态
        setTimeout(syncIndexEnable, 0);

        // 语言切换
        if (this.langSelect) {
            this.langSelect.addEventListener('change', () => {
                const lang = this.langSelect.value === 'en' ? 'en' : 'zh';
                localStorage.setItem('lang', lang);
                this.applyI18n(lang);
                // 重新渲染一次快捷发送以更新按钮文本
                this.renderQuickSendList();
            });
        }
    }

    /** 初始化并应用语言 */
    initI18n() {
        this.i18n = {
            zh: {
                title: 'Gofor共风 Web串口调试工具',
                labelBaud: '波特率：',
                labelDataBits: '数据位：',
                labelStopBits: '停止位：',
                labelParity: '校验位：',
                parityNone: '无', parityEven: '偶校验', parityOdd: '奇校验',
                labelHexDisplay: '仅显示HEX接收',
                leftToolsTitle: '工具栏',
                toolBaseconvTitle: '进制转换',
                toolBaseconvToggle: '收起',
                labelBin: '二进制', labelDec: '十进制', labelHex: '十六进制',
                recvTitle: '接收数据', sentTitle: '发送数据',
                sendCtrlTitle: '发送控制',
                labelHexMode: 'HEX模式', labelAddNewline: '添加换行符',
                labelChecksum: '添加校验码',
                optChecksumNone: 'None', optChecksumCRC16: 'ModbusCRC16', optChecksumADD8: 'ADD8',
                optPosEnd: '末尾', optPosIndex: '第X字节后',
                quickSendTitle: '快捷发送',
                connectBtn: '连接串口', disconnectBtn: '断开连接', clearBtn: '清空数据',
                addQuickSendBtn: '添加', exportQuickSendBtn: '导出', importQuickSendBtn: '导入',
                labelLanguage: '语言：', sendBtn: '发送',
                sendPlaceholder: '输入要发送的数据...',
                phBin: '例如: 1101', phDec: '例如: 13', phHex: '例如: 00 00 13 88 或 0D',
                quickSendSend: '发送', quickSendHex: 'HEX', quickSendDelete: '删除',
                quickSendDeleteTitle: '删除此项', quickSendNotePh: '备注/注释',
                quickSendNewCmd: '新建命令', quickSendNoteDefault: '双击修改注释',
                statusConnected: '状态：已连接', statusDisconnected: '状态：未连接',
                webserialWarn: '<strong>错误：</strong>你的浏览器不支持 Web Serial API。请使用 Chrome 89+ 或其他支持的浏览器。'
            },
            en: {
                title: 'Gofor Web Serial Debugger',
                labelBaud: 'Baud:',
                labelDataBits: 'Data Bits:',
                labelStopBits: 'Stop Bits:',
                labelParity: 'Parity:',
                parityNone: 'None', parityEven: 'Even', parityOdd: 'Odd',
                labelHexDisplay: 'HEX-only receive',
                leftToolsTitle: 'Tools',
                toolBaseconvTitle: 'Base Conversion',
                toolBaseconvToggle: 'Collapse',
                labelBin: 'Binary', labelDec: 'Decimal', labelHex: 'Hex',
                recvTitle: 'Received', sentTitle: 'Sent',
                sendCtrlTitle: 'Send Controls',
                labelHexMode: 'HEX Mode', labelAddNewline: 'Add Newline',
                labelChecksum: 'Checksum',
                optChecksumNone: 'None', optChecksumCRC16: 'ModbusCRC16', optChecksumADD8: 'ADD8',
                optPosEnd: 'End', optPosIndex: 'After X bytes',
                quickSendTitle: 'Quick Send',
                connectBtn: 'Connect', disconnectBtn: 'Disconnect', clearBtn: 'Clear',
                addQuickSendBtn: 'Add', exportQuickSendBtn: 'Export', importQuickSendBtn: 'Import',
                labelLanguage: 'Language:', sendBtn: 'Send',
                sendPlaceholder: 'Type data to send...',
                phBin: 'e.g., 1101', phDec: 'e.g., 13', phHex: 'e.g., 00 00 13 88 or 0D',
                quickSendSend: 'Send', quickSendHex: 'HEX', quickSendDelete: 'Delete',
                quickSendDeleteTitle: 'Remove this item', quickSendNotePh: 'Note/Comment',
                quickSendNewCmd: 'New Command', quickSendNoteDefault: 'Double-click to edit note',
                statusConnected: 'Status: Connected', statusDisconnected: 'Status: Disconnected',
                webserialWarn: '<strong>Error:</strong> Your browser does not support Web Serial API. Please use Chrome 89+ or compatible.'
            }
        };
        const saved = localStorage.getItem('lang');
        this.lang = (saved === 'en') ? 'en' : 'zh';
        if (this.langSelect) this.langSelect.value = this.lang;
        this.applyI18n(this.lang);
    }

    /** 应用语言到界面 */
    applyI18n(lang) {
        this.lang = lang;
        const t = (this.i18n && this.i18n[lang]) || this.i18n.zh;
        const N = this.i18nNodes || {};
        const set = (node, text) => {
            if (!node || typeof text !== 'string') return;
            // 如果标题内包含图标，用 .title-text 容器只替换文字
            const span = node.querySelector && node.querySelector('.title-text');
            if (span) {
                span.textContent = text;
            } else {
                node.textContent = text;
            }
        };
    set(N.title, t.title);
        set(N.labelBaud, t.labelBaud);
        set(N.labelDataBits, t.labelDataBits);
        set(N.labelStopBits, t.labelStopBits);
        set(N.labelParity, t.labelParity);
        set(N.parityNone, t.parityNone);
        set(N.parityEven, t.parityEven);
        set(N.parityOdd, t.parityOdd);
        set(N.labelHexDisplay, t.labelHexDisplay);
        set(N.leftToolsTitle, t.leftToolsTitle);
        set(N.toolBaseconvTitle, t.toolBaseconvTitle);
        // 收起/展开按钮文本根据当前折叠状态
        if (N.toolBaseconvToggle && this.toolBaseconvContent) {
            const hidden = this.toolBaseconvContent.style.display === 'none';
            N.toolBaseconvToggle.textContent = hidden ? (lang === 'en' ? 'Expand' : '展开') : t.toolBaseconvToggle;
        }
        set(N.labelBin, t.labelBin);
        set(N.labelDec, t.labelDec);
        set(N.labelHex, t.labelHex);
        set(N.recvTitle, t.recvTitle);
        set(N.sentTitle, t.sentTitle);
        set(N.sendCtrlTitle, t.sendCtrlTitle);
        set(N.labelHexMode, t.labelHexMode);
        set(N.labelAddNewline, t.labelAddNewline);
        set(N.labelChecksum, t.labelChecksum);
        set(N.optChecksumNone, t.optChecksumNone);
        set(N.optChecksumCRC16, t.optChecksumCRC16);
        set(N.optChecksumADD8, t.optChecksumADD8);
        set(N.optPosEnd, t.optPosEnd);
        set(N.optPosIndex, t.optPosIndex);
        set(N.quickSendTitle, t.quickSendTitle);
        set(N.connectBtn, t.connectBtn);
        set(N.disconnectBtn, t.disconnectBtn);
        set(N.clearBtn, t.clearBtn);
        set(N.addQuickSendBtn, t.addQuickSendBtn);
        set(N.exportQuickSendBtn, t.exportQuickSendBtn);
        set(N.importQuickSendBtn, t.importQuickSendBtn);
        set(N.labelLanguage, t.labelLanguage);
        set(N.sendBtn, t.sendBtn);
        if (this.sendInput && t.sendPlaceholder) this.sendInput.placeholder = t.sendPlaceholder;

        // 状态条语言同步（保持当前连接状态）
        if (this.statusDiv) {
            const connected = this.sendBtn && !this.sendBtn.disabled;
            this.statusDiv.textContent = connected ? t.statusConnected : t.statusDisconnected;
        }

        // 不支持 Web Serial 的提示文本
        if (!('serial' in navigator)) {
            this.warningDiv.innerHTML = t.webserialWarn;
        }

    // 工具占位符
    if (this.convBin) this.convBin.placeholder = t.phBin || this.convBin.placeholder;
    if (this.convDec) this.convDec.placeholder = t.phDec || this.convDec.placeholder;
    if (this.convHex) this.convHex.placeholder = t.phHex || this.convHex.placeholder;
    }

    /** 取文案 */
    t(key) {
        const lang = this.lang || 'zh';
        return (this.i18n && this.i18n[lang] && this.i18n[lang][key]) || (this.i18n && this.i18n.zh[key]) || '';
    }

    /**
     * 简易 Cookie 工具
     */
    setCookie(name, value, days = 365) {
        const d = new Date();
        d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
        const expires = 'expires=' + d.toUTCString();
        document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; ${expires}; path=/`;
    }
    getCookie(name) {
        const cname = encodeURIComponent(name) + '=';
        const ca = document.cookie.split(';');
        for (let c of ca) {
            while (c.charAt(0) === ' ') c = c.substring(1);
            if (c.indexOf(cname) === 0) {
                return decodeURIComponent(c.substring(cname.length, c.length));
            }
        }
        return null;
    }

    /**
     * 从 Cookie 恢复全局与每项复选框状态
     */
    loadCheckboxCookies() {
        // 全局
        const hexMode = this.getCookie('hexMode');
        if (hexMode !== null) this.hexModeCheckbox.checked = hexMode === '1';
        const addNewline = this.getCookie('addNewline');
        if (addNewline !== null) this.addNewlineCheckbox.checked = addNewline === '1';
        const hexDisplayMode = this.getCookie('hexDisplayMode');
        if (hexDisplayMode !== null) this.hexDisplayModeCheckbox.checked = hexDisplayMode === '1';
        // 校验码
        const enableChecksum = this.getCookie('enableChecksum');
        if (enableChecksum !== null) this.enableChecksum.checked = enableChecksum === '1';
        const checksumType = this.getCookie('checksumType');
        if (checksumType) this.checksumType.value = checksumType;
        const checksumPosMode = this.getCookie('checksumPosMode');
        if (checksumPosMode) this.checksumPosMode.value = checksumPosMode;
        const checksumIndex = this.getCookie('checksumIndex');
        if (checksumIndex !== null) this.checksumIndex.value = checksumIndex;

        // 每项 HEX（按 quickSendData 顺序覆盖）
        const qsHex = this.getCookie('qsIsHex');
        if (qsHex) {
            try {
                const flags = JSON.parse(qsHex);
                if (Array.isArray(flags)) {
                    this.quickSendData.forEach((it, i) => {
                        if (typeof flags[i] === 'boolean') it.isHex = flags[i];
                    });
                }
            } catch { /* 忽略解析错误 */ }
        }
    }

    /**
     * 将每项 HEX 勾选状态写回 Cookie
     */
    updateQsHexCookie() {
        try {
            const flags = this.quickSendData.map(it => !!it.isHex);
            this.setCookie('qsIsHex', JSON.stringify(flags), 365);
        } catch { /* 忽略 */ }
    }

    /**
     * 检查浏览器对 Web Serial API 的支持
     */
    checkWebSerialSupport() {
        if ('serial' in navigator) {
            // 支持 Web Serial API，隐藏警告
            this.warningDiv.style.display = 'none';
        } else {
            // 不支持 Web Serial API，显示错误信息
            this.warningDiv.innerHTML = (this.i18n && this.i18n[this.lang || 'zh']?.webserialWarn) || '<strong>错误：</strong>你的浏览器不支持 Web Serial API。请使用 Chrome 89+ 或其他支持的浏览器。';
            this.warningDiv.style.backgroundColor = '#f8d7da';
            this.warningDiv.style.borderColor = '#f5c6cb';
            this.warningDiv.style.color = '#721c24';
            this.connectBtn.disabled = true; // 禁用连接按钮
        }
    }

    /**
     * 连接串口设备
     */
    async connect() {
        try {
            // 请求用户选择串口设备
            this.port = await navigator.serial.requestPort();

            // 获取串口配置参数
            const options = {
                baudRate: parseInt(this.baudRateSelect.value),    // 波特率
                dataBits: parseInt(this.dataBitsSelect.value),    // 数据位
                stopBits: parseInt(this.stopBitsSelect.value),    // 停止位
                parity: this.paritySelect.value                   // 校验位
            };

            // 使用配置参数打开串口
            await this.port.open(options);

            // 获取读写器对象
            this.reader = this.port.readable.getReader();
            this.writer = this.port.writable.getWriter();

            // 更新UI连接状态
            this.updateConnectionStatus(true);
            this.addLog('系统', '串口连接成功', 'received');

            // 开始持续读取串口数据
            this.keepReading = true;
            this.readData();

        } catch (error) {
            console.error('连接失败:', error);
            this.addLog('系统', `连接失败: ${error.message}`, 'received');
        }
    }

    /**
     * 断开串口连接
     */
    async disconnect() {
        try {
            // 停止数据读取
            this.keepReading = false;

            // 释放读取器
            if (this.reader) {
                await this.reader.cancel();
                await this.reader.releaseLock();
                this.reader = null;
            }

            // 释放写入器
            if (this.writer) {
                await this.writer.releaseLock();
                this.writer = null;
            }

            // 断开前冲刷未输出的HEX缓冲
            this.flushHexBuffer();

            // 关闭串口
            if (this.port) {
                await this.port.close();
                this.port = null;
            }

            // 更新UI连接状态
            this.updateConnectionStatus(false);
            this.addLog('系统', '串口已断开', 'received');

        } catch (error) {
            console.error('断开连接失败:', error);
            this.addLog('系统', `断开连接失败: ${error.message}`, 'received');
        }
    }

    /**
     * 持续读取串口数据
     */
    async readData() {
        try {
            while (this.keepReading && this.reader) {
                // 读取数据块
                const { value, done } = await this.reader.read();

                if (done) {
                    break; // 读取完成，退出循环
                }

                // 将接收到的字节数据转换为文本和HEX格式
                const text = new TextDecoder().decode(value);
                const hex = Array.from(value).map(b => b.toString(16).padStart(2, '0')).join(' ');

                // 根据显示模式显示接收到的数据
                if (this.hexDisplayModeCheckbox.checked) {
                    // 仅显示HEX格式 -> 聚合显示，避免“散的”
                    for (const b of value) this.rxHexBuffer.push(b);
                    this.scheduleHexFlush();
                } else {
                    // 同时显示文本与HEX
                    this.addLog('接收', `文本: ${text}`, 'received');
                    this.addLog('接收', `HEX: ${hex}`, 'received');
                }
            }
        } catch (error) {
            console.error('读取数据失败:', error);
            this.addLog('系统', `读取数据失败: ${error.message}`, 'received');
        }
    }

    /**
     * 从输入框发送数据
     */

    /**
     * 安排一次HEX缓冲冲刷（按超时聚合）
     */
    scheduleHexFlush() {
        if (this.rxHexTimer) {
            clearTimeout(this.rxHexTimer);
            this.rxHexTimer = null;
        }
        this.rxHexTimer = setTimeout(() => this.flushHexBuffer(), this.rxPacketTimeout);
    }

    /**
     * 将聚合的HEX缓冲输出为一条日志
     */
    flushHexBuffer() {
        if (this.rxHexTimer) {
            clearTimeout(this.rxHexTimer);
            this.rxHexTimer = null;
        }
        if (this.rxHexBuffer && this.rxHexBuffer.length > 0) {
            const hexStr = this.rxHexBuffer.map(b => b.toString(16).padStart(2, '0')).join(' ');
            this.addLog('接收', `HEX: ${hexStr}`, 'received');
            this.rxHexBuffer = [];
        }
    }
    async sendData() {
        if (!this.writer) {
            return;
        }

        const input = this.sendInput.value;
        if (!input) {
            return;
        }

        // 获取发送参数
        const isHex = this.hexModeCheckbox.checked;
        const addNewline = this.addNewlineCheckbox.checked;

        // 调用通用发送方法
        const success = await this.sendSerialData(input, isHex, addNewline, '发送');
        if (success) {
            this.sendInput.value = ''; // 清空输入框
        }
    }

    /**
     * 通用串口数据发送方法
     * @param {string} data - 要发送的数据
     * @param {boolean} isHex - 是否为HEX模式
     * @param {boolean} addNewline - 是否添加换行符
     * @param {string} logPrefix - 日志前缀
     * @returns {boolean} 发送是否成功
     */
    async sendSerialData(data, isHex = false, addNewline = false, logPrefix = '发送') {
        console.log('sendSerialData被调用:', {
            data: data,
            isHex: isHex,
            addNewline: addNewline,
            logPrefix: logPrefix,
            writerAvailable: !!this.writer
        });

        if (!this.writer) {
            console.error('串口写入器不可用');
            this.addLog('系统', '串口未连接，无法发送数据', 'received');
            return false;
        }

        try {
            let encodedData;

            if (isHex) {
                // HEX模式：将十六进制字符串转换为字节数组
                const hexString = data.replace(/[^0-9a-fA-F]/g, ''); // 过滤非十六进制字符
                console.log('HEX模式，处理后的字符串:', hexString);

                if (hexString.length % 2 !== 0) {
                    throw new Error('HEX数据长度必须是偶数');
                }

                const bytes = [];
                for (let i = 0; i < hexString.length; i += 2) {
                    bytes.push(parseInt(hexString.substr(i, 2), 16));
                }
                // 校验码注入
                const injected = this.applyChecksumIfEnabled(bytes);
                encodedData = new Uint8Array(injected);

                console.log('HEX编码后的字节数组:', Array.from(encodedData));
                this.addLog(logPrefix, `HEX: ${Array.from(encodedData).map(b => b.toString(16).padStart(2, '0')).join(' ')}`, 'sent');
            } else {
                // 文本模式：将字符串编码为字节数组
                let textToSend = data;
                if (addNewline) {
                    textToSend += '\r\n'; // 添加回车换行符
                }

                console.log('文本模式，发送的文本:', textToSend);
                let bytes = Array.from(new TextEncoder().encode(textToSend));
                // 校验码注入
                bytes = this.applyChecksumIfEnabled(bytes);
                encodedData = new Uint8Array(bytes);
                console.log('文本编码后的字节数组:', Array.from(encodedData));
                this.addLog(logPrefix, `文本: ${textToSend}`, 'sent');
            }

            // 通过串口发送数据
            console.log('准备写入串口...');
            await this.writer.write(encodedData);
            console.log('数据写入成功');
            return true;

        } catch (error) {
            console.error('发送数据失败:', error);
            this.addLog('系统', `发送数据失败: ${error.message}`, 'received');
            return false;
        }
    }

    /**
     * 若开启校验码，则计算并在指定位置插入
     * @param {number[]} bytes 原始字节数组
     * @returns {number[]} 处理后的数组
     */
    applyChecksumIfEnabled(bytes) {
        try {
            if (!this.enableChecksum || !this.enableChecksum.checked) return bytes;
            const type = (this.checksumType?.value || 'none').toLowerCase();
            if (type === 'none') return bytes;
            const posMode = (this.checksumPosMode?.value || 'end');
            const idx = parseInt(this.checksumIndex?.value || '0', 10);

            let extra = [];
            if (type === 'modbuscrc16') {
                const crc = this.computeModbusCRC16(bytes);
                // Modbus CRC16 低字节在前（小端）
                extra = [crc & 0xFF, (crc >> 8) & 0xFF];
            } else if (type === 'add8') {
                const sum = bytes.reduce((a, b) => (a + b) & 0xFF, 0);
                extra = [sum];
            }
            if (!extra.length) return bytes;

            if (posMode === 'index' && idx > 0) {
                // 插入到第X字节后（X从1开始），即在下标 idx 位置插入
                const i = Math.min(idx, bytes.length);
                return [...bytes.slice(0, i), ...extra, ...bytes.slice(i)];
            }
            // 默认末尾
            return [...bytes, ...extra];
        } catch (e) {
            console.warn('校验码处理失败，按原样发送:', e);
            return bytes;
        }
    }

    /** 计算 Modbus CRC16 (Poly 0xA001, 初值 0xFFFF) */
    computeModbusCRC16(bytes) {
        let crc = 0xFFFF;
        for (let i = 0; i < bytes.length; i++) {
            crc ^= bytes[i];
            for (let j = 0; j < 8; j++) {
                if (crc & 0x0001) {
                    crc = (crc >> 1) ^ 0xA001;
                } else {
                    crc = crc >> 1;
                }
            }
        }
        return crc & 0xFFFF;
    }

    /**
     * 添加日志记录到界面
     * @param {string} type - 日志类型
     * @param {string} message - 日志消息
     * @param {string} category - 日志分类 ('sent' 或 'received')
     */
    addLog(type, message, category) {
        const timestamp = new Date().toLocaleTimeString();
        const logItem = document.createElement('div');
        logItem.className = `data-item ${category}`;
        logItem.innerHTML = `
            <div class="timestamp">[${timestamp}] ${type}</div>
            <div class="data-text">${this.escapeHtml(message)}</div>
        `;

        // 根据分类添加到对应区域
        if (category === 'sent') {
            this.sentDataDiv.appendChild(logItem);
            this.sentDataDiv.scrollTop = this.sentDataDiv.scrollHeight; // 滚动到底部
        } else {
            this.receivedDataDiv.appendChild(logItem);
            this.receivedDataDiv.scrollTop = this.receivedDataDiv.scrollHeight; // 滚动到底部
        }
    }

    /**
     * 清空所有数据显示区域
     */
    clearData() {
        this.receivedDataDiv.innerHTML = '';
        this.sentDataDiv.innerHTML = '';
    }

    /**
     * 更新连接状态和UI
     * @param {boolean} connected - 是否已连接
     */
    updateConnectionStatus(connected) {
        if (connected) {
            // 连接状态
            this.statusDiv.textContent = this.t('statusConnected') || '状态：已连接';
            this.statusDiv.className = 'status connected';
            this.connectBtn.disabled = true;
            this.disconnectBtn.disabled = false;
            this.sendBtn.disabled = false;

            // 禁用串口配置选项（连接时不可修改）
            this.baudRateSelect.disabled = true;
            this.dataBitsSelect.disabled = true;
            this.stopBitsSelect.disabled = true;
            this.paritySelect.disabled = true;
        } else {
            // 断开状态
            this.statusDiv.textContent = this.t('statusDisconnected') || '状态：未连接';
            this.statusDiv.className = 'status disconnected';
            this.connectBtn.disabled = false;
            this.disconnectBtn.disabled = true;
            this.sendBtn.disabled = true;

            // 启用串口配置选项
            this.baudRateSelect.disabled = false;
            this.dataBitsSelect.disabled = false;
            this.stopBitsSelect.disabled = false;
            this.paritySelect.disabled = false;
        }
    }

    /**
     * HTML转义，防止XSS攻击
     * @param {string} text - 需要转义的文本
     * @returns {string} 转义后的HTML
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ========== 快捷发送相关方法 ==========

    /**
     * 从localStorage加载快捷发送数据
     */
    loadQuickSendData() {
        try {
            const saved = localStorage.getItem('quickSendData');
            if (saved) {
                this.quickSendData = JSON.parse(saved);
            } else {
                // 设置默认的快捷发送数据
                this.quickSendData = [
                    { name: 'AT', data: 'AT', isHex: false },
                    { name: 'AT+GMR', data: 'AT+GMR', isHex: false },
                    { name: (this.t && this.t('quickSendNewCmd')) || 'Hello', data: 'Hello World', isHex: false }
                ];
                this.saveQuickSendData();
            }
        } catch (error) {
            console.error('加载快捷发送数据失败:', error);
            this.quickSendData = [];
        }
    }

    /**
     * 保存快捷发送数据到localStorage
     */
    saveQuickSendData() {
        try {
            localStorage.setItem('quickSendData', JSON.stringify(this.quickSendData));
        } catch (error) {
            console.error('保存快捷发送数据失败:', error);
        }
    }

    /**
     * 渲染快捷发送列表到界面
     */
    renderQuickSendList() {
        this.quickSendList.innerHTML = '';

        this.quickSendData.forEach((item, index) => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'quick-send-item';

            // 顶部：数据输入（使用 textarea 提升可视面积）
            const dataInput = document.createElement('textarea');
            dataInput.className = 'quick-send-data-input';
            dataInput.rows = 2;
            dataInput.value = item.data || '';
            dataInput.placeholder = this.t('sendPlaceholder') || '输入要发送的数据...';
            dataInput.addEventListener('blur', () => {
                this.quickSendData[index].data = dataInput.value;
                this.saveQuickSendData();
            });

            // 中部：控制行（HEX 勾选 + 按钮）
            const controlsRow = document.createElement('div');
            controlsRow.className = 'quick-send-controls-row';

            const hexLabel = document.createElement('label');
            hexLabel.className = 'quick-send-hex';
            const hexCheckbox = document.createElement('input');
            hexCheckbox.type = 'checkbox';
            hexCheckbox.checked = item.isHex;
            hexCheckbox.addEventListener('change', () => {
                this.quickSendData[index].isHex = hexCheckbox.checked;
                this.saveQuickSendData();
                this.updateQsHexCookie();
            });
            hexLabel.appendChild(hexCheckbox);
            hexLabel.appendChild(document.createTextNode(' ' + (this.t('quickSendHex') || 'HEX')));

            const sendBtn = document.createElement('button');
            sendBtn.className = 'quick-send-btn';
            sendBtn.textContent = this.t('quickSendSend') || '发送';
            sendBtn.addEventListener('click', () => {
                this.sendQuickData(itemDiv);
            });

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'quick-send-delete';
            deleteBtn.textContent = '×';
            deleteBtn.title = this.t('quickSendDeleteTitle') || '删除此项';
            deleteBtn.addEventListener('click', () => {
                itemDiv.remove();
                this.quickSendData.splice(index, 1);
                this.saveQuickSendData();
                this.updateQsHexCookie();
            });

            controlsRow.appendChild(hexLabel);
            controlsRow.appendChild(sendBtn);
            controlsRow.appendChild(deleteBtn);

            // 底部：备注/注释
            const noteInput = document.createElement('input');
            noteInput.type = 'text';
            noteInput.className = 'quick-send-note';
            noteInput.value = item.name || '';
            noteInput.placeholder = this.t('quickSendNotePh') || '备注/注释';
            noteInput.addEventListener('blur', () => {
                this.quickSendData[index].name = noteInput.value;
                this.saveQuickSendData();
            });

            // 装配单栏布局
            itemDiv.appendChild(dataInput);
            itemDiv.appendChild(controlsRow);
            itemDiv.appendChild(noteInput);

            this.quickSendList.appendChild(itemDiv);
        });
    }

    /**
     * 添加新的快捷发送项
     */
    addQuickSendItem() {
        const data = this.sendInput.value || (this.t('quickSendNewCmd') || '新建命令');
        const isHex = this.hexModeCheckbox.checked;

        this.quickSendData.push({
            name: this.t('quickSendNoteDefault') || '双击修改注释',
            data: data,
            isHex: isHex
        });

        this.saveQuickSendData();
        this.renderQuickSendList();
        this.updateQsHexCookie();
    }

    /**
     * 删除快捷发送项
     * @param {number} index - 要删除的项目索引
     */
    deleteQuickSendItem(index) {
        this.quickSendData.splice(index, 1);
        this.saveQuickSendData();
        this.renderQuickSendList();
        this.updateQsHexCookie();
    }

    /**
     * 更新快捷发送项的名称
     * @param {number} index - 项目索引
     * @param {string} newName - 新名称
     */
    updateQuickSendName(index, newName) {
        if (this.quickSendData[index]) {
            this.quickSendData[index].name = newName;
            this.saveQuickSendData();
        }
    }

    /**
     * 更新快捷发送项的发送模式
     * @param {number} index - 项目索引
     * @param {boolean} isHex - 是否为HEX模式
     */
    updateQuickSendMode(index, isHex) {
        if (this.quickSendData[index]) {
            this.quickSendData[index].isHex = isHex;
            this.saveQuickSendData();
        }
    }

    /**
     * 编辑快捷发送项的数据内容
     * @param {number} index - 项目索引
     * @param {HTMLElement} element - 被编辑的DOM元素
     */
    editQuickSendData(index, element) {
        const item = this.quickSendData[index];
        if (!item) return;

        const originalText = element.textContent;
        element.classList.add('quick-send-data-edit');
        element.contentEditable = true;
        element.focus();

        // 选中所有文本
        const range = document.createRange();
        range.selectNodeContents(element);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);

        // 完成编辑的处理函数
        const finishEdit = () => {
            element.contentEditable = false;
            element.classList.remove('quick-send-data-edit');
            const newData = element.textContent;

            if (newData !== originalText) {
                this.quickSendData[index].data = newData;
                this.saveQuickSendData();
            }
        };

        // 绑定事件：失去焦点时完成编辑
        element.addEventListener('blur', finishEdit, { once: true });
        // 绑定事件：按回车键时完成编辑
        element.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                element.blur();
            }
        }, { once: true });
    }

    /**
     * 发送快捷发送项的数据
     * @param {HTMLElement} itemElement - 快捷发送项的DOM元素
     */
    async sendQuickData(itemElement) {
        console.log('快捷发送被调用');

        if (!this.writer) {
            this.addLog('系统', '串口未连接，无法发送快捷数据', 'received');
            return;
        }

        // 从DOM元素中获取数据（大框=数据，小框=备注）
        const dataInput = itemElement.querySelector('.quick-send-data-input');
        const noteInput = itemElement.querySelector('.quick-send-note');
        const hexCheckbox = itemElement.querySelector('input[type="checkbox"]');

        const data = dataInput ? dataInput.value : '';
        const note = noteInput ? noteInput.value : '快捷发送';
        const isHex = hexCheckbox ? hexCheckbox.checked : false;

        if (!data) {
            this.addLog('系统', '快捷发送数据为空', 'received');
            return;
        }

        const addNewline = this.addNewlineCheckbox.checked;
        const logPrefix = `快捷发送 [${note}]`;

        console.log('准备发送数据:', {
            note: note,
            data: data,
            isHex: isHex,
            addNewline: addNewline
        });

        await this.sendSerialData(data, isHex, addNewline, logPrefix);
    }

    /**
     * 导出快捷发送数据为JSON文件
     */
    exportQuickSendData() {
        try {
            const dataStr = JSON.stringify(this.quickSendData, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            // 创建下载链接并触发下载
            const a = document.createElement('a');
            a.href = url;
            a.download = 'quick-send-data.json';
            a.click();

            // 清理URL对象
            URL.revokeObjectURL(url);
            this.addLog('系统', '快捷发送数据已导出', 'received');
        } catch (error) {
            console.error('导出失败:', error);
            this.addLog('系统', `导出失败: ${error.message}`, 'received');
        }
    }

    /**
     * 从JSON文件导入快捷发送数据
     * @param {Event} event - 文件选择事件
     */
    importQuickSendData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (Array.isArray(data)) {
                    this.quickSendData = data;
                    this.saveQuickSendData();
                    this.renderQuickSendList();
                    this.updateQsHexCookie();
                    this.addLog('系统', '快捷发送数据已导入', 'received');
                } else {
                    throw new Error('无效的JSON格式');
                }
            } catch (error) {
                console.error('导入失败:', error);
                this.addLog('系统', `导入失败: ${error.message}`, 'received');
            }
        };
        reader.readAsText(file);

        // 清空文件输入，允许重复选择同一文件
        event.target.value = '';
    }
}

// ========== 全局变量和初始化 ==========

/**
 * 全局串口调试器实例
 * @type {SerialDebugger}
 */
let serialDebugger;

/**
 * 页面加载完成后初始化应用
 */
document.addEventListener('DOMContentLoaded', () => {
    serialDebugger = new SerialDebugger();
});
