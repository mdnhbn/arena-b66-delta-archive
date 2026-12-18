import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {ROTATION_NETWORKS,networkCode} from '../ads/presets.mjs';
test('rotation order Advertica Monetag Adsterra 5min same slots',()=>{
 assert.deepEqual(ROTATION_NETWORKS,['advertica','monetag','adsterra']);
 for(const f of ['ads/controller.js','vault/portal-controls.js']){const s=readFileSync(f,'utf8');assert.match(s,/\['advertica','monetag','adsterra'\]\[(item\.)?rotation%3\]/);assert.match(s,/300000/);assert.match(s,/ADVERTISEMENT|SPONSORED|ad-label|house/);}
});
test('missing network code falls back to Adsterra, never blank/popunder',()=>{
 for(const n of ['advertica','monetag']){const r=networkCode(n,'middle','desktop');assert.equal(r.network,'adsterra');assert.equal(r.fallbackFrom,n);assert.match(r.code,/highrevenueformat/);assert.doesNotMatch(r.code,/popunder/i);}
 assert.equal(networkCode('adsterra','middle','mobile').network,'adsterra');
});
