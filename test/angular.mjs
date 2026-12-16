/** Mounts Angular UI adapters in a simulated browser to verify their integration. */

import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<main></main>', { pretendToBeVisual: true });
for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Element', 'Event', 'CustomEvent']) {
  globalThis[key] = dom.window[key];
}
await import('@angular/compiler');
const { createApplication } = await import('@angular/platform-browser');
const { createComponent, provideZonelessChangeDetection } = await import('@angular/core');
const { TabSelector, TextInputDialog } = await import('@fae-suite/ui/angular');
const app = await createApplication({ providers: [provideZonelessChangeDetection()] });
const host = document.querySelector('main');
const component = createComponent(TabSelector, { hostElement: host, environmentInjector: app.injector });
const options = [{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }];
component.setInput('settings', { value: 'a', options });
app.attachView(component.hostView);
try {
  app.tick();
  assert.equal(host.querySelector('[aria-selected=true]')?.textContent, 'First');
  let selected;
  component.instance.selectionChange.subscribe(value => { selected = value; });
  const second = host.querySelector('[data-tab-value=b]');
  second.click();
  assert.equal(selected, 'b');
  component.setInput('settings', { value: 'b', options });
  app.tick();
  assert.equal(host.querySelector('[aria-selected=true]'), second);
  const promptHost = document.body.appendChild(document.createElement('div'));
  const prompt = createComponent(TextInputDialog, { hostElement: promptHost, environmentInjector: app.injector });
  try {
    let accepted;
    const settings = { title: 'Name', message: 'Enter a name', value: 'Original', onConfirm: value => { accepted = value; } };
    prompt.setInput('settings', settings);
    app.attachView(prompt.hostView);
    app.tick();
    const panel = document.querySelector('dialog');
    const input = panel.querySelector('input');
    input.value = '  Draft  ';
    prompt.setInput('settings', { ...settings, title: 'Rename' });
    app.tick();
    assert.equal(panel.querySelector('input'), input);
    assert.equal(panel.querySelector('h3').textContent, 'Rename');
    panel.querySelector('.colored-accent-button').click();
    assert.equal(accepted, 'Draft');
  } finally {
    prompt.destroy();
    promptHost.remove();
  }
  assert.equal(document.querySelector('dialog'), null);
} finally {
  component.destroy();
  app.destroy();
  dom.window.close();
}
assert.equal(host.childElementCount, 0);
console.log('Angular tab selector and text dialog mounted, updated and disposed.');
