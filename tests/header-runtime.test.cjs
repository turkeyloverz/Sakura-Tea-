const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('native keyboard controls are suppressed, including late controls, and restored on unmount', () => {
    function control(initial) {
        const attributes = new Map(initial == null ? [] : [['tabindex', initial]]);
        return {
            getAttribute: key => attributes.get(key) ?? null,
            setAttribute: (key, value) => attributes.set(key, value),
            removeAttribute: key => attributes.delete(key)
        };
    }
    const button = control(), custom = control('2'), excluded = control('-1');
    const controls = [button, custom, excluded];
    const header = Object.assign(control(), {querySelectorAll: () => controls});
    const document = {
        querySelectorAll: selector => selector === '.skinHeader, header.MuiAppBar-root' ? [header] : [],
        addEventListener() {}
    };
    const window = {addEventListener() {}};
    const context = vm.createContext({document, window, cancelAnimationFrame() {}});
    const source = fs.readFileSync('src/Jellyfin.Plugin.SakuraTea/Inject/Build/sakura-tea-header-runtime.js', 'utf8');
    vm.runInContext(source.replace('window.SakuraTeaHeaderRuntime = Object.freeze({',
        'window.SakuraTeaHeaderRuntime = Object.freeze({ suppressNativeTabStops,'), context);
    const api = window.SakuraTeaHeaderRuntime;
    api.suppressNativeTabStops();
    assert.equal(button.getAttribute('tabindex'), '-1');
    assert.equal(custom.getAttribute('tabindex'), '-1');
    const late = control('0'); controls.push(late);
    api.suppressNativeTabStops();
    assert.equal(late.getAttribute('tabindex'), '-1');
    api.unmount();
    assert.equal(button.getAttribute('tabindex'), null);
    assert.equal(custom.getAttribute('tabindex'), '2');
    assert.equal(excluded.getAttribute('tabindex'), '-1');
    assert.equal(late.getAttribute('tabindex'), '0');
    assert.equal(header.getAttribute('tabindex'), null);
});
