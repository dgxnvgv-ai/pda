# PDA

Manual Playwright export tools for TikTok Shop product analysis data capture.

## Included

- product analysis export scripts
- local UI server
- static UI assets
- example preset config

## Excluded from git

- `node_modules/`
- `.playwright-profile/`
- `output/`
- local preset JSON files
- generated logs and exports

## Requirements

- Node.js 18+
- npm
- Windows PowerShell

## Setup

```powershell
npm install
Copy-Item .\data\tiktok-product-presets.example.json .\data\tiktok-product-presets.json
```

## Run

```powershell
.\start_tiktok_product_ui.cmd
```

The UI server starts at `http://127.0.0.1:3211`.
