import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeArchiveEntries,redactSensitiveText,withBurpBountyGuideEntry} from '../_server/learning-content.mjs';

test('duplicate class IDs merge to one playable entry with resources and notes',()=>{
 const entries=normalizeArchiveEntries([
  {id:'class-2026-11-08',category:'recordings',recordingSerial:29,videoStatus:'enrollment-required',relatedResourceIds:['a','b'],topicTitle:'System Hacking Part 1'},
  {id:'class-2026-11-08',category:'recordings',recordingSerial:29,videoStatus:'ready',playbackVerified:true,noteText:'notes',relatedResourceIds:['c'],topicTitle:'System Hacking — Part 1'}
 ]);
 assert.equal(entries.length,1);
 assert.equal(entries[0].videoStatus,'ready');
 assert.deepEqual(entries[0].relatedResourceIds,['a','b','c']);
 assert.equal(entries[0].noteText,'notes');
});

test('sensitive preview text is redacted without hiding ordinary lesson text',()=>{
 const value=redactSensitiveText('Mail test@example.com phone 01712345678 meet https://meet.google.com/abc-defg-hij password: example123 SQL injection lesson');
 assert.doesNotMatch(value,/test@example\.com|01712345678|meet\.google|example123/);
 assert.match(value,/SQL injection lesson/);
});

test('Class 11 date and Class 27 playback truth are corrected',()=>{
 const [c11,c27]=normalizeArchiveEntries([
  {id:'entry-115',category:'recordings',recordingSerial:11,date:'2026-08-28',classDate:'2026-08-28'},
  {id:'class-2026-10-30',category:'recordings',recordingSerial:27,videoStatus:'ready',playbackVerified:true,dailymotionVideos:[{privateId:'kexample',playbackVerified:true}]}
 ]);
 assert.equal(c11.classDate,'2026-08-29');
 assert.equal(c11.weekday,'Saturday');
 assert.equal(c27.videoStatus,'uploaded-processing');
 assert.equal(c27.playbackVerified,false);
 assert.equal(c27.dailymotionVideos[0].playbackVerified,false);
});

test('Arena search aliases, anchor scroll and SEO files are present',()=>{
 const content=readFileSync(new URL('../_server/learning-content.mjs',import.meta.url),'utf8');
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const vault=readFileSync(new URL('../vault/app.js',import.meta.url),'utf8');
 assert.match(content,/Arena Web Security CEHF Batch 66/);
 assert.match(content,/'Arena','CEHF','Batch 66','Delta','CyberNest'/);
 assert.match(app,/homeAnchor/);
 assert.match(app,/scrollIntoView/);
 assert.match(vault,/c\.categories/);
 assert.match(readFileSync(new URL('../robots.txt',import.meta.url),'utf8'),/Sitemap:/);
 assert.match(readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8'),/cybernest-learn\.vercel\.app\/vault\//);
});

test('nested private source links are redacted',()=>{const [e]=normalizeArchiveEntries([{id:'x',category:'tools',links:['https://www.facebook.com/groups/123/posts/456','https://example.com/tool'],downloadLinks:[{url:'https://drive.google.com/file/d/abc'}]}]);assert.equal(e.links[0],'[private link hidden]');assert.equal(e.links[1],'https://example.com/tool');assert.equal(e.downloadLinks[0].url,'[private link hidden]');});
test('dishonest ad campaign kinds are forced disabled',async()=>{const {cleanCampaigns}=await import('../_server/ad-campaigns.mjs');const base={id:'a',name:'A',network:'adsterra',enabled:true,code:'<div>ad</div>',url:'https://example.com',intervalMinutes:5,initialDelaySeconds:30,maxPerSession:2,displaySeconds:10};assert.equal(cleanCampaigns([{...base,kind:'popunder'}])[0].enabled,false);assert.equal(cleanCampaigns([{...base,kind:'interstitial'}])[0].enabled,false);assert.equal(cleanCampaigns([{...base,kind:'native'}])[0].enabled,true);});

test('Burp Bounty Pro guide entry is redacted and added once',()=>{
 const once=withBurpBountyGuideEntry([{id:'x',category:'tools',title:'Other'}]);
 const twice=withBurpBountyGuideEntry(once);
 assert.equal(twice.length,2);
 const burp=twice.find(e=>/Burp Bounty Pro/.test(e.title));
 assert.equal(burp.category,'tools');
 assert.equal(burp.date,'2026-12-15');
 assert.doesNotMatch(JSON.stringify(burp),/drive\.google|docs\.google|facebook\.com\/groups|meet\.google/);
 assert.deepEqual(burp.links,[]);
});

test('bare Drive file IDs in text are redacted, player IDs preserved',()=>{
 const [e]=normalizeArchiveEntries([{id:'x',category:'recordings',text:'record 1AbCdEfGhIjKlMnOpQrStUvWxYz_123-456 end',dailymotionVideos:[{privateId:'k1pbgmy2vBA4VbMffgq',playbackVerified:false}]}]);
 assert.doesNotMatch(e.text,/1AbCdEfGhIjKlMnOpQrStUvWxYz/);
 assert.match(e.text,/private file id hidden/);
 assert.equal(e.dailymotionVideos[0].privateId,'k1pbgmy2vBA4VbMffgq');
});
