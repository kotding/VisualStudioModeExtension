const webfont = require('webfont').default;
const fs = require('fs');
const path = require('path');

const svgDir = "C:\\Users\\ngdai\\Downloads\\Visual Studio 2022 Image Library\\images";
const tempDir = path.join(__dirname, 'temp-svgs');

if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir);
}

// Mapping of VS Code symbol ID to the SVG filename in VS2022 image library
const icons = {
    'symbol-method': 'Method.svg',
    'symbol-class': 'Class.svg',
    'symbol-property': 'Property.svg',
    'symbol-field': 'Field.svg',
    'symbol-interface': 'Interface.svg',
    'symbol-enum': 'EnumerationPublic.svg',
    'symbol-enum-member': 'EnumerationItemPublic.svg',
    'symbol-struct': 'Structure.svg',
    'symbol-event': 'Event.svg',
    'symbol-keyword': 'IntelliSenseKeyword.svg',
    'symbol-namespace': 'Namespace.svg',
    'symbol-variable': 'LocalVariable.svg',
    'symbol-constant': 'Constant.svg',
    'symbol-snippet': 'Snippet.svg'
};

// Copy SVGs to temp directory with standard names
for (const [id, filename] of Object.entries(icons)) {
    const src = path.join(svgDir, filename);
    const dest = path.join(tempDir, `${id}.svg`);
    if (fs.existsSync(src)) {
        let svgContent = fs.readFileSync(src, 'utf8');
        // Remove the canvas path (which causes a solid background block)
        svgContent = svgContent.replace(/<path[^>]*class="canvas"[^>]*\/>/g, '');
        // Remove the 10% opacity fills (which cause solid filled shapes instead of outlines)
        svgContent = svgContent.replace(/<path[^>]*class="[^"]*-10"[^>]*\/>/g, '');
        
        fs.writeFileSync(dest, svgContent);
    } else {
        console.warn(`Warning: Could not find ${src}`);
    }
}

// Build font
webfont({
    files: tempDir.replace(/\\/g, '/') + '/*.svg',
    fontName: 'vs2022-icons',
    formats: ['ttf'],
    fontHeight: 1000,
    normalize: true
})
.then(result => {
    const woffPath = path.join(__dirname, '..', 'themes', 'vs2022-icons.ttf');
    fs.writeFileSync(woffPath, result.ttf);
    console.log(`Generated ${woffPath}`);
    
    // Create the Product Icon Theme mapping
    const mapping = {
        fonts: [
            {
                id: "vs2022-icons",
                src: [
                    {
                        path: "./vs2022-icons.ttf",
                        format: "truetype"
                    }
                ],
                weight: "normal",
                style: "normal"
            }
        ],
        iconDefinitions: {}
    };

    // webfont generates unicode points starting from \uEA01 (usually)
    // We can read them from result.glyphsData
    result.glyphsData.forEach(glyph => {
        const id = glyph.metadata.name;
        // The unicode character code
        const unicode = glyph.metadata.unicode[0].charCodeAt(0).toString(16);
        mapping.iconDefinitions[id] = {
            fontCharacter: `\\${unicode}`,
            fontId: "vs2022-icons"
        };
    });

    const mappingPath = path.join(__dirname, '..', 'themes', 'vs2022-product-icon-theme.json');
    fs.writeFileSync(mappingPath, JSON.stringify(mapping, null, 2));
    console.log(`Generated ${mappingPath}`);
})
.catch(error => {
    console.error("Error building font:", error);
});
