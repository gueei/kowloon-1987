const paths={
 sound:'<path d="M11 4 5.6 9H2.5v6h3.1l5.4 5zM15 8q4 4 0 8M18 4.5q7.5 7.5 0 15"/>',
 mute:'<path d="M11 4 5.6 9H2.5v6h3.1l5.4 5zM16 9l6 6m0-6-6 6"/>',
 snap:'<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M8 8l-4 4 4 4m8-8 4 4-4 4M12 7v10"/>',
 bag:'<path d="M5 20.6h14a2 2 0 0 0 2-2L20 8c-.2-1.5-1-2.5-2.3-2.5H6.3C5 5.5 4.2 6.5 4 8L3 18.6a2 2 0 0 0 2 2ZM8.5 5.4V4a1.5 1.5 0 0 1 1.6-1.5h3.8A1.5 1.5 0 0 1 15.5 4v1.4M4 11q8 3 16 0M10 12.5v2.1h4v-2.1"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 bulb:'<path d="M9 17h6c.5-3.2 4-4.5 4-8a7 7 0 1 0-14 0c0 3.5 3.5 4.8 4 8ZM9.5 20h5M11 22h2M12 17v-6l2.1-2M12 11 10 9"/>',
 mouse:'<rect x="5.3" y="2" width="13.4" height="20" rx="6.7"/><path d="M12 6v4"/>',
 back:'<path d="M20.5 12H3.5m7-7-7 7 7 7"/>',left:'<path d="m15.5 5-7 7 7 7"/>',right:'<path d="m8.5 5 7 7-7 7"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 reset:'<path d="M3.5 4v6h6m-6-1a9 9 0 1 1 .7 8"/>',
 duck:'<circle cx="16" cy="5" r="2.3"/><path d="m8 21 6-5-8-2.5L11 8l4 4 5 1m-9 6h8M4 6l2 2 2-2M6 8V2"/>',
 hand:'<path d="M8 12V4.7a1.6 1.6 0 0 1 3.2 0V11 3.6a1.6 1.6 0 0 1 3.2 0v7.7-5a1.6 1.6 0 0 1 3.2 0v6-3.5a1.5 1.5 0 0 1 3 0v6c0 5.2-3.4 7.1-7 7.1-3.4 0-5.2-1-7.3-4L3 13a1.75 1.75 0 0 1 2.6-2.3L8 13z"/>',
 tag:'<path d="M3 3h9l9 9-9 9-9-9Z"/><circle cx="8" cy="8" r="1.3"/>',
 note:'<path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h4"/>'
}
export const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">'+paths[k]+'</svg>'
export function icons(){
 for(let [id,key] of Object.entries({sound:'sound',snap:'snap',bag:'bag',settings:'menu',hint:'bulb',mouseIcon:'mouse',turnLeft:'left',turnRight:'right',zoomIn:'plus',zoomOut:'minus',resetView:'reset',close:'close',duck:'duck',interact:'hand'}))document.getElementById(id).insertAdjacentHTML('afterbegin',icon(key))
 document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon))
}
