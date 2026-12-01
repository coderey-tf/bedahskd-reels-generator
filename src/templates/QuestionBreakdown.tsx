import React from 'react';
import {TemplateTimeline} from './TemplateTimeline';
import type {TemplateProps} from './template-types';

export const QuestionBreakdown: React.FC<TemplateProps> = ({config}) => <TemplateTimeline config={config} />;
