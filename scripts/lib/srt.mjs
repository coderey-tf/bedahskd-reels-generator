const TIMESTAMP_PATTERN = /^(\d{2}):(\d{2}):(\d{2}),(\d{3})$/;

export function timestampToMilliseconds(timestamp) {
  const match = TIMESTAMP_PATTERN.exec(timestamp.trim());
  if (!match) throw new Error(`Invalid SRT timestamp: ${timestamp}`);
  const [, hours, minutes, seconds, milliseconds] = match;
  return (((Number(hours) * 60 + Number(minutes)) * 60 + Number(seconds)) * 1000) + Number(milliseconds);
}

export function millisecondsToTimestamp(value) {
  if (!Number.isFinite(value) || value < 0) throw new Error(`Invalid timestamp value: ${value}`);
  const total = Math.round(value);
  const hours = Math.floor(total / 3_600_000);
  const minutes = Math.floor((total % 3_600_000) / 60_000);
  const seconds = Math.floor((total % 60_000) / 1_000);
  const milliseconds = total % 1_000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(milliseconds).padStart(3, '0')}`;
}

export function parseSrt(input) {
  const normalized = input.replace(/^\uFEFF/, '').replace(/\r/g, '').trim();
  if (!normalized) return [];

  const blocks = normalized.split(/\n\s*\n/);
  const cues = [];

  for (const [blockIndex, block] of blocks.entries()) {
    const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error(`Malformed SRT cue block ${blockIndex + 1}.`);

    const timeIndex = lines.findIndex((line) => line.includes('-->'));
    if (timeIndex < 0) throw new Error(`Missing timestamp in SRT cue block ${blockIndex + 1}.`);
    const [startRaw, endRaw] = lines[timeIndex].split('-->').map((part) => part.trim().split(/\s+/)[0]);
    const startMs = timestampToMilliseconds(startRaw);
    const endMs = timestampToMilliseconds(endRaw);
    const text = lines.slice(timeIndex + 1).join(' ').replace(/<[^>]+>/g, '').trim();

    if (!text) throw new Error(`Empty caption in SRT cue block ${blockIndex + 1}.`);
    if (endMs <= startMs) throw new Error(`Caption end must be after start in cue block ${blockIndex + 1}.`);
    if (cues.length && startMs < cues[cues.length - 1].startMs) {
      throw new Error(`SRT cues are not ordered by start time at block ${blockIndex + 1}.`);
    }

    cues.push({index: cues.length + 1, startMs, endMs, text});
  }

  return cues;
}

export function serializeSrt(cues) {
  return cues.map((cue, index) => [
    String(index + 1),
    `${millisecondsToTimestamp(cue.startMs)} --> ${millisecondsToTimestamp(cue.endMs)}`,
    cue.text,
  ].join('\n')).join('\n\n') + (cues.length ? '\n' : '');
}
