"""Analysis sidecar. Emits seconds only; the owning JS/TS canonical model owns frames."""
import argparse,hashlib,json,platform,time
from pathlib import Path
import numpy as np
import librosa
import scipy.signal
import soundfile as sf

def analyze(path):
    y,sr=librosa.load(path,sr=22050,mono=True);duration=len(y)/sr;hop=256
    if not len(y): raise ValueError('empty audio')
    flux=librosa.onset.onset_strength(y=y,sr=sr,hop_length=hop)
    non_silent=bool(np.max(np.abs(y))>1e-7)
    tempo,beat_frames=librosa.beat.beat_track(onset_envelope=flux,sr=sr,hop_length=hop,trim=False) if non_silent else (np.array([0.]),np.array([],dtype=int))
    onset_frames=librosa.onset.onset_detect(onset_envelope=flux,sr=sr,hop_length=hop,backtrack=False) if non_silent else np.array([],dtype=int)
    rms=librosa.feature.rms(y=y,frame_length=1024,hop_length=hop)[0]
    centroid=librosa.feature.spectral_centroid(y=y,sr=sr,n_fft=1024,hop_length=hop)[0]
    times=librosa.frames_to_time(np.arange(len(rms)),sr=sr,hop_length=hop)
    norm=rms/max(float(np.max(rms)),1e-12);change=np.diff(norm,prepend=norm[0]);peaks,_=scipy.signal.find_peaks(norm,prominence=.08,distance=max(1,int(.3*sr/hop)))
    peak_set=set(peaks.tolist());stride=max(1,int(.1*sr/hop));selected=set(range(0,len(rms),stride))|peak_set
    energy=[dict(timeSeconds=float(times[i]),rms=float(rms[i]),normalized=float(norm[i]),change=float(change[i]),localPeak=i in peak_set,spectralCentroidHz=float(centroid[i])) for i in sorted(selected) if times[i]<duration-1e-9]
    def points(frames):
        return [dict(timeSeconds=float(librosa.frames_to_time(int(i),sr=sr,hop_length=hop)),strength=float(flux[i]/max(float(np.max(flux)),1e-12))) for i in frames if 0<=i<len(flux) and librosa.frames_to_time(i,sr=sr,hop_length=hop)<duration-1e-9]
    intervals=librosa.effects.split(y,top_db=40,frame_length=1024,hop_length=hop) if non_silent else np.empty((0,2),int)
    low=[];last=0
    for start,end in intervals:
        if start>last:low.append(dict(startSeconds=float(last/sr),endSeconds=float(start/sr)))
        last=int(end)
    if last<len(y):low.append(dict(startSeconds=last/sr,endSeconds=duration))
    tempo_values=librosa.feature.tempo(onset_envelope=flux,sr=sr,hop_length=hop,aggregate=None) if non_silent else np.array([])
    candidates=[]
    for val,count in sorted(zip(*np.unique(np.round(tempo_values,2),return_counts=True)),key=lambda z:-z[1])[:5]:
        candidates.append(dict(bpm=float(val),relativeWindowFrequency=float(count/len(tempo_values)),confidence=None,confidenceUnavailable=True))
    return dict(version='raw-1',source=dict(path=str(Path(path).resolve()),sha256=hashlib.sha256(Path(path).read_bytes()).hexdigest(),sampleRate=sr,channels=1,decodedSampleCount=len(y)),durationSeconds=duration,
       tempo=dict(estimatedBpm=float(np.asarray(tempo).ravel()[0]) if non_silent and np.asarray(tempo).ravel()[0]>0 else None,confidence=None,confidenceUnavailable=True,candidates=candidates,changes=[],mode='global-estimate',tempoChangesStatus='NOT ANALYZED'),
       beats=points(beat_frames),downbeats=[],onsets=points(onset_frames),energy=energy,accents=[dict(timeSeconds=float(times[i]),strength=float(norm[i])) for i in peaks if times[i]<duration-1e-9],sections=[],
       analysis=dict(engine='librosa',version=librosa.__version__,python=platform.python_version(),parameters=dict(sampleRate=sr,hopLength=hop,rmsFrameLength=1024),downbeatsStatus='UNKNOWN',sectionsStatus='UNKNOWN',sectionFallback='whole-source-unknown',confidenceSemantics='Unavailable; strengths are not probabilities',percussionClassification='NOT IMPLEMENTED',lowEnergyRegions=low,spectralFluxEquivalent='librosa onset_strength',renderDependency='none'))

def sonify(source,timeline,out):
    x,sr=sf.read(source,always_2d=True);x=x.astype(float);n=len(x);cues=[]
    for kind,events,hz,amp in [('beat',timeline['beats'],1300,.16),('downbeat',timeline['downbeats'],2200,.23),('section',timeline['sections'],650,.20)]:
        for e in events:
            t=e.get('timeSeconds',e.get('startSeconds'));start=round(t*sr);length=min(round(.045*sr),n-start)
            if length<=0:continue
            u=np.arange(length)/sr;wave=np.sin(2*np.pi*hz*u)*np.exp(-u*85)*amp
            x[start:start+length,:]+=wave[:,None];cues.append(dict(kind=kind,timeSeconds=t,frequencyHz=hz))
    peak=np.max(np.abs(x));gain=min(1.,.95/max(peak,1e-12));sf.write(out,x*gain,sr,subtype='PCM_16');Path(out+'.cues.json').write_text(json.dumps(dict(cues=cues,mixGain=gain,listeningStatus='NOT VALIDATED'),indent=2))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('command',choices=['analyze','sonify']);p.add_argument('--audio',required=True);p.add_argument('--output',required=True);p.add_argument('--timeline');a=p.parse_args()
    if a.command=='analyze':Path(a.output).write_text(json.dumps(analyze(a.audio),indent=2,allow_nan=False))
    else:sonify(a.audio,json.loads(Path(a.timeline).read_text()),a.output)
