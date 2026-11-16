// Runs libheif off the main thread so a large photo does not freeze the page.
import createLibheif from 'libheif-js/libheif-wasm/libheif-bundle.mjs';

export interface HeicDecodeRequest {
  buffer: ArrayBuffer;
  maxPixels: number;
  maxEdge: number;
}
export type HeicDecodeResponse =
  { width: number; height: number; data: ArrayBuffer } | { error: 'size' | 'decode' };

addEventListener('message', (event: MessageEvent<HeicDecodeRequest>) => {
  void decode(event.data).then(
    (response) => postMessage(response, { transfer: 'data' in response ? [response.data] : [] }),
    () => postMessage({ error: 'decode' } satisfies HeicDecodeResponse),
  );
});

async function decode({
  buffer,
  maxPixels,
  maxEdge,
}: HeicDecodeRequest): Promise<HeicDecodeResponse> {
  const images = new (createLibheif().HeifDecoder)().decode(new Uint8Array(buffer));
  // Live Photos and bursts hold several images; only the main still is converted.
  const image = images.find((candidate) => candidate.is_primary()) ?? images[0];
  if (!image) return { error: 'decode' };
  const width = image.get_width();
  const height = image.get_height();
  if (!width || !height) return { error: 'decode' };
  // Checked before the RGBA buffer is allocated.
  if (width * height > maxPixels || width > maxEdge || height > maxEdge) return { error: 'size' };
  const data = new Uint8ClampedArray(width * height * 4);
  await new Promise<void>((resolve, reject) =>
    image.display({ data, width, height }, (result) => (result ? resolve() : reject())),
  );
  return { width, height, data: data.buffer };
}
