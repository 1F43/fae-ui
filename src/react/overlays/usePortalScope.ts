/** Registers portal content with its owning overlay so focus and dismissal stay scoped correctly. */

import { useLayoutEffect, type RefObject } from 'react';
import { attachOverlayScope } from '@fae-suite/core/overlay';

export { containsOverlay as containsWithPortals } from '@fae-suite/core/overlay';

export function usePortalScope(anchorRef: RefObject<HTMLElement | null>, portalRef: RefObject<HTMLElement | null>, open: boolean) {
  useLayoutEffect(() => {
    const anchor = anchorRef.current, portal = portalRef.current;
    if (open && anchor && portal) return attachOverlayScope(anchor, portal);
  }, [anchorRef, open, portalRef]);
}
