import test from 'node:test';
import assert from 'node:assert/strict';
import {publicArchiveEntry,publicArchiveValue} from '../_server/learning-content.mjs';
import {readFileSync} from 'node:fs';

test('anonymous free viewing keeps catalog and playback but no private links',()=>{
 const entry=publicArchiveEntry({
  id:'class-1',category:'recordings',recordingSerial:1,title:'Class 1',topic:'Recon',
  youtubeId:'abc123',youtubeVideos:[{videoId:'abc123',label:'Part 1'}],
  dailymotionVideos:[{videoId:'x1',privateId:'p1'}],
  source:'[private link hidden]',
  facebookPostUrl:'https://www.facebook.com/groups/1/posts/8',
  facebookVideoUrl:'https://www.facebook.com/watch/?v=9',
  sourceVideoUrl:'https://www.facebook.com/groups/1/posts/2',
  sourceVideos:[{url:'https://www.facebook.com/watch/?v=3'}],
  liveSource:'https://www.facebook.com/groups/1/posts/4',
  downloadLinks:[{label:'File',url:'https://drive.google.com/file/d/xyz'}],
  originalFileLinks:['https://www.facebook.com/groups/1/posts/5'],
  documentUrl:'https://cybernest-learn.vercel.app/documents/a.pdf',
  noteUrl:'https://cybernest-learn.vercel.app/notes/a.md',
  links:['https://www.facebook.com/groups/1/posts/6','[private link hidden]','https://owasp.org/www-project-top-ten/'],
  text:'Join https://meet.google.com/abc-defg-hij and docs.google.com/document/d/xyz or drive.google.com\nfile-id',
  noteText:'Source post facebook.com/groups/1/posts/7'
 });
 const json=JSON.stringify(entry);
 assert.equal(entry.access,'granted');
 assert.equal(entry.title,'Class 1');
 assert.equal(entry.youtubeId,'abc123');
 assert.equal(entry.youtubeVideos[0].videoId,'abc123');
 assert.deepEqual(entry.links,['https://owasp.org/www-project-top-ten/']);
 for(const key of ['source','facebookPostUrl','facebookVideoUrl','sourceVideoUrl','sourceVideos','liveSource','downloadLinks','originalFileLinks','documentUrl','noteUrl']){
  assert.equal(key in entry,false,key);
 }
 assert.doesNotMatch(json,/facebook\.com|drive\.google\.com|docs\.google\.com|meet\.google\.com/);
});

test('public syllabus value scrubs nested private links',()=>{
 const value=publicArchiveValue({stages:[{title:'Stage',resources:['https://meet.google.com/abc-defg-hij','https://example.com/public']}]});
 assert.deepEqual(value.stages[0].resources,['https://example.com/public']);
});

test('frontend never renders placeholder or private-domain links signed-out',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/value\.trim\(\)\.startsWith\('\['\)/);
 assert.match(app,/privateHost&&archive\?\.access\?\.privateLinks!==true/);
 assert.doesNotMatch(app,/লিংক যোগ করার অপেক্ষায়/);
});
