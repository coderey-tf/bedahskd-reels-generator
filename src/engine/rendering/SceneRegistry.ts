import type {ComponentType} from 'react';
import type {SceneType} from '../../schemas/video.schema';
import type {SceneRenderContext} from '../../scenes/scene-types';
import {HookScene} from '../../scenes/HookScene';
import {QuestionScene} from '../../scenes/QuestionScene';
import {OptionsScene} from '../../scenes/OptionsScene';
import {ExplanationScene} from '../../scenes/ExplanationScene';
import {AnswerRevealScene} from '../../scenes/AnswerRevealScene';
import {CTAScene} from '../../scenes/CTAScene';
import {ConceptScene} from '../../scenes/ConceptScene';
import {ExampleScene} from '../../scenes/ExampleScene';
import {KeyTakeawayScene} from '../../scenes/KeyTakeawayScene';

export const sceneRegistry: Record<SceneType, ComponentType<SceneRenderContext>> = {
  hook: HookScene,
  question: QuestionScene,
  options: OptionsScene,
  explanation: ExplanationScene,
  'answer-reveal': AnswerRevealScene,
  cta: CTAScene,
  concept: ConceptScene,
  example: ExampleScene,
  'key-takeaway': KeyTakeawayScene,
};
