// ==UserScript==
// @name         Paper Shortcut Navigator (Cmd+U: PDF/Abs, Cmd+H: Ar5iv, Cmd+Shift+H: Unpacked HTML)
// @namespace    http://tampermonkey.net/
// @version      5.0
// @description  Cmd+H: Ar5iv, Cmd+Shift+H: Official HTML (Auto-Unpacked & Beautified), Cmd+U: PDF/Abstract.
// @author       You
// @match        https://www.alphaxiv.org/abs/*
// @match        https://www.alphaxiv.org/pdf/*
// @match        https://arxiv.org/*
// @match        https://www.arxiv.org/*
// @match        https://ar5iv.labs.arxiv.org/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=arxiv.org
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // ==========================================
    // 配置：美化后的 CSS 样式
    // ==========================================
    const READER_CSS = `
        body {
            font-family: "Georgia", "Cambria", "Times New Roman", serif !important;
            line-height: 1.65 !important;
            color: #222 !important;
            max-width: 860px !important;
            margin: 0 auto !important;
            padding: 40px 20px !important;
            background-color: #fdfdfd !important;
            text-align: justify;
        }
        /* 隐藏掉没清理干净的导航栏 /
        .ltx_page_navbar, .ltx_page_footer, .ltx_page_header, .header-breadcrumbs {
            display: none !important;
        }
        / 标题优化 /
        h1, h2, h3, h4 {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif !important;
            color: #111 !important;
            margin-top: 1.8em !important;
            line-height: 1.3 !important;
        }
        .ltx_title_document {
            text-align: center !important;
            font-size: 2.2em !important;
            font-weight: 700 !important;
            margin-bottom: 20px !important;
        }
        / 作者信息 /
        .ltx_authors {
            text-align: center !important;
            margin-bottom: 40px !important;
            color: #444 !important;
            font-style: italic !important;
        }
        .ltx_personname { font-weight: bold !important; }
        .ltx_tag_role { display: none !important; } / 隐藏 'Author' 这种标签 */

        /* 摘要框 */
        .ltx_abstract {
            background: #f7f9fa !important;
            margin: 0 20px 40px 20px !important;
            padding: 25px !important;
            border-radius: 8px !important;
            border-left: 4px solid #444 !important;
            font-size: 0.95em !important;
        }
        .ltx_title_abstract {
            font-weight: bold !important;
            text-transform: uppercase !important;
            font-size: 0.85em !important;
            letter-spacing: 1px !important;
            display: block !important;
            margin-bottom: 10px !important;
            text-align: center !important;
        }

        /* 图片与公式 */
        figure, .ltx_figure {
            margin: 30px 0 !important;
            text-align: center !important;
            background: #fff !important;
            padding: 10px !important;
        }
        img { max-width: 100% !important; height: auto !important; border-radius: 4px; }
        .ltx_equation { overflow-x: auto !important; margin: 20px 0 !important; }

        /* 链接 */
        a { color: #0066cc !important; text-decoration: none !important; border-bottom: 1px dotted #0066cc; }
        a:hover { border-bottom: 1px solid #0066cc; }

        /* 浮动操作按钮 */
        #psn-reader-toggle {
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 99999;
            background: #333;
            color: white;
            padding: 10px 15px;
            border-radius: 30px;
            font-family: sans-serif;
            font-size: 12px;
            cursor: pointer;
            box-shadow: 0 4px 10px rgba(0,0,0,0.2);
            opacity: 0.8;
            transition: opacity 0.3s;
        }
        #psn-reader-toggle:hover { opacity: 1; }
    `;

    // ==========================================
    // 模块 1: Ar5iv 强制亮色模式
    // ==========================================
    if (window.location.hostname.includes('ar5iv')) {
        try { localStorage.setItem("ar5iv_theme", "light"); } catch (e) {}
        if (document.documentElement) document.documentElement.setAttribute("data-theme", "light");

        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === "attributes" && mutation.attributeName === "data-theme") {
                    if (document.documentElement.getAttribute("data-theme") !== "light") {
                        document.documentElement.setAttribute("data-theme", "light");
                    }
                }
            });
        });
        if (document.documentElement) observer.observe(document.documentElement, { attributes: true });
    }

    // ==========================================
    // 模块 2: ArXiv HTML 自动美化 (解包)
    // ==========================================
    const isOfficialHtml = window.location.hostname.includes('arxiv.org') && window.location.pathname.includes('/html/');

    if (isOfficialHtml) {
        // 等待 DOM 加载，然后执行美化
        document.addEventListener('DOMContentLoaded', () => {
            unpackAndBeautify();
        });
    }

    function unpackAndBeautify() {
        // 1. 寻找核心内容 (兼容不同的 LaTeXML 版本结构)
        const content = document.querySelector('.ltx_page_main') || document.querySelector('article');

        if (!content) return; // 如果找不到内容，不做任何操作，保持原样

        // 2. 创建一个新的容器，只放入核心内容
        const cleanContainer = document.createElement('div');
        cleanContainer.id = 'psn-clean-container';

        // 3. 将核心内容移动到新容器 (这会从原 DOM 树中移除它们)
        // 这样可以彻底摆脱原页面的 grid 布局和侧边栏干扰
        cleanContainer.appendChild(content);

        // 4. 清空 Body，只留下新容器
        // 注意：我们不完全清空 document.documentElement，保留 head 里的 MathJax 脚本和引用
        document.body.innerHTML = '';
        document.body.appendChild(cleanContainer);

        // 5. 注入美化 CSS
        const style = document.createElement('style');
        style.id = 'psn-reader-style';
        style.textContent = READER_CSS;
        document.head.appendChild(style);

        // 6. 添加一个按钮用于恢复/跳转
        addFloatingButton();
    }

    function addFloatingButton() {
        const btn = document.createElement('div');
        btn.id = 'psn-reader-toggle';
        btn.innerHTML = '✨ Reader Mode | <b>R</b>eload Original';

        btn.onclick = () => {
            // 简单的恢复方式：刷新页面
            // 为了防止刷新后又自动美化，我们可以加个 flag，但在 Tampermonkey 里最简单的是让用户点这跳转 PDF 或刷新
            if (confirm("Reload original page layout?")) {
                window.location.reload();
            }
        };
        document.body.appendChild(btn);
    }

    // ==========================================
    // 模块 3: 快捷键监听
    // ==========================================
    document.addEventListener('keydown', function(e) {
        const isModifierPressed = e.metaKey || e.ctrlKey;
        if (!isModifierPressed) return;

        // --- Cmd + U: PDF <-> Abstract ---
        if (e.key === 'u' || e.key === 'U') {
            e.preventDefault();
            e.stopPropagation();
            handleCmdU();
        }

        // --- Cmd + H: HTML 跳转逻辑 ---
        if (e.key === 'h' || e.key === 'H') {
            e.preventDefault();
            e.stopPropagation();

            if (e.shiftKey) {
                // Cmd + Shift + H -> 官方 ArXiv HTML (触发上面的美化逻辑)
                handleHtmlJump('official');
            } else {
                // Cmd + H -> Ar5iv
                handleHtmlJump('ar5iv');
            }
        }
    });

    // ==========================================
    // 跳转逻辑
    // ==========================================

    function handleCmdU() {
        const currentId = getArxivId();
        if (!currentId) return;

        const path = window.location.pathname;
        if (path.includes('/pdf/')) {
            showToast("Going to Abstract...");
            window.location.href = https://arxiv.org/abs/${currentId};
        } else {
            showToast("Going to PDF...");
            window.location.href = https://arxiv.org/pdf/${currentId};
        }
    }

    function handleHtmlJump(targetType) {
        const currentId = getArxivId();
        if (!currentId) return;

        if (targetType === 'ar5iv') {
            showToast("Opening Ar5iv...");
            window.location.href = https://ar5iv.labs.arxiv.org/html/${currentId};
        } else {
            // 如果已经在 HTML 页面，只是刷新一下触发美化（或者什么都不做）
            if (window.location.hostname.includes('arxiv.org') && window.location.pathname.includes('/html/')) {
                 showToast("Already in HTML Mode");
                 // 如果之前没美化成功，这里可以手动调用 unpackAndBeautify()，但通常自动触发
                 unpackAndBeautify();
            } else {
                showToast("Opening Official HTML (Unpacking)...");
                window.location.href = https://arxiv.org/html/${currentId};
            }
        }
    }

    // ==========================================
    // 工具函数
    // ==========================================

    function getArxivId() {
        const path = window.location.pathname;
        const match = path.match(/(\d{4}\.\d{4,5}(v\d+)?)/);
        if (match && match[0]) return match[0];
        const oldMatch = path.match(/([a-z\-]+\/\d{7})/);
        if (oldMatch && oldMatch[0]) return oldMatch[0];
        return null;
    }

    function showToast(text) {
        let toast = document.getElementById('psn-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'psn-toast';
            Object.assign(toast.style, {
                position: 'fixed',
                top: '20px',
                left: '50%',
                transform: 'translateX(-50%)',
                padding: '8px 16px',
                borderRadius: '6px',
                color: '#fff',
                backgroundColor: '#333',
                fontSize: '13px',
                zIndex: '999999',
                transition: 'opacity 0.2s',
                fontFamily: 'sans-serif',
                pointerEvents: 'none'
            });
            document.body.appendChild(toast);
        }
        toast.textContent = text;
        toast.style.opacity = '1';
        toast.style.display = 'block';
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => { toast.style.display = 'none'; }, 200);
        }, 1500);
    }

})();