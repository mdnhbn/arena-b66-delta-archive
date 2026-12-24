import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {ROTATION_NETWORKS,networkCode} from '../ads/presets.mjs';
test('waterfall Adsterra Advertica Monetag 9s each, 5min cycle, labelled slots',()=>{
 assert.deepEqual(ROTATION_NETWORKS,['adsterra','advertica','monetag']);
 for(const f of ['ads/controller.js','vault/portal-controls.js']){const s=readFileSync(f,'utf8');assert.match(s,/\['adsterra','advertica','monetag'\]/);assert.match(s,/9000/);assert.match(s,/300000/);assert.match(s,/ADVERTISEMENT|SPONSORED|ad-label|house|Advertisement/);assert.doesNotMatch(s,/26000/);}
 const custom=readFileSync('ads/api/custom.js','utf8');assert.match(custom,/8000/);assert.doesNotMatch(custom,/25000/);assert.match(custom,/sentFalse/);
 const courses=readFileSync('courses.html','utf8');assert.ok(courses.indexOf('placement-middle')<courses.indexOf('courses-root'),'middle slot near top');assert.ok(courses.indexOf('placement-footer')>courses.indexOf('courses-root'),'footer slot stays bottom');
});
test('missing network code falls back to Adsterra, never blank/popunder',()=>{
 for(const n of ['advertica','monetag']){const r=networkCode(n,'middle','desktop');assert.equal(r.network,'adsterra');assert.equal(r.fallbackFrom,n);assert.match(r.code,/highrevenueformat/);assert.doesNotMatch(r.code,/popunder/i);}
 assert.equal(networkCode('adsterra','middle','mobile').network,'adsterra');
});
