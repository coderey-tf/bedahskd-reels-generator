import React from 'react';
import {TemplateTimeline} from './TemplateTimeline';
import type {TemplateProps} from './template-types';

export const ConceptExplainer: React.FC<TemplateProps> = ({config}) => <TemplateTimeline config={config} />;
