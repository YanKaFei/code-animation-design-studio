const utf8 = new TextEncoder();
export function stableHash(...parts){let h=2166136261;for(const byte of utf8.encode(parts.join('|'))){h=Math.imul(h^byte,16777619)>>>0;}return h;}
const SOURCES={
 literal:s=>[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s.text)].map(x=>x.segment).filter(x=>x.trim()),
 tokenList:s=>s.tokens,
 generatedCode:s=>{const names=s.identifiers?.length?s.identifiers:['signal','frame','state','node'];return names.flatMap(n=>[n,'=',String(stableHash(n,s.seed??0)%97),'()',';', '{','}']);},
 symbols:s=>s.tokens?.length?s.tokens:['<>','[]','{}','+','—','○','·'],
 numbers:s=>Array.from({length:s.count??16},(_,i)=>String((s.start??0)+i*(s.step??1)).padStart(s.pad??2,'0')),
 mixed:s=>s.sources.flatMap(resolveFieldContent)
};
export function resolveFieldContent(source){if(!source||!Object.hasOwn(SOURCES,source.type))throw Error('Unknown FieldContentSource');const tokens=SOURCES[source.type](source);if(!Array.isArray(tokens)||!tokens.length||tokens.some(t=>typeof t!=='string'||!t.trim()))throw Error('FieldContentSource must produce nonempty tokens');return tokens;}
