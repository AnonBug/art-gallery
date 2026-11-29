import artworks from './data/artworks.json';
import sculptures from './data/sculptures.json';
import {rooms} from './museum-layout.mjs';
import type {AnalyticsPage} from './analytics';

export interface AnalyticsState {
 room?:string;
 artwork?:string;
 sculpture?:string;
 halls?:boolean;
 info?:{kind:'artwork'|'sculpture';id:string}|null;
}
const page=(path:string,title:string):AnalyticsPage=>({url:`/art-gallery/#${path}`,title:`${title} · 漫览画廊`});
export const hallLabel=(id:string)=>rooms.find(room=>room.id===id)?.name;
export function exhibitLabel(kind:'artwork'|'sculpture',id:string){
 const work=(kind==='artwork'?artworks:sculptures).find(work=>work.id===id);
 return work?`${work.title} [${work.id}]`:undefined;
}

// Only known gallery entities can become analytics paths. Overlays and zoom
// stay on the underlying viewer; returning to the hall is a new pageview.
export function analyticsPage(state:AnalyticsState):AnalyticsPage|undefined {
 if(state.halls)return page('/halls','展厅选择');
 if(state.artwork){
  const work=artworks.find(work=>work.id===state.artwork);
  return work&&page(`/artworks/${work.id}/view`,`高清看画｜${work.title}`);
 }
 if(state.sculpture){
  const work=sculptures.find(work=>work.id===state.sculpture);
  return work&&page(`/sculptures/${work.id}/view`,`雕塑细看｜${work.title}`);
 }
 if(state.info){
  const {kind,id}=state.info,work=(kind==='artwork'?artworks:sculptures).find(work=>work.id===id);
  return work&&page(`/${kind==='artwork'?'artworks':'sculptures'}/${work.id}/info`,`作品介绍｜${work.title}`);
 }
 const room=rooms.find(room=>room.id===state.room);
 return room&&page(`/halls/${room.id}`,room.name);
}

// Opening/closing overlays and changing halls can update several components
// synchronously. Report only the final visible page, not intermediate states.
export function createPageReporter(read:()=>AnalyticsState,report:(page:AnalyticsPage)=>void){
 let scheduled=false;
 return ()=>{
  if(scheduled)return;
  scheduled=true;
  queueMicrotask(()=>{scheduled=false;const current=analyticsPage(read());if(current)report(current);});
 };
}
