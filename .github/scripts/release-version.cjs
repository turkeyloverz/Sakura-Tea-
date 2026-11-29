const fs = require('node:fs');

function releaseVersion(project, metadata, manifest) {
    const version = project.match(/<Version>([^<]+)<\/Version>/)?.[1];
    const parts = value => {
        if (!/^\d+\.\d+\.\d+\.\d+$/.test(value)) throw new Error('Expected a four-part plugin version: ' + value);
        return value.split('.').map(Number);
    };
    const current = parts(version);
    if (metadata.version !== version) throw new Error('Project and meta.json versions must match');
    const newer = manifest[0].versions.every(entry => {
        const previous = parts(entry.version);
        for (let i = 0; i < 4; i++) {
            if (current[i] !== previous[i]) return current[i] > previous[i];
        }
        return false;
    });
    return {version, tag: version, release: String(newer)};
}

if (require.main === module) {
    const output = releaseVersion(
        fs.readFileSync('src/Jellyfin.Plugin.SakuraTea/Jellyfin.Plugin.SakuraTea.csproj', 'utf8'),
        JSON.parse(fs.readFileSync('meta.json', 'utf8')),
        JSON.parse(fs.readFileSync('manifest.json', 'utf8'))
    );
    const text = Object.entries(output).map(([key, value]) => `${key}=${value}`).join('\n') + '\n';
    if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, text);
    else process.stdout.write(text);
}
module.exports = {releaseVersion};
