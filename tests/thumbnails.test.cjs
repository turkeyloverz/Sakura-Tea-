const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('only confirmed Not Safe cards stay blurred across multiple batches', async () => {
    const cards = Array.from({length: 40}, (_, i) => ({dataset: {id: String(i)}}));
    cards.push({dataset: {id: 'virtual-card'}});
    const timers = [];
    const requests = [];
    const client = {
        getCurrentUserId: () => 'viewer',
        getUrl: (_, query) => query.ids,
        ajax: async ({url}) => {
            const ids = url.split(',');
            requests.push(ids.length);
            return {Restricted: ids.filter(id => id === '12')};
        }
    };
    vm.runInNewContext(fs.readFileSync('src/Jellyfin.Plugin.SakuraTea/Inject/Build/sakura-tea-thumbnails.js', 'utf8'), {
        window: {ApiClient: client, addEventListener() {}},
        document: {querySelectorAll: () => cards, addEventListener() {}},
        MutationObserver: class { observe() {} },
        setTimeout(fn) { timers.push(fn); return timers.length; }
    });
    while (timers.length) await timers.shift()();
    assert.deepEqual(requests, [32, 9]);
    for (const {dataset} of cards) assert.equal(dataset.sakuraArt, dataset.id === '12' ? 'blur' : 'clear');
});
