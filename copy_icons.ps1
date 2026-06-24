$sourceDir = "C:\Users\ngdai\Downloads\Visual Studio 2022 Image Library\images"
$destDir = "d:\Work\Projects\AI_Projects\VisualStudioModeExtension\icons"
New-Item -ItemType Directory -Force -Path $destDir

$keywords = @(
    "FolderClosed.svg", "FolderOpened.svg", "Folder.svg", "FolderOpen.svg",
    "*File*.svg", "*Script*.svg", "*Project*.svg", "Document.svg",
    "*CS*.svg", "*CPlusPlus*.svg", "*CHeader*.svg", "*HTML*.svg", 
    "*JSON*.svg", "*XML*.svg", "*StyleSheet*.svg", "*SQL*.svg", "*Solution*.svg",
    "CPP*.svg", "JS*.svg", "TS*.svg"
)

foreach ($kw in $keywords) {
    Get-ChildItem -Path $sourceDir -Filter $kw | Copy-Item -Destination $destDir -Force
}

Write-Host "Icons copied successfully!"
