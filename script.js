/*!
 * MD Preview - Markdownリアルタイムプレビューア
 * V1 - Vanilla JavaScript (フレームワーク不使用)
 * すべてブラウザ内で完結、外部依存なし
 */

(function () {
    'use strict';

    /* ================================================================
     * DOM 参照
     * ================================================================ */
    const els = {};

    function cacheElements() {
        els.input = document.getElementById('markdown-input');
        els.preview = document.getElementById('preview-output');
        els.themeToggle = document.getElementById('theme-toggle');
        els.importBtn = document.getElementById('import-btn');
        els.exportBtn = document.getElementById('export-btn');
        els.clearBtn = document.getElementById('clear-btn');
        els.fontDecrease = document.getElementById('font-decrease');
        els.fontIncrease = document.getElementById('font-increase');
        els.fontSizeDisplay = document.getElementById('font-size-display');
        els.fileInput = document.getElementById('file-input');

        // Validate required elements
        if (!els.input || !els.preview) {
            console.error('[MD-Preview] 必須DOM要素が見つかりません');
            return false;
        }
        return true;
    }

    /* ================================================================
     * 状態管理
     * ================================================================ */
    const state = {
        theme: 'light',       // 'light' | 'dark'
        fontSize: 16,         // 10-30
        debounceTimer: null
    };

    /** localStorage から設定を復元 */
    function loadSettings() {
        try {
            const savedTheme = localStorage.getItem('mdp_theme');
            if (savedTheme === 'dark' || savedTheme === 'light') {
                state.theme = savedTheme;
            }
            const savedFontSize = parseInt(localStorage.getItem('mdp_fontSize'), 10);
            if (savedFontSize >= 10 && savedFontSize <= 30) {
                state.fontSize = savedFontSize;
            }
        } catch (e) {
            // localStorage が使えない環境ではデフォルト値を使用
        }
    }

    function saveTheme() {
        try { localStorage.setItem('mdp_theme', state.theme); } catch (_) {}
    }

    function saveFontSize() {
        try { localStorage.setItem('mdp_fontSize', String(state.fontSize)); } catch (_) {}
    }

    /* ================================================================
     * テーマ
     * ================================================================ */
    function applyTheme() {
        const isDark = state.theme === 'dark';
        document.body.className = isDark ? 'dark-theme' : 'light-theme';

        if (els.themeToggle) {
            els.themeToggle.innerHTML = isDark
                ? '<span class="theme-icon">☀️</span><span class="theme-label">ライトモード</span>'
                : '<span class="theme-icon">🌙</span><span class="theme-label">ダークモード</span>';
        }
    }

    function toggleTheme() {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme();
        saveTheme();
    }

    /* ================================================================
     * フォントサイズ
     * ================================================================ */
    function applyFontSize() {
        document.documentElement.style.setProperty('--editor-font-size', state.fontSize + 'px');
        document.documentElement.style.setProperty('--preview-font-size', state.fontSize + 'px');
        if (els.fontSizeDisplay) {
            els.fontSizeDisplay.textContent = state.fontSize + 'px';
        }
    }

    function changeFontSize(delta) {
        state.fontSize = Math.max(10, Math.min(30, state.fontSize + delta));
        applyFontSize();
        saveFontSize();
    }

    /* ================================================================
     * Markdown → HTML 変換（純正規表現パーサー、外部依存ゼロ）
     * ================================================================ */
    function escapeHtml(str) {
        const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return str.replace(/[&<>"']/g, function (m) { return map[m]; });
    }

    function markdownToHtml(md) {
        if (!md || typeof md !== 'string') return '<p>ここにプレビューが表示されます…</p>';

        var html = md;

        // バックスラッシュエスケープを解除（\n → 改行）
        html = html.replace(/\\n/g, '\n');

        // コードブロック（先に処理して中のマークダウン変換を防止）
        var codeBlocks = [];
        html = html.replace(/```([\s\S]*?)```/g, function (_, code) {
            codeBlocks.push('<pre><code>' + escapeHtml(code.trim()) + '</code></pre>');
            return '\x00CODEBLOCK' + (codeBlocks.length - 1) + '\x00';
        });

        // インラインコード
        html = html.replace(/`([^`]+)`/g, function (_, code) {
            return '<code>' + escapeHtml(code) + '</code>';
        });

        // HTMLエンティティ（コード以外のテキスト）
        html = html.replace(/&(?!amp;|lt;|gt;|quot;|#\d+;)/g, '&amp;');
        html = html.replace(/<(?!\/?(?:h[1-6]|p|ul|ol|li|pre|code|blockquote|strong|em|del|a|img|br|hr|table|thead|tbody|tr|th|td|input)\b)/g, '&lt;');

        // 水平線
        html = html.replace(/^(?:[-*_]){3,}\s*$/gm, '<hr>');

        // 見出し
        html = html.replace(/^######\s+(.+)$/gm, '<h6>$1</h6>');
        html = html.replace(/^#####\s+(.+)$/gm, '<h5>$1</h5>');
        html = html.replace(/^####\s+(.+)$/gm, '<h4>$1</h4>');
        html = html.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>');
        html = html.replace(/^##\s+(.+)$/gm, '<h2>$1</h2>');
        html = html.replace(/^#\s+(.+)$/gm, '<h1>$1</h1>');

        // 取り消し線
        html = html.replace(/~~(.+?)~~/g, '<del>$1</del>');

        // 太字と斜体（入れ子対応：***bold italic***）
        html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
        html = html.replace(/___(.+?)___/g, '<strong><em>$1</em></strong>');
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/__(.+?)__/g, '<strong>$1</strong>');
        html = html.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');
        html = html.replace(/(?<!_)_(?!_)(.+?)(?<!_)_(?!_)/g, '<em>$1</em>');

        // 画像
        html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');

        // リンク
        html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

        // 引用
        html = html.replace(/^&gt;\s+(.+)$/gm, '<blockquote>$1</blockquote>');

        // タスクリスト
        html = html.replace(/^[\-\*]\s+\[x\]\s+(.+)$/gmi, '<li><input type="checkbox" checked disabled> $1</li>');
        html = html.replace(/^[\-\*]\s+\[ \]\s+(.+)$/gmi, '<li><input type="checkbox" disabled> $1</li>');

        // 箇条書き（- または *）
        html = html.replace(/^[\-\*]\s+(.+)$/gm, '<li>$1</li>');

        // 番号付きリスト
        html = html.replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>');

        // li を ul/ol でラップ
        html = html.replace(/((?:<li>.*?<\/li>\s*)+)/g, function (match) {
            // タスクリストか番号付きかを判定（簡易的）
            if (/<input type="checkbox"/.test(match)) {
                return '<ul class="task-list">' + match + '</ul>';
            }
            // 番号付きリストの判定（liの直前の行を見るのは困難なので ul で統一）
            return '<ul>' + match + '</ul>';
        });

        // コードブロック復元
        html = html.replace(/\x00CODEBLOCK(\d+)\x00/g, function (_, idx) {
            return codeBlocks[parseInt(idx, 10)] || '';
        });

        // 空の ul/ol 削除
        html = html.replace(/<ul>\s*<\/ul>/g, '');
        html = html.replace(/<ol>\s*<\/ol>/g, '');

        // 段落（コードブロック・見出し・リスト・水平線・引用・画像・テーブル・pre の外側）
        var blockTags = 'h[1-6]|p|ul|ol|li|pre|blockquote|hr|table|thead|tbody|tr|th|td|div|img|input';
        var blockPattern = new RegExp('^(' + blockTags + ')\\b', 'i');

        var lines = html.split('\n');
        var inParagraph = false;
        var result = [];

        for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (!line) {
                if (inParagraph) {
                    result.push('</p>');
                    inParagraph = false;
                }
                continue;
            }

            // ブロック要素で始まる行
            if (/^<(h[1-6]|ul|ol|li|pre|blockquote|hr|table|thead|tbody|tr|th|td|img|input|div)/i.test(line)) {
                if (inParagraph) {
                    result.push('</p>');
                    inParagraph = false;
                }
                result.push(line);
                continue;
            }

            // 通常のテキスト → 段落
            if (!inParagraph) {
                result.push('<p>' + line);
                inParagraph = true;
            } else {
                result.push('<br>' + line);
            }
        }
        if (inParagraph) {
            result.push('</p>');
        }

        html = result.join('\n');

        // 簡易テーブル: | col1 | col2 |
        html = html.replace(/\|(.+)\|/g, function (match, content) {
            var cells = content.split('|').map(function (c) { return c.trim(); });
            // 区切り行（|---|---|）はスキップ
            if (cells.length > 0 && /^[-:\s]+$/.test(cells[0])) return match;
            var td = '';
            for (var j = 0; j < cells.length; j++) {
                td += '<td>' + cells[j] + '</td>';
            }
            return '<tr>' + td + '</tr>';
        });

        return html;
    }

    /* ================================================================
     * プレビュー更新（デバウンス付き）
     * ================================================================ */
    function updatePreview() {
        if (!els.input || !els.preview) return;

        try {
            var mdText = els.input.value;
            var html = markdownToHtml(mdText);

            // 空のときはプレースホルダ
            if (!mdText.trim()) {
                els.preview.innerHTML = '<p>ここにプレビューが表示されます…</p>';
                return;
            }

            els.preview.innerHTML = html;

            // リンクを新しいタブで開く
            var links = els.preview.querySelectorAll('a[href]');
            for (var i = 0; i < links.length; i++) {
                if (!links[i].getAttribute('target')) {
                    links[i].setAttribute('target', '_blank');
                    links[i].setAttribute('rel', 'noopener');
                }
            }
        } catch (err) {
            console.error('[MD-Preview] プレビュー更新エラー:', err);
            els.preview.innerHTML = '<p style="color: #ef4444;">⚠ プレビュー生成中にエラーが発生しました</p>';
        }
    }

    function debouncedUpdate() {
        if (state.debounceTimer) clearTimeout(state.debounceTimer);
        state.debounceTimer = setTimeout(updatePreview, 150);
    }

    /* ================================================================
     * インポート / エクスポート
     * ================================================================ */
    function importFile() {
        if (!els.fileInput) return;
        // file input をリセット（同一ファイル選択を検知するため）
        els.fileInput.value = '';
        els.fileInput.click();
    }

    function handleFileSelected(event) {
        var file = event.target.files && event.target.files[0];
        if (!file || !els.input) return;

        var reader = new FileReader();
        reader.onload = function (e) {
            try {
                els.input.value = e.target.result;
                updatePreview();
            } catch (err) {
                console.error('[MD-Preview] ファイル読み込みエラー:', err);
            }
        };
        reader.onerror = function () {
            console.error('[MD-Preview] ファイル読み込み失敗');
        };
        reader.readAsText(file, 'UTF-8');
    }

    function exportFile() {
        if (!els.input) return;
        var text = els.input.value;
        if (!text.trim()) {
            // 空ならサンプル書き出し
            text = '# Hello World\n\nMarkdown ファイルです。';
        }

        try {
            var blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
            var url = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = url;
            a.download = 'preview.md';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        } catch (err) {
            console.error('[MD-Preview] エクスポートエラー:', err);
        }
    }

    function clearContent() {
        if (!els.input) return;
        els.input.value = '';
        updatePreview();
        els.input.focus();
    }

    /* ================================================================
     * キーボードショートカット
     * ================================================================ */
    function handleKeyboard(e) {
        // Ctrl+S でエクスポート
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            exportFile();
        }
    }

    /* ================================================================
     * エラーハンドリング（グローバルエラーのキャッチ）
     * ================================================================ */
    function setupGlobalErrorHandler() {
        window.addEventListener('error', function (e) {
            console.error('[MD-Preview] 未キャッチエラー:', e.message);
            // プレビュー領域が安全な状態ならエラー表示
            if (els.preview) {
                els.preview.innerHTML = '<p style="color: #ef4444;">⚠ 予期しないエラーが発生しました。ページを再読み込みしてください。</p>';
            }
            return false;
        });
    }

    /* ================================================================
     * 初期化
     * ================================================================ */
    function init() {
        if (!cacheElements()) return;

        loadSettings();
        applyTheme();
        applyFontSize();

        // 初回プレビュー
        updatePreview();

        // イベント登録
        els.input.addEventListener('input', debouncedUpdate);

        if (els.themeToggle) {
            els.themeToggle.addEventListener('click', toggleTheme);
        }

        if (els.importBtn) {
            els.importBtn.addEventListener('click', importFile);
        }

        if (els.exportBtn) {
            els.exportBtn.addEventListener('click', exportFile);
        }

        if (els.clearBtn) {
            els.clearBtn.addEventListener('click', clearContent);
        }

        if (els.fontDecrease) {
            els.fontDecrease.addEventListener('click', function () { changeFontSize(-2); });
        }

        if (els.fontIncrease) {
            els.fontIncrease.addEventListener('click', function () { changeFontSize(2); });
        }

        if (els.fileInput) {
            els.fileInput.addEventListener('change', handleFileSelected);
        }

        // キーボードショートカット
        document.addEventListener('keydown', handleKeyboard);

        // グローバルエラーハンドリング
        setupGlobalErrorHandler();

        console.log('[MD-Preview] 初期化完了');
    }

    // DOMContentLoaded または即時実行
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();