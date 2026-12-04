import {Decorator, Preview, componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {SbDebugPanelComponent} from './debug-panel/debug-panel.component';

const FLAG_OFF = 'off';
const FLAG_ON = 'on';
const TAP_AREAS_CLASS = 'sb-debug-tap-areas';

export const debugGlobalTypes: Preview['globalTypes'] = {
  tapAreas: {
    description: 'Highlight tap areas at a mobile viewport',
    toolbar: {
      title: 'Tap areas',
      icon: 'pointerhand',
      items: [
        {value: FLAG_OFF, title: 'Tap areas: off'},
        {value: FLAG_ON, title: 'Tap areas: on'},
      ],
      dynamicTitle: true,
    },
  },
  interactionPanel: {
    description: 'Show the interaction debug panel in story view',
    toolbar: {
      title: 'Interaction panel',
      icon: 'beaker',
      items: [
        {value: FLAG_OFF, title: 'Interaction panel: off'},
        {value: FLAG_ON, title: 'Interaction panel: on'},
      ],
      dynamicTitle: true,
    },
  },
};

export const debugInitialGlobals: Preview['initialGlobals'] = {
  tapAreas: FLAG_OFF,
  interactionPanel: FLAG_OFF,
};

export const withDebugPanelImport = moduleMetadata({
  imports: [SbDebugPanelComponent],
});

export const withTapAreas: Decorator = (storyFn, context) => {
  document.body.classList.toggle(TAP_AREAS_CLASS, context.globals['tapAreas'] === FLAG_ON);

  return storyFn();
};

export const withInteractionPanel: Decorator = (storyFn, context) => {
  if (context.viewMode !== 'story') {
    return storyFn();
  }

  return componentWrapperDecorator(
    (story) => `${story}@if (sbDebugPanel) {<sb-debug-panel />}`,
    {sbDebugPanel: context.globals['interactionPanel'] === FLAG_ON},
  )(storyFn, context);
};
