import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('services and contact sections exist',()=>{const s=readFileSync(new URL('../index.html',import.meta.url),'utf8');assert.match(s,/id="services"/);assert.match(s,/id="contact"/);assert.match(s,/facebook\.com\/fiamrhack/);});
test('ad placeholder and env keys',()=>{assert.match(readFileSync(new URL('../ads/controller.js',import.meta.url),'utf8'),/ad-placeholder/);assert.match(readFileSync(new URL('../ads/presets.mjs',import.meta.url),'utf8'),/ADSTERRA_ZONE_728/);});
