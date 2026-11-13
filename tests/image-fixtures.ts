import { expect, type Page } from '@playwright/test';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';

export async function fixture(
  page: Page,
  format = 'image/jpeg',
  width = 640,
  height = 480,
  transparent = format === 'image/png',
) {
  const data = await page.evaluate(
    async ({ format, width, height, transparent }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d')!;
      const pixels = context.createImageData(width, height);
      let seed = 12345;
      for (let index = 0; index < pixels.data.length; index += 4) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        pixels.data[index] = seed & 255;
        pixels.data[index + 1] = (seed >>> 8) & 255;
        pixels.data[index + 2] = (seed >>> 16) & 255;
        pixels.data[index + 3] = transparent && index < pixels.data.length / 2 ? 0 : 255;
      }
      context.putImageData(pixels, 0, 0);
      const blob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((blob) => resolve(blob!), format, 1),
      );
      return { bytes: Array.from(new Uint8Array(await blob.arrayBuffer())), type: blob.type };
    },
    { format, width, height, transparent },
  );
  return {
    name:
      format === 'image/jpeg'
        ? 'holiday.photo.jpg'
        : format === 'image/png'
          ? 'transparent.png'
          : 'photo.webp',
    mimeType: data.type,
    buffer: Buffer.from(data.bytes),
  };
}

export function pngChunk(name: string, payload: Buffer) {
  const content = Buffer.concat([Buffer.from(name), payload]);
  let crc = 0xffffffff;
  for (const byte of content) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  const length = Buffer.alloc(4);
  length.writeUInt32BE(payload.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, content, checksum]);
}

export async function downloadImage(page: Page, button: string) {
  const pending = page.waitForEvent('download');
  await page.getByRole('link', { name: button, exact: true }).click();
  const download = await pending;
  const path = await download.path();
  expect(path).not.toBeNull();
  return { bytes: await readFile(path!), name: download.suggestedFilename() };
}

export async function inspectDownload(page: Page, bytes: Buffer, type: string) {
  return page.evaluate(
    async ({ data, type }) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)], { type }));
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const alpha = context.getImageData(0, 0, 1, 1).data[3];
      const dimensions = { width: bitmap.width, height: bitmap.height, alpha };
      bitmap.close();
      return dimensions;
    },
    { data: Array.from(bytes), type },
  );
}
