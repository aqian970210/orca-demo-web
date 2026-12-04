import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, resolveAsset } from '../server.js';

async function withServer(fn) {
  const server = createApp();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('serves index.html at the root', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/html/);
    const html = await res.text();
    assert.match(html, /Task Board/);
  });
});

test('serves the stylesheet with the right content type', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/styles.css`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/css/);
  });
});

test('returns 404 for a missing asset', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/nope.js`);
    assert.equal(res.status, 404);
  });
});

test('resolveAsset refuses to escape the public root', () => {
  assert.equal(resolveAsset('/../server.js'), null);
  assert.equal(resolveAsset('/../../etc/passwd'), null);
});

test('resolveAsset maps / to index.html', () => {
  const resolved = resolveAsset('/');
  assert.ok(resolved);
  assert.match(resolved, /public[\\/]index\.html$/);
});
