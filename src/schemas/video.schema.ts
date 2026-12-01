import {z} from 'zod';

const SafeAssetPathSchema = z.string().min(1).refine(
  (value) => !value.startsWith('/') && !value.split(/[\\/]/).includes('..'),
  {message: 'Asset paths must be relative and must not traverse parent directories.'},
);

export const TemplateTypeSchema = z.enum(['question-breakdown', 'concept-explainer']);
export const SceneTypeSchema = z.enum([
  'hook', 'question', 'options', 'explanation', 'answer-reveal', 'cta',
  'concept', 'example', 'key-takeaway',
]);
export type SceneType = z.infer<typeof SceneTypeSchema>;

export const SceneConfigSchema = z.object({
  id: z.string().min(1),
  type: SceneTypeSchema,
  durationInFrames: z.number().int().positive(),
  transitionToNextFrames: z.number().int().nonnegative().optional().default(0),
  transitionType: z.enum(['fade', 'cut']).optional().default('fade'),
  props: z.record(z.unknown()).optional().default({}),
});

export const QuestionOptionSchema = z.object({label: z.string().min(1), value: z.union([z.number(), z.string()])});

export const NumberSequenceQuestionSchema = z.object({
  type: z.literal('number-sequence'),
  text: z.string().min(1),
  numbers: z.array(z.number()).min(2),
  options: z.array(QuestionOptionSchema).min(2),
  correctAnswer: z.string().min(1),
});

export const ArithmeticQuestionSchema = z.object({
  type: z.literal('arithmetic'),
  text: z.string().min(1),
  expression: z.string().min(1),
  options: z.array(QuestionOptionSchema).min(2),
  correctAnswer: z.string().min(1),
  expectedResult: z.number(),
});

export const AnalogyQuestionSchema = z.object({
  type: z.literal('analogy'),
  text: z.string().min(1),
  options: z.array(QuestionOptionSchema).min(2),
  correctAnswer: z.string().min(1),
});

export const NumberSequenceExplanationSchema = z.object({
  type: z.literal('number-sequence'),
  differences: z.array(z.number()).min(1),
  nextDifference: z.number(),
  result: z.number(),
  steps: z.array(z.string().min(1)).min(1),
  keyTakeaway: z.string().min(1),
});

export const ArithmeticExplanationSchema = z.object({
  type: z.literal('arithmetic'),
  result: z.number(),
  steps: z.array(z.string().min(1)).min(1),
  keyTakeaway: z.string().min(1),
});

export const AnalogyExplanationSchema = z.object({
  type: z.literal('analogy'),
  steps: z.array(z.string().min(1)).min(1),
  keyTakeaway: z.string().min(1),
});

export const ConceptSchema = z.object({
  title: z.string().min(1),
  definition: z.string().min(1),
  keyPoints: z.array(z.string().min(1)).min(1),
  example: z.object({title: z.string().min(1), body: z.string().min(1)}).optional(),
});

export const CaptionWordSchema = z.object({text: z.string().min(1), startMs: z.number().int().nonnegative(), endMs: z.number().int().positive()}).refine((word) => word.endMs > word.startMs, {message: 'Word end must be after start.'});

export const CaptionCueSchema = z.object({
  index: z.number().int().positive(),
  startMs: z.number().int().nonnegative(),
  endMs: z.number().int().positive(),
  text: z.string().min(1),
  words: z.array(CaptionWordSchema).optional(),
}).superRefine((cue, context) => {
  if (cue.endMs <= cue.startMs) context.addIssue({code: z.ZodIssueCode.custom, path: ['endMs'], message: 'Caption end must be after start.'});
  if (cue.words) {
    cue.words.forEach((word, index) => {
      if (word.startMs < cue.startMs || word.endMs > cue.endMs) context.addIssue({code: z.ZodIssueCode.custom, path: ['words', index], message: 'Word timestamps must stay inside the parent caption cue.'});
      if (index > 0 && word.startMs < cue.words![index - 1].startMs) context.addIssue({code: z.ZodIssueCode.custom, path: ['words', index], message: 'Word timestamps must be ordered.'});
    });
  }
});

const AudioConfigSchema = z.object({
  voiceover: SafeAssetPathSchema.optional(),
  backgroundMusic: SafeAssetPathSchema.optional(),
  referenceMix: SafeAssetPathSchema.optional(),
  voiceProfile: z.enum(['warm-tutor', 'energetic-host', 'calm-educator', 'custom']).optional(),
  voiceId: z.string().min(1).optional(),
  voiceoverVolume: z.number().min(0).max(1).default(1),
  musicVolume: z.number().min(0).max(1).default(0.12),
  ducking: z.boolean().default(false),
  duckingMultiplier: z.number().min(0).max(1).default(0.3),
  duckingAttackMs: z.number().int().min(40).max(1000).default(140),
  duckingReleaseMs: z.number().int().min(60).max(1500).default(240),
  fadeInFrames: z.number().int().nonnegative().default(12),
  fadeOutFrames: z.number().int().nonnegative().default(18),
  soundEffects: z.array(z.object({
    id: z.string().min(1),
    src: SafeAssetPathSchema,
    atFrame: z.number().int().nonnegative(),
    volume: z.number().min(0).max(1).default(0.5),
  })).optional().default([]),
}).optional().default({});

const CaptionsConfigSchema = z.object({
  source: SafeAssetPathSchema.optional(),
  style: z.enum(['sentence', 'word-highlight']).default('sentence'),
  cues: z.array(CaptionCueSchema).optional().default([]),
  enabled: z.boolean().default(true),
  position: z.enum(['lower', 'middle', 'upper']).default('lower'),
});

const BaseVideoSchema = z.object({
  schemaVersion: z.string().min(1),
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  status: z.enum(['draft', 'review', 'approved']).default('draft'),
  archived: z.boolean().optional().default(false),
  title: z.string().min(1),
  category: z.enum(['TIU', 'TWK', 'TKP']),
  topic: z.string().min(1),
  template: TemplateTypeSchema,
  video: z.object({
    width: z.number().int().positive().default(1080),
    height: z.number().int().positive().default(1920),
    fps: z.number().int().positive().default(30),
    expectedDurationInFrames: z.number().int().positive().optional(),
  }),
  brand: z.object({theme: z.string().min(1).default('bedahskd'), mascot: z.boolean().default(true), progressBar: z.boolean().default(true)}),
  audio: AudioConfigSchema,
  question: z.union([NumberSequenceQuestionSchema, ArithmeticQuestionSchema, AnalogyQuestionSchema]).optional(),
  explanation: z.union([NumberSequenceExplanationSchema, ArithmeticExplanationSchema, AnalogyExplanationSchema]).optional(),
  concept: ConceptSchema.optional(),
  scenes: z.array(SceneConfigSchema).min(1),
  captions: CaptionsConfigSchema.default({}),
  social: z.object({
    caption: z.string().default(''),
    hashtags: z.array(z.string()).default([]),
    website: z.string().optional(),
    instagram: z.string().optional(),
  }).default({}),
  editorialNotes: z.array(z.string()).optional().default([]),
});

export const VideoConfigSchema = BaseVideoSchema.superRefine((config, context) => {
  const sceneIds = config.scenes.map((scene) => scene.id);
  if (new Set(sceneIds).size !== sceneIds.length) {
    context.addIssue({code: z.ZodIssueCode.custom, path: ['scenes'], message: 'Scene IDs must be unique.'});
  }

  const sceneFrames = config.scenes.reduce((sum, scene) => sum + scene.durationInFrames, 0);
  const overlapFrames = config.scenes.reduce((sum, scene) => sum + scene.transitionToNextFrames, 0);
  const calculatedFrames = sceneFrames - overlapFrames;
  if (config.scenes.at(-1)?.transitionToNextFrames !== 0) {
    context.addIssue({code: z.ZodIssueCode.custom, path: ['scenes'], message: 'The last scene cannot transition to a missing next scene.'});
  }
  config.scenes.forEach((scene, index) => {
    const next = config.scenes[index + 1];
    if (next && scene.transitionToNextFrames > Math.min(scene.durationInFrames, next.durationInFrames)) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['scenes', index, 'transitionToNextFrames'], message: 'Transition cannot exceed either adjacent scene duration.'});
    }
    if (scene.transitionType === 'cut' && scene.transitionToNextFrames > 0) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['scenes', index, 'transitionType'], message: 'Cut transitions must have zero overlap frames.'});
    }
  });
  if (config.video.expectedDurationInFrames !== undefined && config.video.expectedDurationInFrames !== calculatedFrames) {
    context.addIssue({code: z.ZodIssueCode.custom, path: ['video', 'expectedDurationInFrames'], message: `Expected ${config.video.expectedDurationInFrames} frames, but scene timing calculates ${calculatedFrames}.`});
  }

  const requiredScenes = config.template === 'question-breakdown'
    ? ['hook', 'question', 'options', 'explanation', 'answer-reveal', 'cta']
    : ['hook', 'concept', 'example', 'key-takeaway', 'cta'];
  for (const type of requiredScenes) {
    if (!config.scenes.some((scene) => scene.type === type)) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['scenes'], message: `Template ${config.template} requires a ${type} scene.`});
    }
  }

  if (config.template === 'question-breakdown') {
    if (!config.question || !config.explanation) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['question'], message: 'Question Breakdown requires question and explanation data.'});
    } else {
      const optionLabels = config.question.options.map((option) => option.label);
      if (new Set(optionLabels).size !== optionLabels.length) {
        context.addIssue({code: z.ZodIssueCode.custom, path: ['question', 'options'], message: 'Answer option labels must be unique.'});
      }
      const answer = config.question.options.find((option) => option.label === config.question?.correctAnswer);
      if (!answer) {
        context.addIssue({code: z.ZodIssueCode.custom, path: ['question', 'correctAnswer'], message: 'Correct answer must reference an existing option label.'});
      }
      if (config.question.type !== config.explanation.type) {
        context.addIssue({code: z.ZodIssueCode.custom, path: ['explanation', 'type'], message: 'Question and explanation types must match.'});
      }
      const question = config.question;
      const explanation = config.explanation;
      if (question.type === 'number-sequence' && explanation.type === 'number-sequence') {
        const actualDifferences = question.numbers.slice(1).map((value, index) => value - question.numbers[index]);
        if (explanation.differences.length !== actualDifferences.length || explanation.differences.some((value, index) => value !== actualDifferences[index])) {
          context.addIssue({code: z.ZodIssueCode.custom, path: ['explanation', 'differences'], message: 'Explanation differences do not match the number sequence.'});
        }
        const expectedResult = question.numbers.at(-1)! + explanation.nextDifference;
        if (explanation.result !== expectedResult) {
          context.addIssue({code: z.ZodIssueCode.custom, path: ['explanation', 'result'], message: `Explanation result must equal ${expectedResult}.`});
        }
        if (answer && answer.value !== explanation.result) {
          context.addIssue({code: z.ZodIssueCode.custom, path: ['question', 'correctAnswer'], message: 'Correct answer option does not match the explanation result.'});
        }
      }
      if (config.question.type === 'arithmetic' && config.explanation.type === 'arithmetic') {
        if (config.question.expectedResult !== config.explanation.result || (answer && answer.value !== config.explanation.result)) {
          context.addIssue({code: z.ZodIssueCode.custom, path: ['explanation', 'result'], message: 'Arithmetic question, explanation, and correct option must agree.'});
        }
      }
      if (config.question.type === 'analogy' && config.explanation.type === 'analogy' && answer?.value !== config.question.options.find((option) => option.label === config.question?.correctAnswer)?.value) {
        context.addIssue({code: z.ZodIssueCode.custom, path: ['question', 'correctAnswer'], message: 'Correct answer must reference an existing option label.'});
      }
    }
  }

  if (config.template === 'concept-explainer' && !config.concept) {
    context.addIssue({code: z.ZodIssueCode.custom, path: ['concept'], message: 'Concept Explainer requires concept data.'});
  }

  for (const effect of config.audio.soundEffects) {
    if (effect.atFrame >= calculatedFrames) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['audio', 'soundEffects'], message: `Sound effect ${effect.id} starts outside the composition.`});
    }
  }

  for (const cue of config.captions.cues) {
    if (cue.endMs * config.video.fps / 1000 > calculatedFrames + config.video.fps) {
      context.addIssue({code: z.ZodIssueCode.custom, path: ['captions', 'cues'], message: `Caption cue ${cue.index} extends beyond the expected video duration.`});
      break;
    }
  }
});

export type VideoConfig = z.infer<typeof VideoConfigSchema>;
export type SceneConfig = z.infer<typeof SceneConfigSchema>;
export type QuestionConfig = z.infer<typeof NumberSequenceQuestionSchema> | z.infer<typeof ArithmeticQuestionSchema> | z.infer<typeof AnalogyQuestionSchema>;
export type CaptionCue = z.infer<typeof CaptionCueSchema>;
export type CaptionWord = z.infer<typeof CaptionWordSchema>;
