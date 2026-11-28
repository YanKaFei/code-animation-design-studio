export const CAPABILITY_ID = 'structured-information-field';
export const PHRASE_ID = 'MAKE_ROOM_FOR_ANCHOR';
export const VISUAL_ROLES = Object.freeze(['carrier','support','fieldMaterial','readingTarget','anchor','boundary']);
export const CONSTRAINTS = Object.freeze(['makeRoomFor','avoid','frame','align','surround','anchorTo']);
export const GRAMMAR = Object.freeze({
 id:CAPABILITY_ID,
 phrase:PHRASE_ID,
 stages:['fieldContinuation','anticipation','laneReorganization','readingSpaceGrowth','anchorEntrance','supportStabilization'],
 roleHandoff:{field:['carrier','support'],anchor:['anchor','readingTarget'],region:['boundary','readingTarget']},
 relationships:{makeRoomFor:'field yields to a growing reading region',avoid:'glyphs avoid the anchor box',frame:'outer lanes remain visible',align:'anchor lies within reading region',surround:'clusters surround the region',anchorTo:'region follows anchor'}
});
