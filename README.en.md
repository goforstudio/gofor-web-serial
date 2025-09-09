# Gofor Web Serial

A clean and modern serial-port debugger built on the Web Serial API. Purely static frontend, no backend required. It supports text/HEX send & receive, checksum injection, quick-send list, import/export, i18n, and a small toolbox.

- Live demo: https://serial.gofor.ltd
- GitHub: https://github.com/goforstudio/gofor-web-serial
- Gitea: http://gitea.gofor.ltd/GoforStudio/gofor-web-serial

## Features

- Serial connection: pick a port, set baud/data bits/stop bits/parity, DTR/RTS control
- Receive view: text/HEX toggle; buffered HEX aggregation (reduces fragmentation); timestamps; clear and save logs
- Send: text/HEX; optional auto newline; optional interval sending
- Checksum injection: None / Modbus CRC16 / ADD8; append at end or insert after Nth byte; applies to both normal and quick send
- Quick send: add/edit/delete items (double-click to edit name/note), per-item HEX toggle; JSON import/export
- Toolbox: base converter (bin/dec/hex) with nicely spaced hex
- I18n: zh/en runtime switch
- UI: Diegetic theme, local font optimization, subtle scrollbars, sharp corners, unified control sizes
- Meta: version from `version` file; MIT license; local Tabler icons sprite

## Quick start

Web Serial requires a secure context (HTTPS or `http://localhost`). Use a modern browser with Web Serial support (Chrome/Edge 89+ recommended).

- Try the live demo: https://serial.gofor.ltd
- Local preview: serve the project root via any static server (e.g. VS Code Live Server / Nginx / Node/Python simple servers). Then click "Connect serial..." and grant port access in the browser prompt.

> Opening via `file://` is not considered secure and may block serial access.

## Usage tips

- Receive: choose text/hex; clear or save logs as needed.
- Send: enter data; toggle HEX/auto-newline/interval as needed; checksum is auto-appended if enabled.
- Checksums:
  - ADD8: sum of all bytes, low 8 bits (1 byte)
  - Modbus CRC16: polynomial 0xA001, little-endian 2 bytes (low byte first)
  - Position: append at end or insert after Nth byte
- Quick send: right sidebar items (big field=data, small=note), per-item HEX toggle, double-click edit, JSON import/export
- Toolbox: basic base conversions with readable spaced HEX
- Persistence: options and quick-send list are saved locally (cookies/localStorage)

### Quick-send JSON format

```json
[
  { "name": "Read Version", "data": "010300000001", "hex": true, "note": "example" },
  { "name": "Heartbeat", "data": "Hello", "hex": false }
]
```

## Browser support

- Recommended: Chrome / Edge 89+
- Not supported (as of writing): Safari, Firefox

## Deployment

- Pure static site; deploy these files/directories over HTTPS:
  - `index.html`, `style.css`, `app.js`
  - `icons/` (SVG sprite), `version`, `LICENSE`
- All paths are relative, suitable for subpath hosting. Ensure correct SVG MIME type.

## Troubleshooting

- No ports listed:
  - Check HTTPS/localhost and browser version; re-authorize via "Connect serial..."
- Cannot open port:
  - Port in use by another program; close it and retry; confirm driver installation
- Garbled data or wrong length:
  - Check encoding/newline/hex mode; verify baud/params
- Slight delay in HEX view:
  - Receiver buffers briefly to aggregate fragments for readability

## Development

- No build step; edit `index.html` / `style.css` / `app.js`
- Version lives in the root `version` file; update manually for releases

> Optional local preview commands (for reference only):
>
> - Node: `npx http-server . -p 8080` or `npx serve .`
> - Python: `python -m http.server 8080`

## License & Credits

- License: MIT (see `LICENSE`)
- Icons: Tabler Icons (MIT)
- Background & logo: hosted on external CDN (see page notes for credit)

---

Issues and PRs are welcome on both GitHub and Gitea.
