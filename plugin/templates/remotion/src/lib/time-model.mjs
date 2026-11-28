// Explicit wrappers: plain numbers are not accepted at time-space boundaries.
const tagged=(space,value)=>{if(!Number.isFinite(value))throw Error('Time must be finite');return Object.freeze({space,value});};
export const globalFrame=value=>tagged('global',value);
export const localFrame=value=>tagged('local',value);
export const seconds=value=>tagged('seconds',value);
const read=(time,space)=>{if(!time||time.space!==space||!Number.isFinite(time.value))throw Error('Expected explicit '+space+' time');return time.value;};
const rate=fps=>{if(!Number.isFinite(fps)||fps<=0)throw Error('fps must be positive');return fps;};
export const globalFrameToSeconds=(frame,fps)=>seconds(read(frame,'global')/rate(fps));
// Nearest frame: Math.round(seconds * fps). No clamping; callers validate ranges.
export const secondsToGlobalFrame=(time,fps)=>globalFrame(Math.round(read(time,'seconds')*rate(fps)));
export function shotStartGlobalFrame(shot){if(!Number.isInteger(shot.from)||shot.from<0)throw Error('A resolved shot.from is required');return globalFrame(shot.from);}
export function shotEndGlobalFrame(shot){if(!Number.isInteger(shot.durationFrames)||shot.durationFrames<2)throw Error('Invalid shot duration');return globalFrame(shotStartGlobalFrame(shot).value+shot.durationFrames);}
export const globalToLocalFrame=(frame,shot)=>localFrame(read(frame,'global')-shotStartGlobalFrame(shot).value);
export const localToGlobalFrame=(frame,shot)=>globalFrame(read(frame,'local')+shotStartGlobalFrame(shot).value);
export const shotProgress=(frame,shot)=>Math.max(0,Math.min(1,globalToLocalFrame(frame,shot).value/(shot.durationFrames-1)));
