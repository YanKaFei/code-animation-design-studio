export type Palette = {background: string; ink: string; accent: string; muted: string};
export type StudioPostSpec = {bloom?:number;halation?:number;radius?:number;channelShift?:number;grain?:number;scanline?:number;seed?:number};
export type Shot = {id: string; component: string; durationFrames: number; holdFrames: number; information: string; action: string; handoff: string; narration?: string; finish?:StudioPostSpec; transition: {type: 'cut'|'wipe'|'fade'|'push'|'iris'|'zoom'|'lens-reveal'|'pixel-relay'|'collage-panels'|'diagonal-wedge'|'soft-push'|'sheet-turn'; frames: number}; props: Record<string, any>};
export type MotionScore = {events:{id:string;start:number;peak:number;end:number;sound:'hit'|'rise'|'tick'|'release';purpose?:string}[];camera:{frame:number;x:number;y:number;scale:number;roll:number}[]};
export type Film = {version: 2; title: string; seed: string; fps: number; width: number; height: number; bpm: number; palette: Palette; shots: Shot[]; safeArea?: number; audio?: string; captions?: string;score?:MotionScore;motionIR?:import('./lib/motion-ir.mjs').MotionIR};
export type ShotProps = {shot: Shot & {from:number}; film: Film; compiledMotionIR?:import('./lib/motion-ir.mjs').CompiledMotionIR|null};
export type Caption = {text: string; startMs: number; endMs: number; timestampMs: number|null; confidence: number|null};
