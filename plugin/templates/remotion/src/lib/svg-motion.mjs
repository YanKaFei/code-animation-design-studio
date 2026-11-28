// Frame-clock adapters for SamHerbert/SVG-Loaders (MIT, vendor/LICENSE-SVG-Loaders.md).
// Browser SMIL is deliberately replaced by numeric attributes at the requested frame.
export function cycleValues(values, frame, fps, {durationSeconds = 1, beginSeconds = 0, initial = values[0]} = {}) {
  if (!Array.isArray(values) || values.length < 2 || values.some(v => !Number.isFinite(v))) throw Error('Numeric keyframes required');
  if (!Number.isFinite(frame) || !Number.isFinite(fps) || fps <= 0 || !Number.isFinite(durationSeconds) || durationSeconds <= 0 || !Number.isFinite(beginSeconds)) throw Error('Invalid frame clock');
  const t = frame / fps - beginSeconds;
  if (t < 0) return initial;
  const phase = (t % durationSeconds) / durationSeconds;
  const x = phase * (values.length - 1), i = Math.min(values.length - 2, Math.floor(x));
  return values[i] + (values[i + 1] - values[i]) * (x - i);
}
export function dotState(frame, fps, index) {
  const invert = index === 1;
  return {radius: cycleValues(invert ? [9, 15, 9] : [15, 9, 15], frame, fps, {durationSeconds: .8}),
    opacity: cycleValues(invert ? [.5, 1, .5] : [1, .5, 1], frame, fps, {durationSeconds: .8})};
}
export function barState(frame, fps, index) {
  const beginSeconds = [.5, .25, 0, .25, .5][index];
  if (beginSeconds === undefined) throw Error('bars index must be 0..4');
  return {
    height: cycleValues([120, 110, 100, 90, 80, 70, 60, 50, 40, 140, 120], frame, fps, {beginSeconds, initial: index === 2 ? 140 : 120}),
    y: cycleValues([10, 15, 20, 25, 30, 35, 40, 45, 50, 0, 10], frame, fps, {beginSeconds, initial: index === 2 ? 0 : 10}),
  };
}
export const spinAngle = (frame, fps) => ((frame / fps % .9 + .9) % .9) / .9 * 360;
