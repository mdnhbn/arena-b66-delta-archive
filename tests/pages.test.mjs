import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const nav=[['Home','/'],['About','/about'],['Services','/services'],['Courses','/courses'],['Course Library','/vault/'],['Contact','/contact']];
test('each nav item is a separate page with full nav and banner slots',()=>{
 for(const slug of ['about','services','courses','contact']){
  const html=read(slug+'.html');
  assert.match(html,new RegExp(`<title>[^<]*· CyberNest</title>`),slug);
  assert.match(html,new RegExp(`rel="canonical" href="https://cybernest-learn.vercel.app/${slug}"`),slug);
  for(const[label,href]of nav)assert.ok(html.includes(`href="${href}"`),slug+' '+label);
  assert.ok(html.includes(`href="/${slug}" aria-current="page"`),slug+' current');
  assert.match(html,/data-ad-position="middle"/,slug+' banner middle');
  assert.match(html,/data-ad-position="footer"/,slug+' banner footer');
  assert.match(html,/ads\/controller\.js/,slug+' ads controller');
 }
 const home=read('index.html');
 for(const[label,href]of nav)assert.ok(home.includes(`href="${href}"`),'home '+label);
 assert.ok(!home.includes('href="/#about-home"')&&!home.includes('href="#contact"'),'home nav not anchors');
 const vault=read('vault/index.html');
 for(const[label,href]of nav)assert.ok(vault.includes(`href="${href}"`),'vault '+label);
});
test('routes, build and sitemap include separate pages',()=>{
 const v=JSON.parse(read('vercel.json'));
 for(const slug of ['about','services','courses','contact'])
  assert.ok(v.rewrites.some(x=>x.source==='/'+slug&&x.destination==='/'+slug+'.html'),slug);
 assert.ok(v.redirects.some(x=>x.source==='/course-library'&&x.destination==='/vault/'));
 const build=read('scripts/build.mjs');
 for(const f of ['about.html','services.html','courses.html','contact.html','pages.css','courses-page.js'])assert.ok(build.includes("'"+f+"'"),f);
 const map=read('sitemap.xml');
 for(const slug of ['about','services','courses','contact'])assert.ok(map.includes('https://cybernest-learn.vercel.app/'+slug),slug);
});
test('courses page renders catalog, arena free and others paid preserved',()=>{
 const html=read('courses.html'),catalog=read('catalog.js');
 assert.match(html,/id="courses-root"/);assert.match(html,/courses-page\.js/);
 assert.match(catalog,/render\(mode='home'\)/);assert.match(catalog,/renderCourses/);
 assert.match(catalog,/arena\?'Free course'/);assert.match(catalog,/'Paid course'/);
 assert.match(catalog,/arena-web-security-cover\.png/);assert.match(catalog,/Arena Web Security — CEHF Batch 66 Delta, free course/);assert.match(catalog,/Start free/);
 assert.match(html,/Arena Web Security is free for everyone/);
 assert.match(html,/other courses remain paid/);
});
test('legacy home anchors redirect to separate pages',()=>{
 const app=read('app.js');
 assert.match(app,/legacyPages=\{'about-home':'\/about','services-home':'\/services','courses-home':'\/courses','contact':'\/contact'\}/);
});
