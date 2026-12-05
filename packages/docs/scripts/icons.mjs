// Renders the site icons in public/ from the vector mark in
// public/images/mark.svg. Run it after changing the mark:
//
//   node packages/docs/scripts/icons.mjs
//
// It needs the repository's puppeteer. It writes:
//   favicon.ico            16, 32 and 48 px, for clients that only ask for /favicon.ico
//   favicon-48.png         browser tabs and Google Search (wants multiples of 48 px)
//   favicon-96.png
//   icon-192.png           web app manifest
//   icon-512.png
//   apple-touch-icon.png   180 px on white, iOS home screen and link previews
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { launch } from 'puppeteer';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = await readFile(join(root, 'public/images/mark.svg'), 'utf8');

const browser = await launch();
const page = await browser.newPage();

/** The mark as a square PNG, `size` px wide, inset by `padding` px, on `background`. */
async function render(size, { padding = 0, background = 'transparent' } = {}) {
  await page.setViewport({ width: size, height: size });
  await page.setContent(
    `<!doctype html><style>
      html, body { margin: 0; width: ${size}px; height: ${size}px; background: ${background}; }
      svg { display: block; box-sizing: border-box; width: 100%; height: 100%; padding: ${padding}px; }
    </style>${svg}`,
  );
  return page.screenshot({
    type: 'png',
    omitBackground: background === 'transparent',
  });
}

/** An ICO file holding PNG images, which every current browser reads. */
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, entry); // width
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1); // height
    header.writeUInt16LE(1, entry + 4); // color planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map(({ png }) => png)]);
}

const out = (name, data) => writeFile(join(root, 'public', name), data);

const icoImages = [];
for (const size of [16, 32, 48]) {
  icoImages.push({ size, png: await render(size) });
}
await out('favicon.ico', ico(icoImages));
await out('favicon-48.png', await render(48));
await out('favicon-96.png', await render(96));
await out('icon-192.png', await render(192));
await out('icon-512.png', await render(512));
await out(
  'apple-touch-icon.png',
  await render(180, { padding: 16, background: '#ffffff' }),
);

await browser.close();
