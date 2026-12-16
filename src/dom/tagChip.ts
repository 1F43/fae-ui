/** Renders a tag and adds its remove button when the tag is dismissible. */

import { createIcon } from './icon';

export function createTagRemoveButton(doc: Document) {
  const button = doc.createElement('button');
  button.type = 'button';
  createIcon(button, { name: 'CloseIcon' });
  return button;
}
