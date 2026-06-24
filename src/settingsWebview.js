const vscode = require('vscode');

let currentPanel = undefined;

function getSettingsWebviewContent(currentColors, currentSettings, syntaxColors) {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Visual Studio 2022 Settings</title>
    <style>
        body {
            font-family: var(--vscode-font-family);
            padding: 20px 40px;
            color: var(--vscode-editor-foreground);
            background-color: var(--vscode-editor-background);
        }
        h1 {
            font-size: 24px;
            font-weight: 400;
            margin-bottom: 24px;
            padding-bottom: 10px;
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        h2 {
            font-size: 16px;
            font-weight: 600;
            margin-top: 32px;
            margin-bottom: 16px;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: var(--vscode-textLink-foreground);
        }
        .setting-group {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
            gap: 20px;
        }
        .setting-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: var(--vscode-editorWidget-background);
            padding: 12px 16px;
            border-radius: 6px;
            border: 1px solid var(--vscode-widget-border, transparent);
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .setting-label {
            display: flex;
            flex-direction: column;
        }
        .setting-title {
            font-size: 14px;
            font-weight: 500;
            margin-bottom: 4px;
        }
        .setting-desc {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
        }
        input[type="color"] {
            -webkit-appearance: none;
            border: 1px solid var(--vscode-panel-border);
            width: 32px;
            height: 32px;
            border-radius: 4px;
            padding: 0;
            cursor: pointer;
            background: none;
        }
        input[type="color"]::-webkit-color-swatch-wrapper {
            padding: 2px;
        }
        input[type="color"]::-webkit-color-swatch {
            border: none;
            border-radius: 2px;
        }
        
        /* Toggle Switch */
        .switch {
            position: relative;
            display: inline-block;
            width: 40px;
            height: 20px;
        }
        .switch input {
            opacity: 0;
            width: 0;
            height: 0;
        }
        .slider {
            position: absolute;
            cursor: pointer;
            top: 0; left: 0; right: 0; bottom: 0;
            background-color: var(--vscode-settings-checkboxBackground);
            border: 1px solid var(--vscode-settings-checkboxBorder);
            transition: .4s;
            border-radius: 20px;
        }
        .slider:before {
            position: absolute;
            content: "";
            height: 14px;
            width: 14px;
            left: 2px;
            bottom: 2px;
            background-color: var(--vscode-settings-checkboxForeground);
            transition: .4s;
            border-radius: 50%;
        }
        input:checked + .slider {
            background-color: var(--vscode-button-background);
            border-color: var(--vscode-button-background);
        }
        input:checked + .slider:before {
            transform: translateX(20px);
            background-color: var(--vscode-button-foreground);
        }
    </style>
</head>
<body>
    <h1>Visual Studio 2022 Customization</h1>

    <h2>Features</h2>
    <div class="setting-group">
        <div class="setting-item">
            <div class="setting-label">
                <span class="setting-title">Product Icon Theme</span>
                <span class="setting-desc">Use VS 2022 icons for Suggest Widget</span>
            </div>
            <label class="switch">
                <input type="checkbox" id="toggle-icons" ${currentSettings.useProductIcons ? 'checked' : ''}>
                <span class="slider"></span>
            </label>
        </div>
        <div class="setting-item">
            <div class="setting-label">
                <span class="setting-title">References Table (Shift+F12)</span>
                <span class="setting-desc">Open VS 2022 style references panel</span>
            </div>
            <label class="switch">
                <input type="checkbox" id="toggle-references" ${currentSettings.enableReferencesTable ? 'checked' : ''}>
                <span class="slider"></span>
            </label>
        </div>
        <div class="setting-item">
            <div class="setting-label">
                <span class="setting-title">Color Theme</span>
                <span class="setting-desc">Enable VS 2022 Dark Color Theme</span>
            </div>
            <label class="switch">
                <input type="checkbox" id="toggle-theme" ${currentSettings.useColorTheme ? 'checked' : ''}>
                <span class="slider"></span>
            </label>
        </div>
    </div>

    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 32px; margin-bottom: 16px;">
        <h2 style="margin: 0;">Theme Colors</h2>
        <button id="reset-colors" style="background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; padding: 6px 12px; cursor: pointer; border-radius: 2px;">Reset</button>
    </div>
    <div class="setting-group">
        ${renderColorPicker('Activity Bar Background', 'activityBar.background', currentColors['activityBar.background'] || '#1E1E1E')}
        ${renderColorPicker('Side Bar Background', 'sideBar.background', currentColors['sideBar.background'] || '#1E1E1E')}
        ${renderColorPicker('Editor Background', 'editor.background', currentColors['editor.background'] || '#1E1E1E')}
        ${renderColorPicker('Panel Background', 'panel.background', currentColors['panel.background'] || '#1E1E1E')}
        ${renderColorPicker('Status Bar Background', 'statusBar.background', currentColors['statusBar.background'] || '#68217A')}
        ${renderColorPicker('Suggest Widget Background', 'editorSuggestWidget.background', currentColors['editorSuggestWidget.background'] || '#1E1E1E')}
        ${renderColorPicker('Suggest Widget Selection', 'editorSuggestWidget.selectedBackground', currentColors['editorSuggestWidget.selectedBackground'] || '#3E3E42')}
        ${renderColorPicker('Active Line Border', 'editor.lineHighlightBorder', currentColors['editor.lineHighlightBorder'] || '#282828')}
        ${renderColorPicker('Indent Guide', 'editorIndentGuide.background', currentColors['editorIndentGuide.background'] || '#404040')}
        ${renderColorPicker('Active Indent Guide', 'editorIndentGuide.activeBackground', currentColors['editorIndentGuide.activeBackground'] || '#707070')}
    </div>

    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 32px; margin-bottom: 16px;">
        <h2 style="margin: 0;">Syntax Colors (Code)</h2>
        <button id="reset-syntax" style="background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; padding: 6px 12px; cursor: pointer; border-radius: 2px;">Reset</button>
    </div>
    <div class="setting-group">
        ${renderSyntaxColorPicker('Methods / Functions', 'semantic', 'method', syntaxColors['method'])}
        ${renderSyntaxColorPicker('Classes', 'semantic', 'class', syntaxColors['class'])}
        ${renderSyntaxColorPicker('Structs', 'semantic', 'struct', syntaxColors['struct'])}
        ${renderSyntaxColorPicker('Interfaces', 'semantic', 'interface', syntaxColors['interface'])}
        ${renderSyntaxColorPicker('Properties', 'semantic', 'property', syntaxColors['property'])}
        ${renderSyntaxColorPicker('Variables / Plain Text', 'textmate', 'variable', syntaxColors['variable'])}
        ${renderSyntaxColorPicker('Keywords (if, switch, etc)', 'textmate', 'keyword', syntaxColors['keyword'])}
    </div>

    <script>
        const vscode = acquireVsCodeApi();

        window.addEventListener('message', event => {
            const message = event.data;
            if (message.type === 'sync') {
                document.querySelectorAll('input[type="color"]:not(.syntax-color)').forEach(input => {
                    const key = input.dataset.key;
                    if (message.colors[key] && input.value.toUpperCase() !== message.colors[key].toUpperCase()) {
                        input.value = message.colors[key];
                    }
                });
                document.querySelectorAll('input.syntax-color').forEach(input => {
                    const key = input.dataset.key;
                    if (message.syntaxColors[key] && input.value.toUpperCase() !== message.syntaxColors[key].toUpperCase()) {
                        input.value = message.syntaxColors[key];
                    }
                });
                const toggleIcons = document.getElementById('toggle-icons');
                if (toggleIcons) toggleIcons.checked = message.settings.useProductIcons;
                const toggleRefs = document.getElementById('toggle-references');
                if (toggleRefs) toggleRefs.checked = message.settings.enableReferencesTable;
                const toggleTheme = document.getElementById('toggle-theme');
                if (toggleTheme) toggleTheme.checked = message.settings.useColorTheme;
            }
        });

        // Handle toggles
        document.getElementById('toggle-icons').addEventListener('change', (e) => {
            vscode.postMessage({ type: 'toggleIconTheme', value: e.target.checked });
        });
        document.getElementById('toggle-references').addEventListener('change', (e) => {
            vscode.postMessage({ type: 'toggleReferencesTable', value: e.target.checked });
        });
        const toggleThemeEl = document.getElementById('toggle-theme');
        if (toggleThemeEl) {
            toggleThemeEl.addEventListener('change', (e) => {
                vscode.postMessage({ type: 'toggleColorTheme', value: e.target.checked });
            });
        }

        // Handle color changes
        document.querySelectorAll('input[type="color"]:not(.syntax-color)').forEach(input => {
            input.addEventListener('input', (e) => {
                const key = e.target.dataset.key;
                const value = e.target.value;
                vscode.postMessage({ type: 'updateColor', key, value });
            });
        });

        // Handle syntax color changes
        document.querySelectorAll('input.syntax-color').forEach(input => {
            input.addEventListener('input', (e) => {
                const syntaxType = e.target.dataset.syntaxtype;
                const key = e.target.dataset.key;
                const value = e.target.value;
                vscode.postMessage({ type: 'updateSyntaxColor', syntaxType, key, value });
            });
        });

        // Handle eyedropper
        document.querySelectorAll('.eyedropper-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                if (!window.EyeDropper) {
                    vscode.postMessage({ type: 'error', message: "Your browser does not support the EyeDropper API" });
                    return;
                }
                const eyeDropper = new EyeDropper();
                try {
                    const result = await eyeDropper.open();
                    const isSyntax = e.currentTarget.hasAttribute('data-syntaxtype');
                    const key = e.currentTarget.dataset.key;
                    let colorInput;
                    if (isSyntax) {
                        const syntaxType = e.currentTarget.dataset.syntaxtype;
                        colorInput = document.querySelector('input.syntax-color[data-key="' + key + '"][data-syntaxtype="' + syntaxType + '"]');
                    } else {
                        colorInput = document.querySelector('input[type="color"][data-key="' + key + '"]:not(.syntax-color)');
                    }
                    if (colorInput) {
                        colorInput.value = result.sRGBHex;
                        if (isSyntax) {
                            vscode.postMessage({ type: 'updateSyntaxColor', syntaxType: colorInput.dataset.syntaxtype, key, value: result.sRGBHex });
                        } else {
                            vscode.postMessage({ type: 'updateColor', key, value: result.sRGBHex });
                        }
                    }
                } catch (err) {
                    // Canceled
                }
            });
        });

        // Handle reset
        document.getElementById('reset-colors').addEventListener('click', () => {
            vscode.postMessage({ type: 'requestResetColors' });
        });
        document.getElementById('reset-syntax').addEventListener('click', () => {
            vscode.postMessage({ type: 'requestResetSyntax' });
        });

    </script>
</body>
</html>
    `;
}

function renderColorPicker(title, key, defaultValue) {
    return `
        <div class="setting-item">
            <div class="setting-label">
                <span class="setting-title">${title}</span>
                <span class="setting-desc">${key}</span>
            </div>
            <div style="display: flex; gap: 8px;">
                <button class="eyedropper-btn" data-key="${key}" style="background: none; border: 1px solid var(--vscode-panel-border); color: var(--vscode-foreground); cursor: pointer; border-radius: 4px; padding: 0 4px;" title="Pick color from anywhere">🖌️</button>
                <input type="color" data-key="${key}" value="${defaultValue}">
            </div>
        </div>
    `;
}

function renderSyntaxColorPicker(title, syntaxType, key, defaultValue) {
    return `
        <div class="setting-item">
            <div class="setting-label">
                <span class="setting-title">${title}</span>
                <span class="setting-desc">${key}</span>
            </div>
            <div style="display: flex; gap: 8px;">
                <button class="eyedropper-btn" data-syntaxtype="${syntaxType}" data-key="${key}" style="background: none; border: 1px solid var(--vscode-panel-border); color: var(--vscode-foreground); cursor: pointer; border-radius: 4px; padding: 0 4px;" title="Pick color from anywhere">🖌️</button>
                <input type="color" class="syntax-color" data-syntaxtype="${syntaxType}" data-key="${key}" value="${defaultValue}">
            </div>
        </div>
    `;
}

function showSettingsWebview(context) {
    if (currentPanel) {
        currentPanel.reveal(vscode.ViewColumn.One);
        return;
    }

    currentPanel = vscode.window.createWebviewPanel(
        'vs2022Settings',
        'Visual Studio 2022 Settings',
        vscode.ViewColumn.One,
        {
            enableScripts: true,
            retainContextWhenHidden: true
        }
    );

    const updateWebview = () => {
        const config = vscode.workspace.getConfiguration();
        const currentColors = config.get('workbench.colorCustomizations') || {};
        
        const semanticColors = config.get('editor.semanticTokenColorCustomizations') || {};
        const vs2022Semantic = semanticColors['[Visual Studio 2022 Dark]'] || { rules: {} };
        const semanticRules = vs2022Semantic.rules || {};

        const tokenColors = config.get('editor.tokenColorCustomizations') || {};
        const vs2022Token = tokenColors['[Visual Studio 2022 Dark]'] || { textMateRules: [] };
        
        const getTmColor = (scope, defaultColor) => {
            if (!vs2022Token.textMateRules) return defaultColor;
            const rule = vs2022Token.textMateRules.find(r => r.scope === scope || (Array.isArray(r.scope) && r.scope.includes(scope)));
            return (rule && rule.settings && rule.settings.foreground) || defaultColor;
        };

        const syntaxColors = {
            'method': semanticRules['method'] || '#DCDCAA',
            'class': semanticRules['class'] || '#4EC9B0',
            'struct': semanticRules['struct'] || '#86C691',
            'interface': semanticRules['interface'] || '#B8D7A3',
            'property': semanticRules['property'] || '#DCDCDC',
            'variable': getTmColor('variable', '#DCDCDC'),
            'keyword': getTmColor('keyword', '#569CD6')
        };

        const currentSettings = {
            useProductIcons: config.get('workbench.productIconTheme') === 'vs2022-product-icons',
            enableReferencesTable: config.get('vs2022Theme.enableReferencesTable', true),
            useColorTheme: config.get('workbench.colorTheme') === 'Visual Studio 2022 Dark'
        };

        currentPanel.webview.html = getSettingsWebviewContent(currentColors, currentSettings, syntaxColors);
    };

    updateWebview();

    currentPanel.webview.onDidReceiveMessage(
        message => {
            const config = vscode.workspace.getConfiguration();
            switch (message.type) {
                case 'updateColor':
                    const colors = config.get('workbench.colorCustomizations') || {};
                    colors[message.key] = message.value.toUpperCase();
                    config.update('workbench.colorCustomizations', colors, vscode.ConfigurationTarget.Global);
                    break;
                case 'updateSyntaxColor': {
                    const type = message.syntaxType;
                    const key = message.key;
                    const value = message.value.toUpperCase();

                    if (type === 'semantic') {
                        const semanticColors = config.get('editor.semanticTokenColorCustomizations') || {};
                        const vs2022Semantic = semanticColors['[Visual Studio 2022 Dark]'] || { rules: {} };
                        vs2022Semantic.rules = vs2022Semantic.rules || {};
                        vs2022Semantic.rules[key] = value;
                        semanticColors['[Visual Studio 2022 Dark]'] = vs2022Semantic;
                        config.update('editor.semanticTokenColorCustomizations', semanticColors, vscode.ConfigurationTarget.Global);
                    } else if (type === 'textmate') {
                        const tokenColors = config.get('editor.tokenColorCustomizations') || {};
                        const vs2022Token = tokenColors['[Visual Studio 2022 Dark]'] || { textMateRules: [] };
                        vs2022Token.textMateRules = vs2022Token.textMateRules || [];
                        let rule = vs2022Token.textMateRules.find(r => r.scope === key || (Array.isArray(r.scope) && r.scope.includes(key)));
                        if (rule) {
                            rule.settings = rule.settings || {};
                            rule.settings.foreground = value;
                        } else {
                            vs2022Token.textMateRules.push({
                                scope: key,
                                settings: { foreground: value }
                            });
                        }
                        tokenColors['[Visual Studio 2022 Dark]'] = vs2022Token;
                        config.update('editor.tokenColorCustomizations', tokenColors, vscode.ConfigurationTarget.Global);
                    }
                    break;
                }
                case 'toggleIconTheme':
                    const themeId = message.value ? 'vs2022-product-icons' : 'Default';
                    config.update('workbench.productIconTheme', themeId, vscode.ConfigurationTarget.Global);
                    break;
                case 'toggleReferencesTable':
                    config.update('vs2022Theme.enableReferencesTable', message.value, vscode.ConfigurationTarget.Global);
                    break;
                case 'toggleColorTheme':
                    const colorThemeId = message.value ? 'Visual Studio 2022 Dark' : 'Default Dark+';
                    config.update('workbench.colorTheme', colorThemeId, vscode.ConfigurationTarget.Global);
                    break;
                case 'requestResetColors':
                    vscode.window.showWarningMessage("Are you sure you want to reset all custom Theme Colors to their default values?", "Reset", "Cancel").then(selection => {
                        if (selection === "Reset") {
                            config.update('workbench.colorCustomizations', undefined, vscode.ConfigurationTarget.Global);
                        }
                    });
                    break;
                case 'requestResetSyntax':
                    vscode.window.showWarningMessage("Are you sure you want to reset all custom Syntax Colors to their default values?", "Reset", "Cancel").then(selection => {
                        if (selection === "Reset") {
                            const semanticColors = config.get('editor.semanticTokenColorCustomizations') || {};
                            delete semanticColors['[Visual Studio 2022 Dark]'];
                            config.update('editor.semanticTokenColorCustomizations', Object.keys(semanticColors).length > 0 ? semanticColors : undefined, vscode.ConfigurationTarget.Global);
                            
                            const tokenColors = config.get('editor.tokenColorCustomizations') || {};
                            delete tokenColors['[Visual Studio 2022 Dark]'];
                            config.update('editor.tokenColorCustomizations', Object.keys(tokenColors).length > 0 ? tokenColors : undefined, vscode.ConfigurationTarget.Global);
                        }
                    });
                    break;
                case 'error':
                    vscode.window.showErrorMessage(message.message);
                    break;
            }
        },
        undefined,
        context.subscriptions
    );

    currentPanel.onDidDispose(
        () => {
            currentPanel = undefined;
        },
        null,
        context.subscriptions
    );
    
    // Listen for config changes to update UI if changed externally
    vscode.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration('workbench.colorCustomizations') || 
            e.affectsConfiguration('workbench.productIconTheme') ||
            e.affectsConfiguration('vs2022Theme.enableReferencesTable') ||
            e.affectsConfiguration('workbench.colorTheme') ||
            e.affectsConfiguration('editor.semanticTokenColorCustomizations') ||
            e.affectsConfiguration('editor.tokenColorCustomizations')) {
            if (currentPanel) {
                const config = vscode.workspace.getConfiguration();
                
                const semanticColors = config.get('editor.semanticTokenColorCustomizations') || {};
                const vs2022Semantic = semanticColors['[Visual Studio 2022 Dark]'] || { rules: {} };
                const semanticRules = vs2022Semantic.rules || {};

                const tokenColors = config.get('editor.tokenColorCustomizations') || {};
                const vs2022Token = tokenColors['[Visual Studio 2022 Dark]'] || { textMateRules: [] };
                const getTmColor = (scope, defaultColor) => {
                    if (!vs2022Token.textMateRules) return defaultColor;
                    const rule = vs2022Token.textMateRules.find(r => r.scope === scope || (Array.isArray(r.scope) && r.scope.includes(scope)));
                    return (rule && rule.settings && rule.settings.foreground) || defaultColor;
                };

                const syntaxColors = {
                    'method': semanticRules['method'] || '#DCDCAA',
                    'class': semanticRules['class'] || '#4EC9B0',
                    'struct': semanticRules['struct'] || '#86C691',
                    'interface': semanticRules['interface'] || '#B8D7A3',
                    'property': semanticRules['property'] || '#DCDCDC',
                    'variable': getTmColor('variable', '#DCDCDC'),
                    'keyword': getTmColor('keyword', '#569CD6')
                };

                currentPanel.webview.postMessage({
                    type: 'sync',
                    colors: config.get('workbench.colorCustomizations') || {},
                    syntaxColors: syntaxColors,
                    settings: {
                        useProductIcons: config.get('workbench.productIconTheme') === 'vs2022-product-icons',
                        enableReferencesTable: config.get('vs2022Theme.enableReferencesTable', true),
                        useColorTheme: config.get('workbench.colorTheme') === 'Visual Studio 2022 Dark'
                    }
                });
            }
        }
    }, null, context.subscriptions);
}

module.exports = {
    showSettingsWebview
};
