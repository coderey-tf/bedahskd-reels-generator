import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildTimeline} from '../src/engine/timeline/timeline.mjs';
import {parseSrt, serializeSrt} from '../scripts/lib/srt.mjs';

const readJson = async (file) => JSON.parse(await readFile(new URL(file, import.meta.url), 'utf8'));

 test('golden sample retains the correct sequence answer and V1 timing', async () => {
  const config = await readJson('../content/tiu/deret-angka-001/content.json');
  const differences = config.question.numbers.slice(1).map((value, index) => value - config.question.numbers[index]);
  assert.deepEqual(differences, [3, 5, 7, 9]);
  assert.deepEqual(differences, config.explanation.differences);
  assert.equal(config.question.numbers.at(-1) + config.explanation.nextDifference, 37);
  assert.equal(config.question.options.find((option) => option.label === config.question.correctAnswer).value, 37);
  const timeline = buildTimeline(config.scenes);
  assert.equal(timeline.totalDurationInFrames, 1803);
  assert.deepEqual(timeline.scenes.map((scene) => scene.startFrame), [0, 181, 356, 692, 1143, 1411]);
});

test('arithmetic pilot has consistent answer data and timeline', async () => {
  const config = await readJson('../content/tiu/aritmetika-001/content.json');
  assert.equal(config.question.expectedResult, 60);
  assert.equal(config.explanation.result, 60);
  assert.equal(config.question.options.find((option) => option.label === config.question.correctAnswer).value, 60);
  assert.equal(buildTimeline(config.scenes).totalDurationInFrames, 780);
});

test('concept explainer pilot has required narrative scenes', async () => {
  const config = await readJson('../content/twk/konsep-001/content.json');
  assert.ok(config.concept.definition.length > 0);
  for (const required of ['hook', 'concept', 'example', 'key-takeaway', 'cta']) {
    assert.ok(config.scenes.some((scene) => scene.type === required), `Missing scene ${required}`);
  }
  assert.equal(buildTimeline(config.scenes).totalDurationInFrames, 882);
});

test('timeline rejects duplicate IDs and invalid transition overlaps', () => {
  assert.throws(() => buildTimeline([{id: 'same', durationInFrames: 10}, {id: 'same', durationInFrames: 10}]), /Duplicate scene id/);
  assert.throws(() => buildTimeline([{id: 'one', durationInFrames: 10, transitionToNextFrames: 11}, {id: 'two', durationInFrames: 10}]), /longer than one of its adjacent scenes/);
  assert.throws(() => buildTimeline([{id: 'last', durationInFrames: 10, transitionToNextFrames: 1}]), /cannot transition to a missing next scene/);
});

test('SRT parser round-trips sentence cues', async () => {
  const source = await readFile(new URL('../content/tiu/deret-angka-001/captions.srt', import.meta.url), 'utf8');
  const cues = parseSrt(source);
  assert.equal(cues.length, 18);
  assert.equal(cues.at(-1).endMs, 59750);
  assert.equal(serializeSrt(cues), source);
});
