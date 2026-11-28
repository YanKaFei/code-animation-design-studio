from pathlib import Path
import math,array,wave,json,hashlib
import argparse
parser=argparse.ArgumentParser();parser.add_argument('--output',required=True);args=parser.parse_args()
p=Path(args.output);p.mkdir(parents=True,exist_ok=True)
sr=22050;n=sr*8
beats=[1+i*.5 for i in range(14)]
def wav(name,y):
 v=array.array('h',(round(max(-1,min(1,x))*32767) for x in y))
 with wave.open(str(p/(name+'.wav')),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(v.tobytes())
y=[0.]*n
for b in beats:
 for i in range(round(sr*.04)):
  j=round(b*sr)+i
  if j<n:y[j]=.6*math.sin(2*math.pi*1800*i/sr)*math.exp(-i/sr*80)
wav('metronome-120bpm',y)
y=[]
for i in range(n):
 t=i/sr;gain=.02 if t<2 else .02+.3*(t-2)/2 if t<4 else .32 if t<6 else 0
 y.append(gain*math.sin(2*math.pi*220*t))
wav('variable-energy',y)
y=[(.04 if i/sr<2 else .2 if i/sr<4 else .12 if i/sr<6 else .01)*math.sin(2*math.pi*(220 if i/sr<4 else 440)*i/sr) for i in range(n)]
wav('section-like',y);wav('silence',[0.]*n)
text='我看见未来\nWe sing in time\n未对齐';(p/'lyrics.txt').write_text(text)
(p/'ground-truth.json').write_text(json.dumps({'scope':'synthetic-only; NOT a singing alignment accuracy benchmark','durationSeconds':8,'bpm':120,'beats':beats,'onsets':beats,'energyRegions':[{'start':0,'end':2,'label':'quiet'},{'start':2,'end':4,'label':'rise'},{'start':4,'end':6,'label':'peak'},{'start':6,'end':8,'label':'silence'}],'sectionBoundaries':[0,2,4,6,8]},indent=2))
