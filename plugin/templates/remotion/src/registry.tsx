import type {ComponentType} from 'react';
import type {ShotProps} from './types';
import {Title,CodeProof,Vector,Timeline,Diagram} from './components/Scenes';
import {Space} from './components/Space';
import {MotionDesign} from './components/MotionDesign';
import {LyricsDebug} from './components/LyricsDebug';
import {IRScene} from './components/IRScene';
import {StructuredInformationFieldScene} from './capabilities/structured-information-field/renderer';
import {VisualCarrierTakeoverScene} from './capabilities/visual-carrier-takeover/renderer';
import {CapabilityCompositionScene} from './capabilities/composition/renderer';
import {TypographyTransformationScene,TypographyCompositionScene} from './capabilities/typography-transformation/renderer';
import {TypographyMaterialFieldScene} from './capabilities/typography-material-field/renderer';
import {TypographyMaterialCompositionScene} from './capabilities/typography-material-field/composition-renderer';
import {SpatialStageScene,SpatialStageCompositionScene} from './capabilities/spatial-stage/renderer';
import {MotionDirectorScene} from './director/renderer';
import {DirectorDiversityScene} from './director/diversity-renderer';
import {ProceduralGlyphRadialFieldScene} from './capabilities/procedural-glyph-radial-field/renderer';
import {ProjectConstructionScene} from './project-modules/hinged-fold/renderer';
import {DeformationFieldScene} from './project-modules/deformation-field/renderer';
import {ProjectModuleScene} from './project-module/renderer';
import {HybridProjectFieldScene} from './project-module/hybrid-renderer';
import {ReferenceEffectsScene} from './project-modules/reference-effects/renderer';
import {HuashuReferenceTransitionScene} from './reference/huashu/renderer';
import {HuashuClipReferenceScene} from './reference/huashu/grammar-renderer';
import {LemoCrtReferenceScene} from './reference/lemo/crt-renderer';
// Extend this registry with topic-specific React/SVG/Three components.
// These examples are a starting kit, not a required scene taxonomy.
export const registry:Record<string,ComponentType<ShotProps>>={Title,CodeProof,Vector,Timeline,Diagram,Space,MotionDesign,IRScene,LyricsDebug,StructuredInformationFieldScene,VisualCarrierTakeoverScene,CapabilityCompositionScene,TypographyTransformationScene,TypographyCompositionScene,TypographyMaterialFieldScene,TypographyMaterialCompositionScene,SpatialStageScene,SpatialStageCompositionScene,MotionDirectorScene,DirectorDiversityScene,ProceduralGlyphRadialFieldScene,ProjectConstructionScene,DeformationFieldScene,ProjectModuleScene,HybridProjectFieldScene,ReferenceEffectsScene,HuashuReferenceTransitionScene,HuashuClipReferenceScene,LemoCrtReferenceScene};
