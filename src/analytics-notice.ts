import {analyticsDisabled,disableAnalytics} from './analytics';

export function appendAnalyticsNotice(parent:HTMLElement){
 if(!import.meta.env.VITE_UMAMI_WEBSITE_ID?.trim())return;
 const details=document.createElement('details');details.className='analytics-notice';
 const summary=document.createElement('summary');summary.textContent='访问统计说明';
 const text=document.createElement('p');text.textContent='我们使用 Umami Cloud 统计展厅访问、浏览的画作与雕塑，以及作品介绍和加载错误，用于改善画廊。统计数据保存在美国区域，访客数为去重估算。不上传网址中的额外参数或原始错误日志，不录制屏幕、操作回放或连续移动轨迹。';
 const link=document.createElement('a');link.href='https://umami.is/privacy';link.target='_blank';link.rel='noreferrer';link.textContent='Umami 隐私说明 ↗';
 const button=document.createElement('button');button.type='button';
 const update=()=>{button.disabled=analyticsDisabled();button.textContent=button.disabled?'本浏览器已关闭统计':'关闭本浏览器的统计';};
 update();button.addEventListener('click',()=>{disableAnalytics();update();});
 const note=document.createElement('p');note.textContent='关闭设置与同域名下的名画项目共用；浏览器存储可用时，刷新后仍然生效。';
 details.append(summary,text,link,button,note);parent.append(details);
}
