import {mkdir,copyFile,cp,rm} from 'node:fs/promises';
import path from 'node:path';
import {existsSync} from 'node:fs';
import {assertSafePublicTree} from './public-safety.mjs';
import {assertRepositorySafety} from './repository-safety.mjs';
const workspace=path.resolve('.'),output=path.resolve('public');
assertRepositorySafety(workspace);
if(path.dirname(output)!==workspace||path.basename(output)!=='public')throw Error('Unexpected build output');
await rm(output,{recursive:true,force:true});await mkdir(output,{recursive:true});
for(const file of ['language.js','language.css','index.html','about.html','services.html','courses.html','contact.html','pages.css','courses-page.js','privacy.html','privacy.css','app.js','theme.js','style.css','modern.css','modern.js','learning-library.css','learning-library.js','academy.css','themes.css','account.js','checkout.js','catalog.js','admin-ui.js','admin-secret.js','admin-curriculum.js','admin-enrollments.js','admin-operations.js','admin-managed.js','admin-history.js','admin-integrations.js','admin-campaigns.js','ad-campaigns.js','admin-team.js','admin-permissions.js','activity.js','site-operations.js','admin-ui.css','robots.txt','sitemap.xml','sw.js'])await copyFile(file,path.join(output,file));
if(existsSync('assets')){await assertSafePublicTree('assets');await cp('assets',path.join(output,'assets'),{recursive:true});}
await copyFile('scripts/og-image.b64.txt',path.join(output,'.og.b64'));const{readFile,writeFile,unlink}=await import('node:fs/promises');await writeFile(path.join(output,'og-image.png'),Buffer.from((await readFile(path.join(output,'.og.b64'),'utf8')).replace(/\s/g,''),'base64'));await unlink(path.join(output,'.og.b64'));
await mkdir(path.join(output,'assets'),{recursive:true});await writeFile(path.join(output,'assets','arena-web-security-cover.png'),Buffer.from((await readFile('scripts/arena-cover.b64.txt','utf8')).replace(/\s/g,''),'base64'));
await mkdir(path.join(output,'vault'),{recursive:true});
for(const file of ['index.html','app.js','course-player.css','course-player.js','icon.svg','learning-library.css','learning-library.js','library-theme.js','portal-controls.js','readable.css','style.css'])await copyFile(path.join('vault',file),path.join(output,'vault',file));
await mkdir(path.join(output,'ads'),{recursive:true});await copyFile('ads/controller.js',path.join(output,'ads/controller.js'));
// Cache-bust local CSS/JS references with a content hash so browsers never
// keep stale styles/scripts after a deploy (preview vs live mismatch).
const {createHash}=await import('node:crypto');
for(const rel of ['index.html','about.html','services.html','courses.html','contact.html','vault/index.html','privacy.html']){
 const file=path.join(output,rel); if(!existsSync(file))continue;
 let html=await readFile(file,'utf8');
 const refs=[...html.matchAll(/(?:href|src)="([^"]+\.(?:css|js))"/g)].map(m=>m[1]);
 for(const ref of new Set(refs)){
  if(/^(?:https?:)?\/\//.test(ref))continue;
  const asset=ref.startsWith('/')?path.join(output,ref.slice(1)):path.join(path.dirname(file),ref);
  if(!existsSync(asset))continue;
  const hash=createHash('sha256').update(await readFile(asset)).digest('hex').slice(0,10);
  html=html.split('"'+ref+'"').join('"'+ref+'?v='+hash+'"');
 }
 await writeFile(file,html);
}
await assertSafePublicTree(output);
console.log('Built previews and shared account UI. Full data, course files and server code are excluded from static output.');
