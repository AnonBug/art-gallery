export function registrationLink(){
 const link=document.createElement('a');
 link.href='https://beian.miit.gov.cn/';
 link.target='_blank';link.rel='noopener noreferrer';
 link.className='registration';link.textContent='豫ICP备2026061510号-1';
 return link;
}
