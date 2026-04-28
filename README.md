# MD Preview

MarkdownをリアルタイムでプレビューできるシンプルなWebアプリです。  
入力エリアにMarkdownを書くと、すぐ横にHTMLレンダリング結果が表示されます。  
**オフラインでも動作**し、設定は不要。プライバシーもすべてブラウザ内で完結します。

## 機能

- **リアルタイムプレビュー** — 入力と同時にHTMLを表示
- **ダークモード / ライトモード**切替
- **ファイルのインポート / エクスポート** (.md / .txt)
- **フォントサイズ調整** (10px〜30px)
- **キーボードショートカット**: `Ctrl+S` / `Cmd+S` でエクスポート
- **モバイルレスポンシブ対応**
- **オフライン対応** (Service Worker)
- 軽量・フレームワーク不使用・外部依存ゼロ

## 使い方

1. `index.html` をブラウザで開く
2. 左のエリアにMarkdownを記入
3. 右のエリアでリアルタイムプレビューを確認
4. ツールバーのボタンで各種操作

### サポートするMarkdown記法

| 要素 | 記法 |
|---|---|
| 見出し | `# H1` 〜 `###### H6` |
| 太字 | `**bold**` または `__bold__` |
| 斜体 | `*italic*` または `_italic_` |
| 太字+斜体 | `***bold italic***` |
| 取り消し線 | `~~text~~` |
| コード(インライン) | `` `code` `` |
| コードブロック | ` ``` ` ... ` ``` ` |
| リンク | `[text](url)` |
| 画像 | `![alt](url)` |
| 箇条書き | `- item` または `* item` |
| 番号付きリスト | `1. item` |
| 引用 | `> quote` |
| 水平線 | `---` / `***` / `___` |
| テーブル | `\| col1 \| col2 \|` |
| タスクリスト | `- [x] done` / `- [ ] todo` |

## 技術スタック

- HTML5
- CSS3 (CSS Variables, Flexbox, レスポンシブデザイン)
- Vanilla JavaScript (IIFEパターン、外部依存ゼロ)
- マークダウン変換: 正規表現ベースのパーサー（独自実装）
- Service Worker: オフライン対応
- localStorage: テーマ・フォントサイズの永続化

## ブラウザ対応

- Chrome 60+
- Firefox 60+
- Safari 12+
- Edge 60+

## ディレクトリ構成

```
md-preview/
├── index.html       # メインHTML
├── style.css        # スタイルシート
├── script.js        # アプリケーションロジック
├── manifest.json    # PWAマニフェスト
├── sw.js            # Service Worker
├── spec.md          # 仕様書
├── test_report.md   # テストレポート
└── README.md        # このファイル
```

## ライセンス

MIT License