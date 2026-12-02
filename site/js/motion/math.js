export const clamp = n => Math.max(0,Math.min(1,n));
export const frameAt = (progress,count) => Math.round(clamp(progress)*(count-1));
export const chapterAt = (progress,chapters) => Math.max(0,chapters.findLastIndex(c=>clamp(progress)>=c.start));
export function fitRect(w,h,iw,ih,contain=false){
  const s=(contain?Math.min:Math.max)(w/iw,h/ih), dw=iw*s,dh=ih*s;
  return [(w-dw)/2,(h-dh)/2,dw,dh];
}

// The overview occupies the first part of the scroll, keeping frame zero visible.
export const OVERVIEW_HOLD = 0.14;
export const sceneProgress = progress => clamp((progress - OVERVIEW_HOLD) / (1 - OVERVIEW_HOLD));
export const pageProgress = progress => OVERVIEW_HOLD + clamp(progress) * (1 - OVERVIEW_HOLD);
