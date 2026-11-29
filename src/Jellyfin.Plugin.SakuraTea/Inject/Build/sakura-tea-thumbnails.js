(() => {
    'use strict';
    let scope = '', timer = 0, busy = false;
    const decisions = new Map();
    const selector = ':is(#indexPage, .homePage) .card[data-id]';

    function schedule(delay = 25) {
        if (!timer) timer = setTimeout(scan, delay);
    }

    async function scan() {
        timer = 0;
        if (busy) return;
        const client = window.ApiClient;
        const user = client?.getCurrentUserId?.();
        const identity = JSON.stringify([client?.serverId?.(), user]);
        if (scope !== identity) {
            scope = identity;
            decisions.clear();
        }
        const pending = new Set();
        for (const card of document.querySelectorAll(selector)) {
            const id = card.dataset.id;
            if (!id) {
                card.dataset.sakuraArt = 'pending';
                continue;
            }
            card.dataset.sakuraArt = decisions.get(id) || 'pending';
            if (user && !decisions.has(id) && pending.size < 32) pending.add(id);
        }
        if (!pending.size) return;
        busy = true;
        let delay = 0;
        try {
            const result = await client.ajax({type: 'GET', dataType: 'json',
                url: client.getUrl('SakuraTea/HomeArtwork', {ids: [...pending].join(',')})});
            const restricted = result.restricted ?? result.Restricted;
            if (!Array.isArray(restricted)) throw new Error('Unexpected artwork response');
            const blocked = new Set(restricted);
            for (const id of pending) decisions.set(id, blocked.has(id) ? 'blur' : 'clear');
        } catch {
            delay = 5000;
        } finally {
            busy = false;
            schedule(delay);
        }
    }

    new MutationObserver(records => {
        for (const record of records) {
            if (record.type === 'attributes') delete record.target.dataset.sakuraArt;
        }
        schedule();
    }).observe(document.documentElement, {subtree: true, childList: true, attributes: true, attributeFilter: ['data-id']});
    document.addEventListener('viewshow', () => schedule());
    window.addEventListener('pageshow', () => schedule());
    schedule();
})();
