/** Measures a context menu and places it against its anchor within the available viewport. */

export type MenuSide = 'top' | 'right' | 'bottom' | 'left';
export type MenuAlignment = 'start' | 'center' | 'end';

export function popupSize(popup: HTMLElement) {
  const { offsetWidth: width, offsetHeight: height } = popup;
  return width && height ? { width, height } : popup.getBoundingClientRect();
}

const opposite: Record<MenuSide, MenuSide> = {
  top: 'bottom',
  right: 'left',
  bottom: 'top',
  left: 'right',
};

export function placeAnchoredMenu(
  anchor: DOMRect,
  menu: Pick<DOMRect, 'width' | 'height'>,
  viewport: Pick<Window, 'innerWidth' | 'innerHeight'>,
  preferred: MenuSide,
  gap: number,
  rtl: boolean,
  align: MenuAlignment = 'start',
  bounds?: Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>,
  inset = 8,
) {
  const { top = 0, left = 0, right = viewport.innerWidth, bottom = viewport.innerHeight } = bounds ?? {};
  const room = {
    top: anchor.top - top - gap - inset,
    right: right - anchor.right - gap - inset,
    bottom: bottom - anchor.bottom - gap - inset,
    left: anchor.left - left - gap - inset,
  };
  const across = preferred === 'right' || preferred === 'left';
  const extent = across ? menu.width : menu.height;
  const alternate = opposite[preferred];
  const side = room[preferred] < extent && room[alternate] > room[preferred] ? alternate : preferred;
  const start = rtl ? anchor.right - menu.width : anchor.left;
  const end = rtl ? anchor.left : anchor.right - menu.width;
  const inline = align === 'center' ? (start + end) / 2 : align === 'end' ? end : start;
  const x = side === 'left' ? anchor.left - gap - menu.width
    : side === 'right' ? anchor.right + gap
    : inline;
  const y = side === 'top' ? anchor.top - gap - menu.height
    : side === 'bottom' ? anchor.bottom + gap
    : align === 'end' ? anchor.bottom - menu.height
    : align === 'center' ? (anchor.top + anchor.bottom - menu.height) / 2 : anchor.top;
  return {
    side,
    x: Math.max(left + inset, Math.min(x, right - menu.width - inset)),
    y: Math.max(top + inset, Math.min(y, bottom - menu.height - inset)),
  };
}
