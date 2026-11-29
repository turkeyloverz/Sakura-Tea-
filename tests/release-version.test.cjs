const {test} = require('node:test');
const assert = require('node:assert/strict');
const {releaseVersion} = require('../.github/scripts/release-version.cjs');

const decide = (version, published, metadata = version) => releaseVersion(
    `<Project><Version>${version}</Version></Project>`,
    {version: metadata}, [{versions: published.map(version => ({version}))}]
);

test('a version bump publishes without relying on commit message syntax', () => {
    assert.deepEqual(decide('0.1.19.1', ['0.1.19.0']), {
        version: '0.1.19.1', tag: '0.1.19.1', release: 'true'
    });
});

test('published versions and downgrades do not publish again', () => {
    assert.equal(decide('0.1.19.1', ['0.1.19.1']).release, 'false');
    assert.equal(decide('0.1.19.1', ['0.1.20.0', '0.1.18.0']).release, 'false');
    assert.equal(decide('0.1.9.0', ['0.1.10.0']).release, 'false');
});

test('inconsistent or malformed release versions fail before publishing', () => {
    assert.throws(() => decide('0.1.19.1', [], '0.1.19.0'), /must match/);
    assert.throws(() => decide('bad', []), /four-part/);
});
