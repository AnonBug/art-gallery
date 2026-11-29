import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';

const source=await fs.readFile(new URL('../src/analytics.ts',import.meta.url),'utf8');
const page=id=>({url:`/art-gallery/#/halls/${id}`,title:`${id} · 漫览画廊`});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(options={}){
 const env={PROD:true,VITE_UMAMI_WEBSITE_ID:'test-website',VITE_UMAMI_SCRIPT_URL:'https://cloud.umami.is/script.js',VITE_UMAMI_DOMAINS:'anonbug.github.io',...options.env};
 const code=ts.transpileModule(source.replaceAll('import.meta.env',JSON.stringify(env)),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const scripts=[],payloads=[],timers=new Map(),storage=new Map(options.disabled?[['umami.disabled','1']]:[]);
 const location={hostname:options.hostname??'anonbug.github.io',origin:'https://anonbug.github.io'};
 const window={location,setTimeout:fn=>{const id=timers.size+1;timers.set(id,fn);return id;}};
 const document={referrer:options.referrer??'https://example.org/path?private=secret',createElement:()=>({dataset:{}}),head:{append:s=>scripts.push(s)}};
 const exports={};
 vm.runInNewContext(code,{exports,window,document,location,URL,navigator:{doNotTrack:options.dnt},localStorage:{getItem:key=>{if(options.storageFails)throw Error('storage denied');return storage.get(key);},setItem:(key,value)=>{if(options.storageFails)throw Error('storage denied');storage.set(key,value);}},clearTimeout:id=>timers.delete(id)});
 const load=(track=make=>{payloads.push(JSON.parse(JSON.stringify(make({url:'/raw?private=secret',title:'unsafe title',referrer:'unsafe referrer',website:'test-website'}))));})=>{window.umami={track};scripts[0].onload();};
 return {...exports,scripts,payloads,timers,storage,load};
}

test('仅正式环境、配置域名、HTTPS 且未退出的访客加载统计脚本',async()=>{
 for(const options of [{env:{PROD:false}},{env:{VITE_UMAMI_WEBSITE_ID:''}},{env:{VITE_UMAMI_SCRIPT_URL:''}},{env:{VITE_UMAMI_SCRIPT_URL:'http://unsafe.test/script.js'}},{hostname:'localhost'},{dnt:'1'},{disabled:true}]){
  const a=fixture(options);a.trackPage(page('rembrandt'));await tick();assert.equal(a.scripts.length,0,JSON.stringify(options));
 }
 const a=fixture();a.trackPage(page('rembrandt'));assert.equal(a.scripts.length,1);
 assert.equal(a.scripts[0].dataset.autoTrack,'false');assert.equal(a.scripts[0].dataset.doNotTrack,'true');
 assert.equal(a.scripts[0].dataset.websiteId,'test-website');assert.equal(a.scripts[0].dataset.domains,'anonbug.github.io');
 a.load();await tick();assert.equal(a.payloads.length,1);assert.equal(a.timers.size,0);
});

test('去掉额外网址参数；重复状态不计数，真实返回计数，异步事件保留触发页面',async()=>{
 const a=fixture();a.trackPage(page('rembrandt'));a.trackPage(page('rembrandt'));
 a.trackGalleryEvent('gallery_hall_select',{hall:'达芬奇厅'});a.trackPage(page('leonardo'));a.trackPage(page('rembrandt'));
 a.load();await tick();assert.equal(a.payloads.length,4);assert.equal(a.scripts.length,1);
 assert.equal(a.payloads[0].url,page('rembrandt').url);assert.equal(a.payloads[0].title,page('rembrandt').title);
 assert.equal(a.payloads[0].referrer,'https://example.org');
 assert.equal(a.payloads[1].name,'gallery_hall_select');assert.equal(a.payloads[1].url,page('rembrandt').url);
 assert.equal(a.payloads[2].referrer,page('rembrandt').url);assert.equal(a.payloads[3].referrer,page('leonardo').url);
 assert.ok(!JSON.stringify(a.payloads).includes('secret'));
});

test('同域来源不泄露名画项目的路径、查询和片段',async()=>{
 const a=fixture({referrer:'https://anonbug.github.io/where-is-art/?q=secret#private'});a.trackPage(page('rembrandt'));a.load();await tick();
 assert.equal(a.payloads[0].referrer,'');
});

test('事件只允许固定字段和有限数值，不上报原始错误或资源 URL',async()=>{
 const a=fixture();a.trackPage(page('rembrandt'));
 a.trackGalleryEvent('gallery_viewer_error',{kind:'artwork',artwork:'浪子回头 [prodigal]',stage:'tile',status:503,error:'private error',url:'https://asset.test/private',source:{secret:true},hall:Infinity});
 a.load();await tick();assert.deepEqual(a.payloads[1].data,{kind:'artwork',artwork:'浪子回头 [prodigal]',stage:'tile',status:503});
});

test('加载期间退出阻止排队和未来请求；存储不可用时本次退出仍生效',async()=>{
 for(const storageFails of [false,true]){
  const a=fixture({storageFails});a.trackPage(page('rembrandt'));a.disableAnalytics();assert.equal(a.analyticsDisabled(),true);
  a.load();a.trackPage(page('leonardo'));a.trackGalleryEvent('gallery_enter');await tick();assert.equal(a.payloads.length,0);
  if(!storageFails)assert.equal(a.storage.get('umami.disabled'),'1');
 }
});

test('脚本失败或超时静默降级；上报失败后后续上报仍可执行',async()=>{
 for(const failure of ['error','timeout']){
  const a=fixture();a.trackPage(page('rembrandt'));
  if(failure==='error')a.scripts[0].onerror();else [...a.timers.values()][0]();
  a.trackPage(page('leonardo'));await tick();assert.equal(a.payloads.length,0);assert.equal(a.timers.size,0);
 }
 const a=fixture();a.trackPage(page('rembrandt'));a.trackPage(page('leonardo'));
 let attempts=0;a.load(()=>{if(++attempts===1)return Promise.reject(Error('offline'));});await tick();assert.equal(attempts,2);
});

test('统计脚本挂起期间队列有上限，恢复后可继续上报',async()=>{
 const a=fixture();for(let i=0;i<35;i++)a.trackPage(page(String(i)));
 a.load();await tick();assert.equal(a.payloads.length,20);
 a.trackGalleryEvent('gallery_help_open');await tick();assert.equal(a.payloads.length,21);
});
