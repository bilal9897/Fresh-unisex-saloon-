// Node 20+; dependency-free SEO regression audit. Run: node scripts/seo-audit.mjs
// Optional live check: node scripts/seo-audit.mjs --live
import {readFile} from 'node:fs/promises';
const read = p => readFile(new URL('../'+p,import.meta.url),'utf8');
const [html,robots,sitemap,app]=await Promise.all(['index.html','public/robots.txt','public/sitemap.xml','src/App.tsx'].map(read));
const issues=[];
const notes=[];
const assert=(ok,msg)=>{if(!ok)issues.push(msg);};
const canonical=html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1];
assert(canonical,'Missing canonical URL');
const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const origin=canonical?new URL(canonical).origin:'';
assert(urls.length>0,'Empty sitemap');
assert(urls.every(u=>new URL(u).origin===origin),'Sitemap contains noncanonical domains');
assert(robots.includes('Sitemap: '+origin+'/sitemap.xml'),'robots.txt sitemap differs from canonical');
const routes=[...app.matchAll(/<Route\s+path="([^"]+)"/g)].map(m=>m[1]).filter(x=>!x.includes('*'));
for(const route of routes) assert(urls.some(url=>new URL(url).pathname.replace(/\/$/,'')===route.replace(/\/$/,'')),'Route missing from sitemap: '+route);
assert(/<title>[^<]+<\/title>/i.test(html),'No title');
assert(/<meta\s+name="description"\s+content="[^"]+"/i.test(html),'No meta description');
for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
 try { const d=JSON.parse(match[1]); assert(d['@context']==='https://schema.org','Invalid schema context'); assert(new URL(d.url).origin===origin,'Structured data domain differs'); } catch(e){issues.push('Invalid local business JSON-LD: '+e.message);}
}
if(/id="root"><\/div>/.test(html))notes.push('SPA HTML has no rendered page content: migrate to prerendered/static route HTML for crawl reliability.');
if(routes.length<=3)notes.push('Only '+routes.length+' explicit routes: add genuinely useful service-specific pages.');
if(process.argv.includes('--live') && origin){
 for(const path of ['/', '/robots.txt','/sitemap.xml', ...routes.filter(r=>r!=='/')]){
  try{const r=await fetch(origin+path,{signal:AbortSignal.timeout(15000),redirect:'follow'});assert(r.ok,'Live HTTP '+r.status+' '+path);assert(new URL(r.url).origin===origin,'Unexpected live final domain: '+r.url);notes.push('Live '+path+' -> '+r.status+' '+r.url);}
  catch(e){issues.push('Live check failed '+path+': '+e.message);}
 }
}
console.log(JSON.stringify({canonical, routes, sitemapUrls:urls, issues, notes},null,2));if(issues.length)process.exitCode=1;
