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
 for(const id of ['about-home','services-home','courses-home','home-hero','continue-card']) assert.ok(catalog.includes(id),id);
 assert.match(css,/\.home-hero\{/);
});
