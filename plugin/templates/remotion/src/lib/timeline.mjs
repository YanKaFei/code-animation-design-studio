import {compileMotionIR,isReferenceScene} from './motion-ir.mjs';
import {validateScore} from './motion-score.mjs';
import {studioTransitionTypes} from './studio-transitions.mjs';
import {validateStudioPost} from './studio-post.mjs';
export const FORMAT_VERSION = 2;
const text = (v) => typeof v === 'string' && v.trim().length > 0;
export function localAsset(v) {
  return typeof v === 'string' && v.length > 0 && !v.startsWith('/') &&
    !v.includes('\\') && !v.includes(':') && !v.split('/').some(s => s === '..' || s === '' || s === '.');
}
export function validateFilm(film,{skipMotionIR=false}={}) {
  if (!film || film.version !== FORMAT_VERSION) throw Error('Expected film.version = 2');
  if (!text(film.title) || !text(film.seed)) throw Error('title and seed are required');
  if (!Number.isInteger(film.fps) || film.fps < 12 || film.fps > 120) throw Error('fps must be an integer in 12..120');
  for (const k of ['width', 'height']) if (!Number.isInteger(film[k]) || film[k] < 240 || film[k] > 7680 || film[k] % 2) throw Error(k + ' must be even, in 240..7680');
  for (const k of ['background', 'ink', 'accent', 'muted']) if (!/^#[\da-f]{6}$/i.test(film.palette?.[k] ?? '')) throw Error('Expected palette.' + k + ' as #RRGGBB');
  if (!Array.isArray(film.shots) || film.shots.length === 0) throw Error('At least one authored shot is required');
  if (film.audio != null && !localAsset(film.audio)) throw Error('audio must be a contained public/ asset path');
  if (film.captions != null && !localAsset(film.captions)) throw Error('captions must be a contained public/ asset path');
  if (!Number.isFinite(film.bpm) || film.bpm < 40 || film.bpm > 240) throw Error('bpm must be in 40..240');
  const ids = new Set();
  film.shots.forEach((s, i) => {
    if (!text(s.id) || ids.has(s.id)) throw Error('Shot IDs must be nonempty and unique');
    ids.add(s.id);
    if (!/^[A-Z][A-Za-z0-9]*$/.test(s.component ?? '')) throw Error('Shot component must name a React component');
    if (!Number.isInteger(s.durationFrames) || s.durationFrames < 2) throw Error(s.id + ': durationFrames must be >=2');
    for (const k of ['information', 'action', 'handoff']) if (!text(s[k])) throw Error(s.id + ': ' + k + ' is required');
    if (!['cut', 'wipe', 'fade', 'push', 'iris', 'zoom',...studioTransitionTypes].includes(s.transition?.type)) throw Error(s.id + ': unsupported transition type');
    if(s.finish!==undefined)validateStudioPost(s.finish);
    const t = s.transition.frames;
    if (!Number.isInteger(t) || t < 0 || (s.transition.type === 'cut' && t !== 0) || (s.transition.type !== 'cut' && t < 1)) throw Error(s.id + ': invalid transition frames');
    if (i === 0 && t !== 0) throw Error('First shot must start with a cut');
    // Prevent three-way overlap and leave a separately budgeted reading hold.
    const next = film.shots[i + 1]?.transition?.frames ?? 0;
    if (t + next >= s.durationFrames) throw Error(s.id + ': transitions consume the shot');
    if (i && t >= film.shots[i - 1].durationFrames) throw Error(s.id + ': transition exceeds previous shot');
    if (!Number.isInteger(s.holdFrames) || s.holdFrames < 0 || s.holdFrames > s.durationFrames - t - next) throw Error(s.id + ': holdFrames exceeds clear reading window');
    if (s.narration != null && typeof s.narration !== 'string') throw Error(s.id + ': narration must be text');
    if (!s.props || typeof s.props !== 'object' || Array.isArray(s.props)) throw Error(s.id + ': props must be an object');
  });
  if (film.safeArea != null && (!Number.isFinite(film.safeArea) || film.safeArea < .02 || film.safeArea > .2)) throw Error('safeArea must be .02.. .2');
  validateScore(film.score,film.shots.reduce((n,s)=>n+s.durationFrames-s.transition.frames,0));
  if(!skipMotionIR){
    if(film.motionIR)compileMotionIR(film.motionIR,film);
    else if(film.shots.some(s=>isReferenceScene(s.component)))throw Error('Reference scene requires MotionIR renderer ownership');
  }
  return film;
}
export function resolveTimeline(film,options) {
  validateFilm(film,options);
  let cursor = 0;
  return film.shots.map((shot, index) => {
    const from = cursor - shot.transition.frames;
    cursor = from + shot.durationFrames;
    return {...shot, index, from, end: cursor};
  });
}
export const filmDuration = film => resolveTimeline(film).at(-1).end;
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const easeOut = v => 1 - (1 - clamp(v)) ** 3;
