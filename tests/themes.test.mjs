import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css=readFileSync(new URL('../themes.css',import.meta.url),'utf8');
const js=readFileSync(new URL('../theme.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const build=readFileSync(new URL('../scripts/build.mjs',import.meta.url),'utf8');
const THEMES=['clean','terminal','modern','github','paper','cyberpunk'];

test('all six themes define variables',()=>{
 for(const id of THEMES){
  assert.match(css,new RegExp(`html\\[data-theme="${id}"\\]\\{[^}]*--bg:`),id);
  assert.ok(js.includes(`id:'${id}'`),id);
 }
});
test('theme choice persists and syncs legacy key',()=>{
 assert.match(js,/localStorage\.setItem\('cybernest-theme'/);
 assert.match(js,/localStorage\.setItem\('delta-theme'/);
 assert.match(js,/theme-picker/);
});
test('themes.css is linked last and copied by build',()=>{
 assert.ok(html.indexOf('themes.css')>html.indexOf('language.css'));
 assert.ok(build.includes("'themes.css'"));
});
test('continue learning card is wired',()=>{
 const catalog=readFileSync(new URL('../catalog.js',import.meta.url),'utf8');
 assert.match(catalog,/continue-card/);
 assert.match(css,/\.continue-card\{/);
});
