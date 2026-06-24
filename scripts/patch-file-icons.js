const fs = require('fs');
const path = require('path');

const iconsDir = path.join(__dirname, '..', 'icons');

// Properly extracted paths from BlankFile.svg
const blankFilePaths = `
    <g class="cls-1">
      <path class="light-defaultgrey" d="M14,4.5v10l-.5.5H10.414l-1-1H13V5H10V2H3V7.586l-1-1V1.5L2.5,1h8l.354.146,3,3ZM3,14v-.379l-1-1V14.5l.5.5H4.379l-1-1Z" />
      <path class="light-defaultgrey-10" d="M2,12.621,4.379,15H4L2,13ZM13,5,10,2H3V7L2,6v.586L10.414,15H11l-1-1h3Z" />
    </g>
    <path class="light-defaultgrey" d="M6,15l-.354-.146-3.5-3.5L2,11V8l7,7Z" />
`;

const colorMap = {
    '\\.light-yellow\\b': '.light-yellow{fill: #D2A64C; opacity: 1;}',
    '\\.light-yellow-10\\b': '.light-yellow-10{fill: #957335; opacity: 1;}',
    
    // C# (Vibrant Green)
    '\\.light-green\\b': '.light-green{fill: #50B948; opacity: 1;}',
    '\\.light-green-10\\b': '.light-green-10{fill: #276335; opacity: 1;}',
    
    // TS, Python, etc. (Blue)
    '\\.light-blue\\b': '.light-blue{fill: #007ACC; opacity: 1;}',
    '\\.light-blue-10\\b': '.light-blue-10{fill: #24425A; opacity: 1;}',
    
    // C++ (Pink/Magenta)
    '\\.light-red\\b': '.light-red{fill: #B95FA4; opacity: 1;}',
    '\\.light-red-10\\b': '.light-red-10{fill: #59425C; opacity: 1;}',
    
    // JS (Yellow/Gold)
    '\\.light-orange\\b': '.light-orange{fill: #EED048; opacity: 1;}',
    '\\.light-orange-10\\b': '.light-orange-10{fill: #957335; opacity: 1;}',
    
    // Other (Purple)
    '\\.light-purple\\b': '.light-purple{fill: #D8A0DF; opacity: 1;}',
    '\\.light-purple-10\\b': '.light-purple-10{fill: #59425C; opacity: 1;}',
    
    // File Paper background
    '\\.light-defaultgrey\\b': '.light-defaultgrey{fill: #F6F6F6; opacity: 1;}',
    '\\.light-defaultgrey-10\\b': '.light-defaultgrey-10{fill: #3E3E42; opacity: 1;}'
};

const needsBackground = [
    'CSFileNode.svg', 'CPPFileNode.svg', 'CPPHeaderFile.svg', 'CFile.svg', 
    'TSFileNode.svg', 'JSScript.svg', 'PyFileNode.svg', 'YamlFile.svg', 
    'SQLDatabase.svg', 'PowershellFile.svg', 'MarkdownFile.svg'
];

fs.readdirSync(iconsDir).forEach(file => {
    if (!file.endsWith('.svg')) return;
    const filePath = path.join(iconsDir, file);
    let content = fs.readFileSync(filePath, 'utf8');

    // Replace colors in the <style> section
    for (const [cls, newStyle] of Object.entries(colorMap)) {
        const regex = new RegExp(cls + '\\s*\\{[^}]*\\}', 'g');
        content = content.replace(regex, newStyle);
    }
    
    // Fallback replacing hardcoded fills (rarely needed if style tag is present, but good to have)
    content = content.replace(/fill:\s*#996f00/gi, 'fill: #D2A64C');
    content = content.replace(/fill:\s*#212121/gi, 'fill: #F6F6F6');
    content = content.replace(/fill:\s*#1f801f/gi, 'fill: #50B948');
    content = content.replace(/fill:\s*#00539c/gi, 'fill: #007ACC');
    content = content.replace(/fill:\s*#800080/gi, 'fill: #D8A0DF');
    content = content.replace(/fill:\s*#c50b17/gi, 'fill: #B95FA4');
    content = content.replace(/fill:\s*#b73d18/gi, 'fill: #EED048');

    // Inject backgrounds
    if (needsBackground.includes(file)) {
        if (!content.includes('light-defaultgrey')) {
            if (!content.includes('.light-defaultgrey')) {
                content = content.replace('</style>', '.light-defaultgrey{fill: #F6F6F6; opacity: 1;}.light-defaultgrey-10{fill: #3E3E42; opacity: 1;}</style>');
            }
            content = content.replace(/<g id="level-1">/, `<g id="level-1">\n${blankFilePaths}`);
        }
    }

    fs.writeFileSync(filePath, content, 'utf8');
});

console.log("File icons patched successfully with ACCURATE VS 2022 Dark colors!");
