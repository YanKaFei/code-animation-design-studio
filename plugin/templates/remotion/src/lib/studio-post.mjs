// Optional film finishing for luminous, analogue or terminal shots. Authored per shot, never random.
export function validateStudioPost(p){
 if(!p||typeof p!=='object'||Array.isArray(p)||Object.entries(p).some(([k,v])=>!Object.hasOwn(limits,k)||!Number.isFinite(v)||v<limits[k][0]||v>limits[k][1]||(k==='seed'&&!Number.isInteger(v))))throw Error('Invalid studio post finish');
 return p;
}
const limits={bloom:[0,.65],halation:[0,.6],radius:[.5,18],channelShift:[0,5],grain:[0,.32],scanline:[0,.3],seed:[1,9999]};
/** @returns {{bloom:number,halation:number,radius:number,channelShift:number,grain:number,scanline:number,seed:number}} */
export function studioPostControls(p){
 validateStudioPost(p);
 return {...{bloom:0,halation:0,radius:5,channelShift:0,grain:0,scanline:0,seed:127},...p};
}
