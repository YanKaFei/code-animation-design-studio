import React from 'react';
import {Composition,registerRoot} from 'remotion';
import filmJson from '../film.json';
import {Film} from './Film';
import {validateFilm,filmDuration} from './lib/timeline.mjs';
import type {Film as FilmData} from './types';
import './style.css';
// Imported JSON must pass executable validation before narrowing tuple-based IR contracts.
const film=validateFilm(filmJson) as FilmData;
const Root:React.FC=()=> <Composition id="FrameCode" component={Film} defaultProps={{film}} durationInFrames={filmDuration(film)} fps={film.fps} width={film.width} height={film.height} calculateMetadata={({props})=>({durationInFrames:filmDuration(props.film),fps:props.film.fps,width:props.film.width,height:props.film.height})}/>;
registerRoot(Root);
