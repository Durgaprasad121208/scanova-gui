/** Lock badge drawn in the middle of every Scanova code (works in SVG and canvas). */
export function lockBadge(color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="${color}"/><g fill="none" stroke="#A3E635" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="22" width="20" height="14" rx="3"/><path d="M18 22v-5a6 6 0 0 1 12 0v5"/></g></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Puts the QR canvas inside the coloured "Scan to open project" frame and returns a PNG data URL. */
export function framedPng(qr: HTMLCanvasElement, color: string, caption = 'Scan to open project'): string {
  const pad = 80;
  const inner = 48;
  const qrSize = qr.width;
  const width = qrSize + inner * 2 + pad * 2;
  const height = width + 150;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = color;
  roundRect(ctx, 0, 0, width, height, 64);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, pad, pad, qrSize + inner * 2, qrSize + inner * 2, 40);
  ctx.fill();
  ctx.drawImage(qr, pad + inner, pad + inner);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 56px "Space Grotesk", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(caption, width / 2, height - 70, width - pad * 2);
  return canvas.toDataURL('image/png');
}

export function downloadDataUrl(dataUrl: string, fileName: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function safeFileName(name: string): string {
  return name.replace(/[^A-Za-z0-9 ._-]/g, '').trim().replace(/\s+/g, '-') || 'scanner';
}

/** Opens a print view of the framed code; the browser's "Save as PDF" makes the PDF. */
export function printPng(dataUrl: string, title: string) {
  const w = window.open('', '_blank', 'width=800,height=900');
  if (!w) return;
  w.document.write(
    `<!doctype html><title>${title.replace(/</g, '')}</title><style>body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh}img{width:12cm}</style><img src="${dataUrl}" alt="Scanner" onload="setTimeout(function(){window.print()},200)">`,
  );
  w.document.close();
}
