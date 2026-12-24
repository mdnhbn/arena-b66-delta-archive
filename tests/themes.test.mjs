import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../themes.css',import.meta.url),'utf8');
const js=readFileSync(new URL('../theme.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const build=readFileSync(new URL('../scripts/build.mjs',import.meta.url),'utf8');
test('only light and dark themes define variables',()=>{
 for(const id of ['light','dark']) assert.match(css,new RegExp(`html\\[data-theme="${id}"\\]\\{[^}]*--bg:`),id);
 for(const old of ['clean','terminal','modern','github','paper','cyberpunk']) assert.ok(!css.includes(`data-theme="${old}"`),old);
 assert.match(js,/list:\['light','dark'\]/);
});
test('old theme values migrate and choice persists',()=>{
 assert.match(js,/OLD_DARK/);
 assert.match(js,/localStorage\.setItem\('cybernest-theme'/);
 assert.match(js,/localStorage\.setItem\('delta-theme'/);
 assert.ok(!js.includes('theme-picker'));
});
test('themes.css linked last, copied by build, homepage sections present',()=>{
 assert.ok(html.indexOf('themes.css')>html.indexOf('language.css'));
 assert.ok(build.includes("'themes.css'"));
 const catalog=readFileSync(new URL('../catalog.js',import.meta.url),'utf8');
 for(const id of ['explore-pages','home-hero','continue-card']) assert.ok(catalog.includes(id),id);
 assert.match(css,/\.home-hero\{/);
});
test('button contrast, vault house fallback and cache-busting present',()=>{
 assert.match(css,/\.home-actions \.button\.primary\{background:#0b6b4f;color:#fff/);
 assert.match(css,/\.home-actions \.button:not\(\.primary\)\{background:var\(--surface\);color:var\(--text\)/);
 const portal=readFileSync(new URL('../vault/portal-controls.js',import.meta.url),'utf8');
 assert.match(portal,/vault-ad-house/);
 assert.match(portal,/Arena Web Security classes/);
 const readable=readFileSync(new URL('../vault/readable.css',import.meta.url),'utf8');
 assert.match(readable,/\.vault-ad-frame-wrap\{/);
 assert.match(build,/createHash\('sha256'\)/);
 assert.match(build,/\?v='/);
});
test('hero button inline style and transparent ad iframe over house fallback',()=>{
 const catalog=readFileSync(new URL('../catalog.js',import.meta.url),'utf8');
 assert.match(catalog,/browse\.style\.cssText='background:#0b6b4f;color:#fff/);
 const portal=readFileSync(new URL('../vault/portal-controls.js',import.meta.url),'utf8');
 assert.match(portal,/frame\.style\.background='transparent'/);
 assert.match(portal,/house\.style\.cssText=/);
 const custom=readFileSync(new URL('../ads/api/custom.js',import.meta.url),'utf8');
 assert.match(custom,/background:transparent/);
});
test('vault ad iframe hidden until fill confirmed, house fallback on no-fill',()=>{
 const portal=readFileSync(new URL('../vault/portal-controls.js',import.meta.url),'utf8');
 assert.match(portal,/frame\.style\.opacity='0'/);
 assert.match(portal,/frame\.style\.visibility='hidden'/);
 assert.match(portal,/frame\.style\.pointerEvents='none'/);
 assert.match(portal,/event\.source!==frame\.contentWindow/);
 assert.match(portal,/event\.source!==frame\.contentWindow/);
 assert.match(portal,/cybernest-ad-fill/);
 assert.match(portal,/house\.style\.visibility=filled\?'hidden':'visible'/);
 const custom=readFileSync(new URL('../ads/api/custom.js',import.meta.url),'utf8');
 assert.match(custom,/cybernest-ad-fill/);
 assert.match(custom,/MutationObserver/);
 assert.match(custom,/send\(false\)/);
 const readable=readFileSync(new URL('../vault/readable.css',import.meta.url),'utf8');
 assert.match(readable,/\.vault-ad-frame\{opacity:0;visibility:hidden;pointer-events:none\}/);
 assert.match(readable,/\.vault-ad-frame\[data-fill="true"\]\{opacity:1;visibility:visible;pointer-events:auto\}/);
 const controller=readFileSync(new URL('../ads/controller.js',import.meta.url),'utf8');
 assert.match(controller,/cybernest-ad-fill/);
 assert.match(controller,/frame\.style\.pointerEvents='none'/);
});
test('banner iframe cross-origin ads host with same-origin sandbox so ad script cookie/domain checks work',()=>{
 const controller=readFileSync(new URL('../ads/controller.js',import.meta.url),'utf8');
 assert.match(controller,/arena-b66-delta-ads\.vercel\.app/);
 assert.match(controller,/allow-scripts allow-same-origin allow-popups/);
 assert.match(controller,/event\.origin!==origin/);
 assert.match(controller,/\/api\/custom\?/);
 const custom=readFileSync(new URL('../ads/api/custom.js',import.meta.url),'utf8');
 assert.match(custom,/8000/);assert.doesNotMatch(custom,/25000/);
});
