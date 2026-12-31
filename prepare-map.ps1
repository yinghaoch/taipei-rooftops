$ErrorActionPreference = 'Stop'
$directory = $PSScriptRoot
$xml = New-Object System.Xml.XmlDocument
$xml.Load((Join-Path $directory 'map.osm'))
$nodes = @{}
foreach ($node in $xml.SelectNodes('/osm/node')) {
    $nodes[$node.id] = @([double]::Parse($node.lon, [cultureinfo]::InvariantCulture), [double]::Parse($node.lat, [cultureinfo]::InvariantCulture))
}
$result = @()
foreach ($way in $xml.SelectNodes('/osm/way')) {
    $tags = @{}
    foreach ($tag in $way.SelectNodes('tag')) { $tags[$tag.k] = $tag.v }
    if (-not $tags.ContainsKey('building') -and -not $tags.ContainsKey('highway')) { continue }
    if ($tags['tunnel'] -or $tags['highway'] -in @('steps', 'elevator', 'construction', 'proposed')) { continue }
    $points = @()
    foreach ($nd in $way.SelectNodes('nd')) {
        if ($nodes.ContainsKey($nd.ref)) { $points += ,$nodes[$nd.ref] }
    }
    if ($points.Count -lt 2) { continue }
    $result += @{
        id = $way.id
        points = $points
        building = $tags['building']
        highway = $tags['highway']
        height = $tags['height']
        levels = $tags['building:levels']
        name = $tags['name']
    }
}
$json = ConvertTo-Json -InputObject @($result) -Depth 8 -Compress
[System.IO.File]::WriteAllText((Join-Path $directory 'map-data.js'), "window.TAIPEI_MAP = $json;", (New-Object System.Text.UTF8Encoding($false)))
