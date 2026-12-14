import test from 'node:test';import assert from 'node:assert/strict';import {cleanOperations,DEFAULT_OPERATIONS,blockedFeature} from '../_server/operations.mjs';
test('maintenance is per feature and cannot lock the owner out',()=>{const s=structuredClone(DEFAULT_OPERATIONS);s.enabled.enrollment=false;assert.equal(blockedFeature('enrollment','',s),'enrollment');assert.equal(blockedFeature('learning-courses','',s),null);s.enabled.site=false;assert.equal(blockedFeature('learning-courses','',s),'site');for(const r of ['admin/operations','site-config','auth/sign-out'])assert.equal(blockedFeature(r,'',s),null);});
test('settings reject unknown fields, missing switches and unconnected checkout',()=>{assert.deepEqual(cleanOperations(structuredClone(DEFAULT_OPERATIONS)),DEFAULT_OPERATIONS);assert.throws(()=>cleanOperations({...DEFAULT_OPERATIONS,script:'x'}));assert.throws(()=>cleanOperations({...DEFAULT_OPERATIONS,enabled:{site:true}}));assert.throws(()=>cleanOperations({...DEFAULT_OPERATIONS,enabled:{...DEFAULT_OPERATIONS.enabled,checkout:true}}));});
test('arenaFree defaults on for old payloads and can be turned off',()=>{
 const old=structuredClone(DEFAULT_OPERATIONS);delete old.enabled.arenaFree;
 assert.equal(cleanOperations(old).enabled.arenaFree,true);
 const off=structuredClone(DEFAULT_OPERATIONS);off.enabled.arenaFree=false;
 assert.equal(cleanOperations(off).enabled.arenaFree,false);
 assert.throws(()=>cleanOperations({...DEFAULT_OPERATIONS,enabled:{...DEFAULT_OPERATIONS.enabled,arenaFree:'yes'}}));
});
