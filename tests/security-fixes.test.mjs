import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('HSTS and security headers present',()=>{const v=JSON.parse(read('vercel.json'));const h=Object.fromEntries(v.headers[0].headers.map(x=>[x.key,x.value]));assert.match(h['Strict-Transport-Security'],/max-age=63072000/);assert.match(h['Content-Security-Policy'],/script-src 'self'/);});
test('OG/Twitter meta and static fallback',()=>{const s=read('index.html');for(const t of ['og:title','og:image','twitter:card','<noscript>','Cyber Security, Ethical Hacking'])assert.ok(s.includes(t),t);});
test('self-service account deletion wired',()=>{assert.match(read('_server/learning-auth.mjs'),/deleteUser:\{enabled:true/);assert.ok(read('account.js').includes('/api/auth/delete-user'));assert.ok(!read('privacy.html').includes('not yet a self-service'));});
test('no innerHTML sinks in frontend',()=>{for(const f of ['app.js','account.js','learning-library.js','admin-ui.js'])assert.ok(!read(f).includes('innerHTML'),f);});
