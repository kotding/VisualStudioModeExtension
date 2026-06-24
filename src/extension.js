const vscode = require('vscode');

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
    // 1. Khởi tạo và đăng ký WebviewViewProvider cho bảng panel dưới
    const provider = new VS2022ReferencesViewProvider(context.extensionUri, context);
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider('vs2022-references-view', provider, {
            webviewOptions: {
                retainContextWhenHidden: true
            }
        })
    );

    // 2. Đăng ký lệnh tìm kiếm khi bấm Shift+F12
    context.subscriptions.push(
        vscode.commands.registerCommand('vs2022.findReferences', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) return;

            const document = editor.document;
            const position = editor.selection.active;

            // Kích hoạt panel để hiển thị lên
            await vscode.commands.executeCommand('vs2022-references-view.focus');

            // Hiển thị trạng thái đang tìm kiếm
            if (provider.webviewView) {
                provider.webviewView.webview.postMessage({ type: 'loading' });
            }

            try {
                // Gọi API ngầm của VS Code để lấy references
                const locations = await vscode.commands.executeCommand(
                    'vscode.executeReferenceProvider',
                    document.uri,
                    position
                );

                if (locations && provider.webviewView) {
                    const symbolCache = {};

                    const formattedResults = await Promise.all(locations.map(async loc => {
                        const fileUri = loc.uri;
                        const fileName = fileUri.path.split('/').pop();
                        const line = loc.range.start.line + 1;
                        const column = loc.range.start.character + 1;

                        // Đọc dòng code chứa reference
                        const doc = await vscode.workspace.openTextDocument(fileUri);
                        const codeSnippet = doc.lineAt(loc.range.start.line).text.trim();

                        const uriStr = fileUri.toString();
                        if (symbolCache[uriStr] === undefined) {
                            try {
                                symbolCache[uriStr] = await vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', fileUri) || [];
                            } catch(e) {
                                symbolCache[uriStr] = [];
                            }
                        }
                        
                        let type = '';
                        let member = '';
                        let kind = '';

                        const symbols = symbolCache[uriStr];
                        const flatSymbols = [];
                        function flatten(syms) {
                            for (const s of syms) {
                                flatSymbols.push(s);
                                if (s.children) flatten(s.children);
                            }
                        }
                        flatten(symbols);

                        const containing = flatSymbols.filter(s => {
                            const range = s.range || (s.location && s.location.range);
                            return range && range.contains(loc.range.start);
                        });

                        containing.sort((a, b) => {
                            const rA = a.range || a.location.range;
                            const rB = b.range || b.location.range;
                            const sizeA = (rA.end.line - rA.start.line) * 10000 + (rA.end.character - rA.start.character);
                            const sizeB = (rB.end.line - rB.start.line) * 10000 + (rB.end.character - rB.start.character);
                            return sizeB - sizeA; // Largest first
                        });

                        for (const sym of containing) {
                            if (sym.kind === vscode.SymbolKind.Class || sym.kind === vscode.SymbolKind.Interface || sym.kind === vscode.SymbolKind.Struct) {
                                type = sym.name;
                            } else if (sym.kind === vscode.SymbolKind.Method || sym.kind === vscode.SymbolKind.Property || sym.kind === vscode.SymbolKind.Constructor || sym.kind === vscode.SymbolKind.Function || sym.kind === vscode.SymbolKind.Field || sym.kind === vscode.SymbolKind.Event) {
                                member = sym.name;
                                const kinds = ['', 'File', 'Module', 'Namespace', 'Package', 'Class', 'Method', 'Property', 'Field', 'Constructor', 'Enum', 'Interface', 'Function', 'Variable', 'Constant', 'String', 'Number', 'Boolean', 'Array', 'Object', 'Key', 'Null', 'EnumMember', 'Struct', 'Event', 'Operator', 'TypeParameter'];
                                kind = kinds[sym.kind] || '';
                            }
                        }

                        return {
                            file: fileName,
                            path: fileUri.fsPath,
                            line: line,
                            column: column,
                            code: codeSnippet,
                            project: vscode.workspace.name || 'Unknown',
                            type: type,
                            member: member,
                            kind: kind
                        };
                    }));

                    provider.webviewView.webview.postMessage({
                        type: 'results',
                        data: formattedResults
                    });
                }
            } catch (err) {
                console.error(err);
                if (provider.webviewView) {
                    provider.webviewView.webview.postMessage({ type: 'error', message: err.message });
                }
            }
        })
    );

    // 3. Đăng ký lệnh Navigate Back & Forward
    context.subscriptions.push(
        vscode.commands.registerCommand('vs2022.navigateBack', () => {
            vscode.commands.executeCommand('workbench.action.navigateBack');
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('vs2022.navigateForward', () => {
            vscode.commands.executeCommand('workbench.action.navigateForward');
        })
    );

    // 4. Đăng ký lệnh mở Cửa sổ cài đặt
    const { showSettingsWebview } = require('./settingsWebview');
    context.subscriptions.push(
        vscode.commands.registerCommand('vs2022.openSettings', () => {
            showSettingsWebview(context);
        })
    );
}

class VS2022ReferencesViewProvider {
    constructor(extensionUri, context) {
        this._extensionUri = extensionUri;
        this._context = context;
        this.webviewView = undefined;
    }

    resolveWebviewView(webviewView, context, token) {
        this.webviewView = webviewView;
        webviewView.webview.options = {
            enableScripts: true
        };

        // Giao tiếp click từ Webview để mở file trong Editor
        webviewView.webview.onDidReceiveMessage(message => {
            if (message.command === 'openFile') {
                const uri = vscode.Uri.file(message.path);
                vscode.workspace.openTextDocument(uri).then(doc => {
                    vscode.window.showTextDocument(doc).then(editor => {
                        // Nhảy đến đúng dòng và cột
                        const pos = new vscode.Position(message.line - 1, message.column - 1);
                        editor.selection = new vscode.Selection(pos, pos);
                        editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.InCenter);
                    });
                });
            } else if (message.command === 'saveColumnWidths') {
                this._context.globalState.update('vs2022.columnWidths', message.widths);
            }
        });

        const savedWidths = this._context.globalState.get('vs2022.columnWidths') || {};
        webviewView.webview.html = this._getHtmlForWebview(savedWidths);
    }

    _getHtmlForWebview(savedWidths) {
        const getWidth = (col, defaultWidth) => savedWidths[col] || defaultWidth;

        return `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <style>
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        padding: 0;
                        margin: 0;
                        background-color: var(--vscode-editor-background);
                        color: var(--vscode-editor-foreground);
                        user-select: none;
                    }
                    /* Toolbar */
                    .toolbar {
                        background-color: #2D2D30;
                        padding: 4px 8px;
                        border-bottom: 1px solid #3F3F46;
                        display: flex;
                        gap: 10px;
                        font-size: 12px;
                    }
                    /* DataGrid Table */
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        font-size: 12px;
                        table-layout: fixed;
                    }
                    th {
                        background-color: #2D2D30;
                        color: #FFFFFF;
                        text-align: left;
                        padding: 4px 8px;
                        border-right: 1px solid #3F3F46;
                        border-bottom: 1px solid #3F3F46;
                        font-weight: normal;
                        position: sticky;
                        top: 0;
                        cursor: pointer;
                        user-select: none;
                    }
                    th:hover {
                        background-color: #3E3E42;
                    }
                    th.sort-asc::after {
                        content: " ▲";
                        font-size: 10px;
                    }
                    th.sort-desc::after {
                        content: " ▼";
                        font-size: 10px;
                    }
                    .resizer {
                        position: absolute;
                        right: 0;
                        top: 0;
                        bottom: 0;
                        width: 5px;
                        cursor: col-resize;
                        user-select: none;
                        z-index: 1;
                    }
                    .resizer:hover, .resizer.resizing {
                        background-color: #007acc;
                    }
                    td {
                        padding: 3px 8px;
                        border-right: 1px solid #3F3F46;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                        cursor: pointer;
                    }
                    tr:nth-child(even) {
                        background-color: transparent;
                    }
                    tr:nth-child(odd) {
                        background-color: rgba(255, 255, 255, 0.02);
                    }
                    tr:hover {
                        background-color: #3F3F46;
                    }
                    tr.selected {
                        background-color: #3399FF40;
                    }
                    .icon-col { width: 24px; text-align: center; }
                    .code-col { width: \${getWidth('code', '25%')}; color: #DCDCDC; }
                    .proj-col { width: \${getWidth('project', '10%')}; }
                    .member-col { width: \${getWidth('member', '15%')}; color: #DCDCAA; }
                    .type-col { width: \${getWidth('type', '15%')}; color: #4EC9B0; }
                    .kind-col { width: \${getWidth('kind', '8%')}; }
                    .file-col { width: \${getWidth('file', '12%')}; }
                    .line-col { width: \${getWidth('line', '5%')}; text-align: right; }
                    .col-col { width: \${getWidth('column', '5%')}; text-align: right; }
                    
                    /* Loading & Empty state */
                    .message {
                        padding: 20px;
                        text-align: center;
                        font-style: italic;
                        color: #888;
                    }
                </style>
            </head>
            <body>
                <div class="toolbar">
                    <span>Group by: Project then File</span>
                    <span>|</span>
                    <span id="matchCount">0 matches found</span>
                </div>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th class="icon-col"></th>
                                <th class="code-col" data-sort="code" style="width: \${getWidth('code', '25%')}">Code<div class="resizer" data-col="code"></div></th>
                                <th class="proj-col" data-sort="project" style="width: \${getWidth('project', '10%')}">Project<div class="resizer" data-col="project"></div></th>
                                <th class="member-col" data-sort="member" style="width: \${getWidth('member', '15%')}">Containing Member<div class="resizer" data-col="member"></div></th>
                                <th class="type-col" data-sort="type" style="width: \${getWidth('type', '15%')}">Containing Type<div class="resizer" data-col="type"></div></th>
                                <th class="kind-col" data-sort="kind" style="width: \${getWidth('kind', '8%')}">Kind<div class="resizer" data-col="kind"></div></th>
                                <th class="file-col" data-sort="file" style="width: \${getWidth('file', '12%')}">File<div class="resizer" data-col="file"></div></th>
                                <th class="line-col" data-sort="line" style="width: \${getWidth('line', '5%')}">Line<div class="resizer" data-col="line"></div></th>
                                <th class="col-col" data-sort="column" style="width: \${getWidth('column', '5%')}">Col<div class="resizer" data-col="column"></div></th>
                            </tr>
                        </thead>
                        <tbody id="resultsBody">
                            <tr>
                                <td colspan="9" class="message">Press Shift+F12 on a symbol to find references.</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <script>
                    const vscode = acquireVsCodeApi();
                    const tbody = document.getElementById('resultsBody');
                    const matchCount = document.getElementById('matchCount');

                    let currentData = [];
                    let currentSortCol = '';
                    let currentSortAsc = true;

                    function escapeHtml(str) {
                        if (!str) return '';
                        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
                    }

                    function highlightCode(code) {
                        let html = '';
                        const keywords = new Set(['public','private','protected','internal','class','struct','interface','enum','function','var','let','const','static','void','string','int','bool','double','float','long','true','false','null','this','base','using','namespace','get','set','new','typeof','sizeof', 'object', 'dynamic']);
                        const controls = new Set(['return','if','else','switch','case','break','continue','await','async','yield','try','catch','finally','throw', 'for', 'foreach', 'in', 'while', 'do']);
                        
                        const regex = /(".*?"|'.*?')|(\\/\\/.*)|([a-zA-Z_]\\w*)(?=\\s*\\()|\\b([A-Z][a-zA-Z0-9_]*)\\b|\\b([a-zA-Z_]\\w*)\\b|\\b(\\d+(\\.\\d+)?)\\b/g;
                        
                        let lastIndex = 0;
                        let match;
                        while ((match = regex.exec(code)) !== null) {
                            if (match.index > lastIndex) {
                                html += escapeHtml(code.substring(lastIndex, match.index));
                            }
                            lastIndex = regex.lastIndex;
                            
                            if (match[1]) {
                                html += \`<span style="color: #ce9178;">\${escapeHtml(match[1])}</span>\`;
                            } else if (match[2]) {
                                html += \`<span style="color: #6a9955;">\${escapeHtml(match[2])}</span>\`;
                            } else if (match[3]) {
                                html += \`<span style="color: #dcdcaa;">\${escapeHtml(match[3])}</span>\`;
                            } else if (match[4]) {
                                html += \`<span style="color: #4ec9b0;">\${escapeHtml(match[4])}</span>\`;
                            } else if (match[5]) {
                                const word = match[5];
                                if (controls.has(word)) {
                                    html += \`<span style="color: #c586c0;">\${escapeHtml(word)}</span>\`;
                                } else if (keywords.has(word)) {
                                    html += \`<span style="color: #569cd6;">\${escapeHtml(word)}</span>\`;
                                } else {
                                    html += \`<span style="color: #9cdcfe;">\${escapeHtml(word)}</span>\`;
                                }
                            } else if (match[6]) {
                                html += \`<span style="color: #b5cea8;">\${escapeHtml(match[6])}</span>\`;
                            }
                        }
                        
                        if (lastIndex < code.length) {
                            html += escapeHtml(code.substring(lastIndex));
                        }
                        
                        return html;
                    }

                    function renderTable(data) {
                        if (data.length === 0) {
                            tbody.innerHTML = '<tr><td colspan="9" class="message">No references found.</td></tr>';
                            return;
                        }

                        tbody.innerHTML = '';
                        data.forEach((item, index) => {
                            const tr = document.createElement('tr');
                            tr.innerHTML = \`
                                <td class="icon-col"></td>
                                <td class="code-col" title="\${escapeHtml(item.code)}">\${highlightCode(item.code)}</td>
                                <td class="proj-col" title="\${escapeHtml(item.project)}">\${escapeHtml(item.project)}</td>
                                <td class="member-col" title="\${escapeHtml(item.member)}">\${escapeHtml(item.member)}</td>
                                <td class="type-col" title="\${escapeHtml(item.type)}">\${escapeHtml(item.type)}</td>
                                <td class="kind-col">\${escapeHtml(item.kind)}</td>
                                <td class="file-col" title="\${escapeHtml(item.file)}">\${escapeHtml(item.file)}</td>
                                <td class="line-col">\${item.line}</td>
                                <td class="col-col">\${item.column}</td>
                            \`;
                            
                            tr.addEventListener('click', () => {
                                document.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
                                tr.classList.add('selected');
                                
                                vscode.postMessage({
                                    command: 'openFile',
                                    path: item.path,
                                    line: item.line,
                                    column: item.column
                                });
                            });

                            tr.addEventListener('dblclick', () => {
                                vscode.postMessage({
                                    command: 'openFile',
                                    path: item.path,
                                    line: item.line,
                                    column: item.column
                                });
                            });

                            tbody.appendChild(tr);
                        });
                    }

                    function sortData(column) {
                        if (currentSortCol === column) {
                            currentSortAsc = !currentSortAsc;
                        } else {
                            currentSortCol = column;
                            currentSortAsc = true;
                        }

                        currentData.sort((a, b) => {
                            let valA = a[column] || '';
                            let valB = b[column] || '';

                            if (typeof valA === 'string') valA = valA.toLowerCase();
                            if (typeof valB === 'string') valB = valB.toLowerCase();

                            if (valA < valB) return currentSortAsc ? -1 : 1;
                            if (valA > valB) return currentSortAsc ? 1 : -1;
                            return 0;
                        });

                        document.querySelectorAll('th').forEach(th => {
                            th.classList.remove('sort-asc', 'sort-desc');
                            if (th.dataset.sort === column) {
                                th.classList.add(currentSortAsc ? 'sort-asc' : 'sort-desc');
                            }
                        });

                        renderTable(currentData);
                    }

                    document.querySelectorAll('th[data-sort]').forEach(th => {
                        th.addEventListener('click', (e) => {
                            if (e.target.classList.contains('resizer')) return;
                            sortData(th.dataset.sort);
                        });
                    });

                    // Resizer logic
                    let isResizing = false;
                    let currentResizer = null;
                    let startX = 0;
                    let startWidth = 0;

                    document.querySelectorAll('.resizer').forEach(resizer => {
                        resizer.addEventListener('mousedown', (e) => {
                            isResizing = true;
                            currentResizer = resizer;
                            const th = resizer.parentElement;
                            startX = e.pageX;
                            startWidth = th.offsetWidth;
                            resizer.classList.add('resizing');
                            e.preventDefault();
                            e.stopPropagation();
                        });
                    });

                    document.addEventListener('mousemove', (e) => {
                        if (!isResizing) return;
                        const diffX = e.pageX - startX;
                        const newWidth = Math.max(30, startWidth + diffX);
                        const th = currentResizer.parentElement;
                        th.style.width = newWidth + 'px';
                    });

                    document.addEventListener('mouseup', () => {
                        if (isResizing) {
                            isResizing = false;
                            currentResizer.classList.remove('resizing');
                            currentResizer = null;

                            // Save all widths
                            const widths = {};
                            document.querySelectorAll('th[data-sort]').forEach(th => {
                                const col = th.dataset.sort;
                                widths[col] = th.style.width || th.offsetWidth + 'px';
                            });
                            
                            vscode.postMessage({
                                command: 'saveColumnWidths',
                                widths: widths
                            });
                        }
                    });

                    window.addEventListener('message', event => {
                        const message = event.data;

                        if (message.type === 'loading') {
                            matchCount.textContent = 'Searching...';
                            tbody.innerHTML = '<tr><td colspan="9" class="message">Searching references...</td></tr>';
                        } 
                        else if (message.type === 'results') {
                            currentData = message.data;
                            matchCount.textContent = currentData.length + ' matches found';
                            
                            currentSortCol = '';
                            document.querySelectorAll('th').forEach(th => th.classList.remove('sort-asc', 'sort-desc'));

                            renderTable(currentData);
                        }
                        else if (message.type === 'error') {
                            tbody.innerHTML = \`<tr><td colspan="9" class="message" style="color: #F48771;">Error: \${message.message}</td></tr>\`;
                        }
                    });
                </script>
            </body>
            </html>
        `;
    }
}

function deactivate() { }

module.exports = {
    activate,
    deactivate
};
