// on_size_change reports window pixels; element sizes are before app zoom.
export function grid(size, koi, zoom = 1) {
  if (!size || size.width <= 0 || size.height <= 0) return null;
  const width = size.width / zoom, height = size.height / zoom;
  const maxColumns = koi ? 320 : 160, maxRows = koi ? 160 : 40;
  const fontSize = Math.max(koi ? 5.5 : 11, width / (maxColumns * 0.6), height / (maxRows * 1.2));
  const cell = fontSize * 0.6, lineHeight = fontSize * 1.2;
  return {
    fontSize, cell, lineHeight,
    columns: Math.max(1, Math.floor(width / cell)),
    rows: Math.max(1, Math.floor(height / lineHeight)),
  };
}
