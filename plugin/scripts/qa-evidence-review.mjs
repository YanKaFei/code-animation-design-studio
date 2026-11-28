import {readFileSync} from 'node:fs';
import {verifyQaEvidence} from './qa-evidence-protocol.mjs';

export function buildQaReviewIndex(recordFile,options){
 const bundle=JSON.parse(readFileSync(recordFile,'utf8'));
 const validity=verifyQaEvidence(recordFile,options);
 const usable=validity.mediaEvidenceValidity.status==='CURRENT';
 return {schema:'VisualQaReviewIndex/v1',projectId:bundle.projectId,sourceVideo:validity.verifiedVideoPath,
  videoSha256:validity.videoSha256,video:bundle.video,reviewStatus:'HUMAN_REVIEW_REQUIRED',validity,
  windows:[...bundle.findings].sort((a,b)=>a.frameIndex-b.frameIndex).map(f=>({
   id:f.id,timecode:f.timecode,frameIndex:f.frameIndex,fps:f.fps,region:f.affectedRegion,
   validator:{id:f.validatorId,applicability:f.applicability,status:validity.validatorResultValidity.status},
   finding:{level:f.level,observed:f.observedMetric,expectedIntent:f.expectedIntent,intentStatus:validity.intentInterpretationValidity.status},
   window:{startFrame:f.evidenceClip.startFrame,endFrameExclusive:f.evidenceClip.endFrameExclusive},
   still:usable?f.evidenceFrame.path:null,clip:usable?f.evidenceClip.path:null,
   reviewStatus:f.reviewStatus,directorNote:f.directorNote,
  }))};
}
