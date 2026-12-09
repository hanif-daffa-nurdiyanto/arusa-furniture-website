type ToolbarAnchor = { x: number; top: number; bottom: number; context: boolean };
const floatingToolbarPosition = (anchor: ToolbarAnchor, panel: { width: number; height: number }, viewport: { width: number; height: number }) => {
  const gap = 8;
  const clamp = (value: number, size: number, limit: number) => Math.max(gap, Math.min(value, limit - size - gap));
  const above = anchor.top - panel.height - gap;
  const below = anchor.bottom + gap;
  const top = anchor.context ? (below + panel.height <= viewport.height - gap ? below : above) : (above >= gap ? above : below);
  return { left: clamp(anchor.context ? anchor.x : anchor.x - panel.width / 2, panel.width, viewport.width), top: clamp(top, panel.height, viewport.height) };
};

export { floatingToolbarPosition };
