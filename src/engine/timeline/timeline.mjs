/**
 * Pure frame-based timeline utilities shared by the renderer and Node tests.
 * Scene end frames are exclusive. Transitions overlap adjacent scenes.
 */
export function buildTimeline(scenes) {
  if (!Array.isArray(scenes) || scenes.length === 0) {
    throw new Error('A timeline requires at least one scene.');
  }

  const ids = new Set();
  const entries = [];
  let cursor = 0;
  let totalSceneFrames = 0;
  let totalOverlapFrames = 0;

  scenes.forEach((scene, index) => {
    if (!scene || typeof scene.id !== 'string' || !scene.id.trim()) {
      throw new Error(`Scene at index ${index} must have a non-empty id.`);
    }
    if (ids.has(scene.id)) {
      throw new Error(`Duplicate scene id: ${scene.id}`);
    }
    ids.add(scene.id);

    if (!Number.isInteger(scene.durationInFrames) || scene.durationInFrames <= 0) {
      throw new Error(`Scene "${scene.id}" must have a positive integer durationInFrames.`);
    }

    const overlap = scene.transitionToNextFrames ?? 0;
    if (!Number.isInteger(overlap) || overlap < 0) {
      throw new Error(`Scene "${scene.id}" has an invalid transition duration.`);
    }
    if (index === scenes.length - 1 && overlap !== 0) {
      throw new Error(`Last scene "${scene.id}" cannot transition to a missing next scene.`);
    }
    if (index < scenes.length - 1 && overlap > Math.min(scene.durationInFrames, scenes[index + 1].durationInFrames)) {
      throw new Error(`Transition after "${scene.id}" is longer than one of its adjacent scenes.`);
    }

    const startFrame = cursor;
    const endFrame = startFrame + scene.durationInFrames;
    entries.push({
      ...scene,
      index,
      startFrame,
      endFrame,
      durationInFrames: scene.durationInFrames,
      transitionToNextFrames: overlap,
    });

    totalSceneFrames += scene.durationInFrames;
    totalOverlapFrames += overlap;
    cursor = endFrame - overlap;
  });

  const totalDurationInFrames = totalSceneFrames - totalOverlapFrames;
  if (!Number.isInteger(totalDurationInFrames) || totalDurationInFrames <= 0) {
    throw new Error('Calculated timeline duration must be a positive integer.');
  }

  return {
    scenes: entries,
    totalSceneFrames,
    totalOverlapFrames,
    totalDurationInFrames,
  };
}

export function calculateDurationInFrames(scenes) {
  return buildTimeline(scenes).totalDurationInFrames;
}
