# UI

`@fae-suite/ui` is a TypeScript component library for building application interfaces. It includes form controls, menus, dialogs, tabs, trees, and media tools.

![A component gallery with form controls, image comparison, and a color picker](readme-assets/ui.jpg)

## Get started

| npm | pnpm | Yarn | Bun |
| --- | --- | --- | --- |
| `npm install @fae-suite/ui` | `pnpm add @fae-suite/ui` | `yarn add @fae-suite/ui` | `bun add @fae-suite/ui` |

[Component manual](https://github.com/1F43/fae-suite-showcase/blob/main/ui/docs/index.md) · [Showcase](https://github.com/1F43/fae-suite-showcase/blob/main/README.md)

## Toggle a favorite

Click the star to toggle it.

<details>
<summary>TypeScript</summary>

```html
<div id="app"></div>
<script type="module" src="./main.ts"></script>
```

```ts
import '@fae-suite/ui/dom.css';
import { createIconToggleButton, type IconToggleButtonSettings } from '@fae-suite/ui';

const host = document.querySelector<HTMLElement>('#app')!;
const settings: IconToggleButtonSettings = {
  label: 'Favorite', icon: 'FavoriteIcon', variant: 'bordered', active: false,
  onClick() {
    settings.active = !settings.active;
    button.update(settings);
  },
};
const button = createIconToggleButton(host, settings);

export const dispose = () => button.dispose();
```

</details>

<details>
<summary>React</summary>

```tsx
import '@fae-suite/ui/dom.css';
import { useState } from 'react';
import { IconToggleButton } from '@fae-suite/ui/react';

export default function FavoriteButton() {
  const [active, setActive] = useState(false);
  return <IconToggleButton label="Favorite" icon="FavoriteIcon"
    variant="bordered" active={active} onClick={() => setActive(v => !v)} />;
}
```

</details>

<details>
<summary>Vue</summary>

```vue
<script setup lang="ts">
import '@fae-suite/ui/dom.css';
import { ref } from 'vue';
import { IconToggleButton } from '@fae-suite/ui/vue';

const active = ref(false);
function toggle() { active.value = !active.value; }
</script>

<template>
  <IconToggleButton :settings="{
    label: 'Favorite', icon: 'FavoriteIcon', variant: 'bordered',
    active, onClick: toggle
  }" />
</template>
```

</details>

<details>
<summary>Angular</summary>

```ts
import '@fae-suite/ui/dom.css';
import { Component, signal } from '@angular/core';
import { IconToggleButton } from '@fae-suite/ui/angular';

@Component({
  selector: 'app-favorite',
  standalone: true,
  imports: [IconToggleButton],
  template: '<ui-icon-toggle-button [settings]="settings()" />',
})
export class FavoriteButton {
  readonly settings = signal({
    label: 'Favorite', icon: 'FavoriteIcon' as const, variant: 'bordered' as const,
    active: false, onClick: () => this.toggle(),
  });
  toggle(): void {
    this.settings.update(s => ({ ...s, active: !s.active }));
  }
}
```

</details>

<details>
<summary>Web Components</summary>

```html
<div id="app"></div>
<script type="module" src="./main.ts"></script>
```

```ts
import '@fae-suite/ui/dom.css';
import { defineIconToggleButton, type IconToggleButtonElement } from '@fae-suite/ui/element';

defineIconToggleButton();
const button = document.createElement('ui-icon-toggle-button') as IconToggleButtonElement;
function render(active: boolean) {
  button.settings = {
    label: 'Favorite', icon: 'FavoriteIcon', variant: 'bordered', active,
    onClick: () => render(!active),
  };
}
render(false);
document.getElementById('app')!.append(button);
```

</details>

## Build from source

Node.js 22.18+

| npm | pnpm | Yarn | Bun |
| --- | --- | --- | --- |
| `npm ci` | `pnpm install` | `yarn install` | `bun install` |
| `npm run build` | `pnpm run build` | `yarn run build` | `bun run build` |
| `npm test` | `pnpm test` | `yarn test` | `bun run test` |
| `npm run check:package` | `pnpm run check:package` | `yarn run check:package` | `bun run check:package` |

## License

[MIT](LICENSE)
