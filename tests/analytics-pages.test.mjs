import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';
import {rooms} from '../src/museum-layout.mjs';

const artworks=JSON.parse(await fs.readFile(new URL('../src/data/artworks.json',import.meta.url),'utf8'));
const sculptures=JSON.parse(await fs.readFile(new URL('../src/data/sculptures.json',import.meta.url),'utf8'));
const source=await fs.readFile(new URL('../src/analytics-pages.ts',import.meta.url),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
const exports={};
const modules={'./data/artworks.json':artworks,'./data/sculptures.json':sculptures,'./museum-layout.mjs':{rooms}};
vm.runInNewContext(code,{exports,require:id=>modules[id],queueMicrotask});
const {analyticsPage,createPageReporter,exhibitLabel,hallLabel}=exports;

test('展厅、作品和雕塑只用已知目录标识，额外参数不能进入统计网址',()=>{
 for(const r of rooms)assert.equal(analyticsPage({room:r.id}).url,`/art-gallery/#/halls/${r.id}`);
 for(const a of artworks)assert.equal(analyticsPage({artwork:a.id}).url,`/art-gallery/#/artworks/${a.id}/view`);
 for(const s of sculptures)assert.equal(analyticsPage({sculpture:s.id}).url,`/art-gallery/#/sculptures/${s.id}/view`);
 for(const state of [{room:'private'},{artwork:'prodigal?secret=yes'},{sculpture:'nefertiti#private'},{info:{kind:'artwork',id:'secret'}}])assert.equal(analyticsPage(state),undefined);
 assert.equal(exhibitLabel('artwork','prodigal'),'浪子回头 [prodigal]');assert.equal(hallLabel('unknown'),undefined);
});

test('查看器里的介绍不额外计页面；展厅展签介绍、关闭返回及展厅选择可区分',()=>{
 const info={kind:'artwork',id:'prodigal'};
 assert.equal(analyticsPage({room:'rembrandt',info}).url,'/art-gallery/#/artworks/prodigal/info');
 assert.equal(analyticsPage({artwork:'prodigal',info}).url,'/art-gallery/#/artworks/prodigal/view');
 assert.equal(analyticsPage({sculpture:'nefertiti',info:{kind:'sculpture',id:'nefertiti'}}).url,'/art-gallery/#/sculptures/nefertiti/view');
 assert.equal(analyticsPage({room:'rembrandt',info:null}).url,'/art-gallery/#/halls/rembrandt');
 assert.equal(analyticsPage({room:'rembrandt',halls:true}).url,'/art-gallery/#/halls');
});

test('关闭展厅面板并切换展厅只计最终页面，避免中间旧展厅虚增浏览量',async()=>{
 let state={room:'rembrandt',halls:true};const pages=[];
 const report=createPageReporter(()=>state,p=>pages.push(p.url));
 report();await Promise.resolve();state={room:'rembrandt'};report();state={room:'leonardo'};report();await Promise.resolve();
 assert.deepEqual(pages,['/art-gallery/#/halls','/art-gallery/#/halls/leonardo']);
});
