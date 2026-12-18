import {readFileSync} from 'node:fs';
import {authPool} from './learning-auth.mjs';
import {operations} from './operations.mjs';
import {ARCHIVE_COURSE} from './course-policy.mjs';
import {archiveSnapshot} from './archive-snapshot.mjs';
export {ARCHIVE_COURSE} from './course-policy.mjs';
const preview=JSON.parse(readFileSync(new URL('./archive-preview.json',import.meta.url),'utf8'));
const ALLOWED=['id','category','recordingSerial','topic','topicTitle','title','date','classDate','verifiedClassDate','dateVerified','dateSource','dateStatus','weekday','duration','relatedTopics','relatedRecordingId','relatedRecordingIds','relatedResourceIds','classType'];
export function redactSensitiveText(value){
 if(typeof value!=='string')return value;
 return value
  .replace(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/gi,'[private key hidden]')
  .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,'[token hidden]')
  .replace(/\b(?:api[_ -]?key|access[_ -]?token|secret|password|passwd|pwd)\s*[:=]\s*[^\s,;]+/gi,'[credential hidden]')
  .replace(/(?:https?:\/\/)?(?:meet\.google\.com|zoom\.us|drive\.google\.com|docs\.google\.com|(?:www\.)?facebook\.com\/groups)\/[^\s<>"']+/gi,'[private link hidden]')
  .replace(/\b1[A-Za-z0-9_-]{27,43}\b/g,'[private file id hidden]')
  .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[email hidden]')
  .replace(/(?:\+?880|0)1[3-9]\d{8}\b/g,'[phone hidden]');
}
function redactValue(value){
 if(typeof value==='string')return redactSensitiveText(value);
 if(Array.isArray(value))return value.map(redactValue);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,redactValue(v)]));
 return value;
}
function redactEntry(entry){return redactValue(entry);}
function mergeArchiveEntry(previous,next){
 const merged={...previous,...next};
 for(const key of ['relatedResourceIds','relatedTopics','relatedRecordingIds']){
  const values=[...(Array.isArray(previous[key])?previous[key]:[]),...(Array.isArray(next[key])?next[key]:[])];
  if(values.length)merged[key]=[...new Set(values)];
 }
 if((previous.noteText||'').length>(next.noteText||'').length)merged.noteText=previous.noteText;
 if(!next.youtubeVideos?.length&&previous.youtubeVideos?.length)merged.youtubeVideos=previous.youtubeVideos;
 if(!next.dailymotionVideos?.length&&previous.dailymotionVideos?.length)merged.dailymotionVideos=previous.dailymotionVideos;
 return merged;
}
export function normalizeArchiveEntries(entries){
 const byId=new Map();
 for(const entry of entries||[]){
  if(!entry?.id)continue;
  byId.set(entry.id,byId.has(entry.id)?mergeArchiveEntry(byId.get(entry.id),entry):{...entry});
 }
 return [...byId.values()].map(entry=>{
  const copy=redactEntry(entry);
  if(copy.category==='recordings'&&copy.recordingSerial===11&&(copy.classDate==='2026-08-28'||copy.date==='2026-08-28')){
   copy.date='2026-08-29';copy.classDate='2026-08-29';copy.verifiedClassDate='2026-08-29';copy.weekday='Saturday';copy.dateVerified=true;copy.dateStatus='verified';
  }
  if(copy.category==='recordings'&&copy.recordingSerial===27&&copy.videoStatus==='ready'){
   // 2026-12-15 visual check: badge said ready, player said Unable to play media.
   copy.playbackVerified=false;copy.videoStatus='uploaded-processing';copy.playbackVerification='recheck-required';
   copy.youtubeVideos=(copy.youtubeVideos||[]).map(v=>({...v,playbackVerified:false}));
   copy.dailymotionVideos=(copy.dailymotionVideos||[]).map(v=>({...v,playbackVerified:false}));
  }
  return copy;
 });
}
// Arena group post 2026-12-15. The source Drive folder is private course
// material, so only a redacted catalog entry is published here — no Drive,
// Facebook-group or other private link. Owner may add a public-safe link
// through Studio later.
export const BURP_BOUNTY_GUIDE_ENTRY=Object.freeze({
 id:'arena-burp-bounty-pro-setup-guide-2026-12-15',
 category:'tools',
 topic:'Burp Suite',
 topicTitle:'Burp Bounty Pro Setup Guide',
 title:'Burp Bounty Pro Setup Guide',
 date:'2026-12-15',
 classDate:'2026-12-15',
 dateVerified:true,
 dateSource:'Arena Web Security Batch 66 (Delta) group post, 2026-12-15',
 relatedTopics:['Burp Suite','Bug Bounty','Web Security'],
 text:'Arena Web Security Batch 66 (Delta) গ্রুপে ১৫ ডিসেম্বর ২০২৬-এ শেয়ার করা Burp Bounty Pro সেটআপ গাইডের ক্যাটালগ এন্ট্রি। মূল রিসোর্সটি ব্যক্তিগত কোর্স ফোল্ডারে থাকায় এর লিংক এখানে প্রকাশ করা হয়নি। অনুমোদিত টার্গেট ও নিজের ল্যাবেই শুধু ব্যবহার করুন।',
 noteText:'Redacted entry: private source link intentionally not published. Owner can add a public-safe resource link via Studio if desired. Authorized targets / own lab only.',
 links:[],
 downloadLinks:[]
});
export function withBurpBountyGuideEntry(entries){
 const list=Array.isArray(entries)?entries:[];
 if(list.some(e=>e?.id===BURP_BOUNTY_GUIDE_ENTRY.id||/burp bounty pro/i.test(e?.title||'')))return list;
 return [...list,{...BURP_BOUNTY_GUIDE_ENTRY}];
}
export function previewEntry(entry){const value={};for(const key of ALLOWED)if(entry[key]!==undefined)value[key]=entry[key];value.access='preview';value.videoStatus='enrollment-required';value.text='ক্লাসের বিষয়বস্তু দেখুন। সম্পূর্ণ ভিডিও, নোট ও ফাইল পেতে সাইন ইন এবং কোর্সে ভর্তির অনুমতি প্রয়োজন।';return value;}
export function protectedURL(value){
 if(typeof value!=='string')return value;
 try{const u=new URL(value,'https://cybernest-learn.vercel.app');if(['cybernest-learn.vercel.app','arena-b66-delta-archive.vercel.app'].includes(u.hostname)&&/^\/(?:documents|notes|tools)\/[a-zA-Z0-9._/-]+$/.test(u.pathname))return '/api/learning-file?key='+encodeURIComponent(u.pathname.slice(1));}catch{}return value;
}
function rewriteFiles(value){if(typeof value==='string')return protectedURL(value);if(Array.isArray(value))return value.map(rewriteFiles);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,rewriteFiles(v)]));return value;}
// Privacy gate (2026-12-18): the free-for-everyone toggle allows anonymous
// class viewing (catalog, topics, embedded YouTube/Dailymotion playback),
// but private source/download/Meet/Facebook-post/Drive/Docs links are only
// for signed-in users with an explicit course grant. Anyone without that
// grant gets entries passed through publicArchiveValue() below.
const PRIVATE_LINK_SOURCE='(?:https?:\\/\\/)?(?:www\\.)?(?:facebook\\.com|drive\\.google\\.com|docs\\.google\\.com|meet\\.google\\.com)(?:\\/[^\\s<>"\']*)?';
const PRIVATE_KEYS=new Set(['source','sourceUrl','originalPostUrl','facebookPostUrl','facebookVideoUrl','sourceVideoUrl','sourceVideos','sourceVideoId','liveSource','downloadLinks','originalFileLinks','originalRecordingUrl','sourceFileUrl','backupDocumentUrl','recordingSourcePost','preservedFiles','documentUrl','noteUrl','archivedVideos','sourceMedia']);
export function scrubPrivateLinks(value){
 if(typeof value!=='string')return value;
 return value.replace(new RegExp(PRIVATE_LINK_SOURCE,'gi'),'[private link hidden]');
}
function isPrivateLinkOnly(value){
 // Entries are redacted before this gate, so an original private URL may
 // already be the placeholder below. Treat it as private-only too, otherwise
 // source/links fields survive and the UI renders a bogus relative link.
 return typeof value==='string'&&(value.trim()==='[private link hidden]'||new RegExp('^\\s*'+PRIVATE_LINK_SOURCE+'\\s*$','i').test(value));
}
export function publicArchiveValue(value){
 if(typeof value==='string')return scrubPrivateLinks(value);
 if(Array.isArray(value))return value.filter(item=>!isPrivateLinkOnly(item)).map(publicArchiveValue);
 if(value&&typeof value==='object'){
  const out={};
  for(const [key,item] of Object.entries(value)){
   if(PRIVATE_KEYS.has(key))continue;
   if(isPrivateLinkOnly(item))continue;
   out[key]=publicArchiveValue(item);
  }
  return out;
 }
 return value;
}
export function publicArchiveEntry(entry){return {...publicArchiveValue(rewriteFiles(entry)),access:'granted'};}
export async function arenaFreeEnabled(){try{return (await operations()).settings.enabled.arenaFree===true;}catch{return false;}}
export async function archiveContent(grants=new Set()){
 const granted=grants.has(ARCHIVE_COURSE);
 let settings;try{settings=(await operations()).settings;}catch{if(!granted)return {entries:[],access:{granted:false}};}
 const allowed=granted||settings?.enabled?.arenaFree===true;
 if(!allowed)return {entries:[],access:{granted:false,arenaFree:false}};
 let edits={};try{edits=(await authPool().query("SELECT payload FROM learning.site_controls WHERE key='archive-edits'")).rows[0]?.payload||{};}catch(error){if(granted)throw error;}
 const archive=structuredClone(await archiveSnapshot(authPool()));archive.entries=withBurpBountyGuideEntry(normalizeArchiveEntries([...archive.entries.map(e=>({...e,...edits[e.id]})),...(Array.isArray(edits.__newEntries)?edits.__newEntries:[])]));
 if(!settings)settings=(await operations()).settings;if(!settings.enabled.videos)for(const e of archive.entries){for(const key of ['youtubeId','pendingYoutubeId','youtubeVideos','dailymotionVideos','videoUrl','recordingUrl'])delete e[key];e.videoStatus='maintenance';}
 const result={updatedAt:archive.updatedAt,title:'CyberNest',entries:archive.entries.map(e=>granted?{...rewriteFiles(e),access:'granted'}:publicArchiveEntry(e)),access:{courseId:ARCHIVE_COURSE,granted:allowed,arenaFree:settings.enabled.arenaFree===true,privateLinks:granted}};
 if(archive.syllabus){result.syllabus=structuredClone(archive.syllabus);if(granted)result.syllabus=rewriteFiles(result.syllabus);else{result.syllabus=publicArchiveValue(rewriteFiles(result.syllabus));delete result.syllabus.documentUrl;delete result.syllabus.sourceUrl;delete result.syllabus.originalPdfUrl;}}
 result.schedule={exceptions:[]};result.studyGuideAudit=granted?archive.studyGuideAudit:{};return result;
}
export async function vaultCatalog(grants=new Set()){const free=await arenaFreeEnabled();const {rows}=await authPool().query("SELECT id,serial,title,payload FROM learning.courses WHERE space='secret' AND COALESCE((payload->>'archived')::boolean,false)=false ORDER BY serial");const courses=rows.filter(({id})=>id!==ARCHIVE_COURSE||grants.has(ARCHIVE_COURSE)||free).map(({id,serial,title,payload})=>({id,serial,title,category:payload.category||'other',categories:payload.categories||[],description:(payload.description||'').slice(0,250),tags:payload.tags||[],url:'https://cybernest-learn.vercel.app/vault/#course/'+id,access:(grants.has(id)||(id===ARCHIVE_COURSE&&free))?'granted':'preview'}));if((free||grants.has(ARCHIVE_COURSE))&&!courses.some(c=>c.id===ARCHIVE_COURSE))courses.unshift({id:ARCHIVE_COURSE,serial:0,title:'Arena Web Security CEHF Batch 66 (Delta) — CyberNest Class Archive',category:'hacking',categories:['hacking'],description:'Arena CEHF Batch 66 Delta class recordings, notes, tools and resources.',tags:['Arena','CEHF','Batch 66','Delta','CyberNest','Arena Web Security','class archive'],url:'https://cybernest-learn.vercel.app/#classes',access:'granted'});return courses;}
export async function vaultCurriculum(courseId){const {settings}=await operations();const {rows}=await authPool().query('SELECT id,serial,title,payload FROM learning.lessons WHERE course_id=$1 ORDER BY serial',[courseId]);return {courseId,lessons:rows.map(r=>({...r.payload,id:r.id,serial:r.serial,title:r.title,...!settings.enabled.videos?{videos:[]}:{} ,...!settings.enabled.resources?{documents:[],tools:[]}:{} }))};}
export async function vaultPreview(courseId){const {rows}=await authPool().query("SELECT id,serial,title FROM learning.lessons WHERE course_id=$1 ORDER BY serial",[courseId]);return {courseId,access:'preview',lessons:rows.map(r=>({id:r.id,serial:r.serial,title:r.title,videos:[],documents:[],tools:[]}))};}
