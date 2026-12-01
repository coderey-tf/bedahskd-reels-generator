import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildTimeline} from '../src/engine/timeline/timeline.mjs';
import {parseSrt} from './lib/srt.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const readConfig = (relative) => JSON.parse(readFileSync(path.join(root, relative), 'utf8'));
const golden = readConfig('content/tiu/deret-angka-001/content.json');
const arithmetic = readConfig('content/tiu/aritmetika-001/content.json');
const concept = readConfig('content/twk/konsep-001/content.json');

assert.equal(golden.id, 'tiu-deret-angka-001');
assert.equal(golden.template, 'question-breakdown');
assert.deepEqual(golden.question.numbers, [2, 5, 10, 17, 26]);
assert.equal(golden.question.correctAnswer, 'C');
assert.equal(golden.explanation.result, 37);
const differences = golden.question.numbers.slice(1).map((value, index) => value - golden.question.numbers[index]);
assert.deepEqual(golden.explanation.differences, differences);
assert.equal(golden.question.options.find((option) => option.label === 'C')?.value, 37);
assert.equal(buildTimeline(golden.scenes).totalDurationInFrames, 1803);
assert.deepEqual(buildTimeline(golden.scenes).scenes.map((scene) => scene.startFrame), [0, 181, 356, 692, 1143, 1411]);

assert.equal(arithmetic.template, 'question-breakdown');
assert.equal(arithmetic.question.type, 'arithmetic');
assert.equal(arithmetic.question.expectedResult, 60);
assert.equal(arithmetic.question.options.find((option) => option.label === arithmetic.question.correctAnswer)?.value, arithmetic.explanation.result);
assert.equal(buildTimeline(arithmetic.scenes).totalDurationInFrames, arithmetic.video.expectedDurationInFrames);

assert.equal(concept.template, 'concept-explainer');
assert.ok(concept.concept.definition.length > 0);
assert.ok(concept.scenes.some((scene) => scene.type === 'concept'));
assert.equal(buildTimeline(concept.scenes).totalDurationInFrames, concept.video.expectedDurationInFrames);

for (const asset of [
  'public/brand/mascot/maskot-bedah.webp',
  'public/brand/reference/v1-cover.png',
  'public/content/tiu-deret-angka-001/audio/voiceover.wav',
  'public/content/tiu-deret-angka-001/audio/background-music.wav',
  'legacy/BedahSKD_Remotion_Project.zip',
]) assert.ok(existsSync(path.join(root, asset)), `Missing asset: ${asset}`);

for (let i = 1; i <= 6; i++) assert.ok(existsSync(path.join(root, `public/reference/v1-scenes/scene-0${i}.png`)));
const srt = readFileSync(path.join(root, golden.captions.source), 'utf8');
const cues = parseSrt(srt);
assert.equal(cues.length, 18);
assert.equal(cues.at(-1).endMs, 59750);

const invalidTimeline = () => buildTimeline([{id: 'a', durationInFrames: 10, transitionToNextFrames: 20}, {id: 'b', durationInFrames: 10}]);
assert.throws(invalidTimeline, /longer than one of its adjacent scenes/);

console.log('PASS: V1 golden sample content and answer consistency');
console.log('PASS: V1 frame timeline and scene start positions');
console.log('PASS: arithmetic pilot structure and result');
console.log('PASS: concept explainer pilot structure');
console.log('PASS: transition validation');
console.log('PASS: V1 media assets and archive preserved');
console.log('PASS: SRT parser and eighteen audio-synced caption cues');
console.log('\nSMOKE CHECK: PASSED');
