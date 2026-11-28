export const PARAMETER_SCHEMA = Object.freeze({
 laneCount:{hardRange:[3,16],recommendedRange:[5,10]},
 density:{hardRange:[.25,1],recommendedRange:[.5,.88]},
 spacing:{hardRange:[.4,2.5],recommendedRange:[.85,1.6]},
 speed:{hardRange:[0,250],recommendedRange:[12,90]},
 clusterCount:{hardRange:[0,30],recommendedRange:[3,12]},
 regionWidth:{hardRange:[.2,.7],recommendedRange:[.3,.55]},
 regionHeight:{hardRange:[.3,.75],recommendedRange:[.4,.68]},
 anchorScale:{hardRange:[.04,.19],recommendedRange:[.07,.15]},
 responseStrength:{hardRange:[.2,1.6],recommendedRange:[.65,1.35]},
 densityFalloff:{hardRange:[0,.7],recommendedRange:[.25,.58]},
 opening:{hardRange:[.25,1],recommendedRange:[.5,.8]},
 stagger:{hardRange:[0,.25],recommendedRange:[.03,.14]}
});
export const PRESETS=Object.freeze({
 balanced:{lanes:{count:7,orientation:'mixed',density:.72,spacing:1.1,speed:35},layout:{responseStrength:1,densityFalloff:.42},motion:{opening:.65,stagger:.07}},
 dense:{lanes:{count:10,orientation:'mixed',density:.88,spacing:.86,speed:48},layout:{responseStrength:1.2,densityFalloff:.55},motion:{opening:.73,stagger:.04}},
 editorial:{lanes:{count:6,orientation:'horizontal',density:.66,spacing:1.35,speed:24},layout:{responseStrength:1.1,densityFalloff:.38},motion:{opening:.72,stagger:.1}},
 diagonal:{lanes:{count:8,orientation:'diagonal',density:.74,spacing:1.1,speed:44},layout:{responseStrength:1.05,densityFalloff:.44},motion:{opening:.66,stagger:.06}}
});
