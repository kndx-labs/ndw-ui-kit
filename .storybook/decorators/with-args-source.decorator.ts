import {Decorator} from '@storybook/angular';
import {emitTransformCode, useEffect} from 'storybook/preview-api';
import {argsSourceTransform} from '../helpers/args-to-source';

interface ArgsSourceParameters {
  docs?: {
    source?: {
      transform?: unknown;
      code?: string;
      excludeDecorators?: boolean;
    };
  };
}

export const withArgsSource: Decorator = (storyFn, context) => {
  const story = storyFn();

  useEffect(() => {
    const source = (context.parameters as ArgsSourceParameters).docs?.source;

    if (source?.transform !== argsSourceTransform || source.code !== undefined) {
      return;
    }

    const template = source.excludeDecorators ? context.originalStoryFn(context.args, context).template : story.template;

    if (template) {
      void emitTransformCode(template, context);
    }
  });

  return story;
};
