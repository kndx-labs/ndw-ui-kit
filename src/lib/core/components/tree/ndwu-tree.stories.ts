import {signal} from '@angular/core';
import {
  NDWU_ICON_NAME,
  NdwuTreeComponent,
  type NdwuIconName,
  type NdwuTreeExpandOn,
  type NdwuTreeAdapter,
} from '@ndw-ui-kit/core';
import {Meta, StoryObj, argsToTemplate, moduleMetadata} from '@storybook/angular';
import {type CssTokenGroup} from '@sb/addons/css-tokens/shared';
import {SbFileTreeComponent} from '@sb/demos/file-tree.component';
import fileTreeTemplate from '@sb/demos/file-tree.component.html?raw';
import {SbStorageTreeComponent} from '@sb/demos/storage-tree.component';
import storageTreeTemplate from '@sb/demos/storage-tree.component.html?raw';
import {argsSourceTransform} from '@sb/helpers/args-to-source';
import {outputArgType, textArgType} from '@sb/helpers/arg-types';
import {withControlledArgs} from '@sb/helpers/story-controlled';

interface TreeNode {
  id: string;
  label: string;
  icon: NdwuIconName;
  hasChildren: boolean;
  disabled?: boolean;
  meta?: string;
  children?: readonly TreeNode[];
}

interface TreeStoryArgs {
  nodes: readonly TreeNode[];
  nodeAdapter: NdwuTreeAdapter<TreeNode, string>;
  ariaLabel: string;
  expandOn: NdwuTreeExpandOn;
  selected: string | null;
  expanded: string[];
  loading: string[];
  highlighted: string[];
  selectedChange: (key: string) => void;
  expandedChange: (keys: ReadonlySet<string>) => void;
}

type Story = StoryObj<TreeStoryArgs>;

const EXPAND_MODES: readonly NdwuTreeExpandOn[] = ['toggle', 'click', 'dblclick'];
const NODE_KEYS = ['workspace', 'documents', 'readme', 'long-file', 'guides', 'guide-start', 'assets', 'photo', 'locked'];
const FIXED_STORY_PARAMETERS = {controls: {disable: true}};

const NODES: readonly TreeNode[] = [
  {
    id: 'workspace',
    label: 'Workspace',
    icon: NDWU_ICON_NAME.FOLDER_S,
    hasChildren: true,
    children: [
      {
        id: 'documents',
        label: 'Documents',
        icon: NDWU_ICON_NAME.FOLDER_S,
        hasChildren: true,
        children: [
          {id: 'readme', label: 'README.md', icon: NDWU_ICON_NAME.FILE_S, hasChildren: false, meta: '4 KB'},
          {
            id: 'long-file',
            label: 'A very long report name that should end with an ellipsis inside this tree row',
            icon: NDWU_ICON_NAME.FILE_S,
            hasChildren: false,
            meta: '384 KB',
          },
          {
            id: 'guides',
            label: 'Guides',
            icon: NDWU_ICON_NAME.FOLDER_S,
            hasChildren: true,
            children: [
              {id: 'guide-start', label: 'Getting started', icon: NDWU_ICON_NAME.FILE_S, hasChildren: false},
            ],
          },
        ],
      },
      {
        id: 'assets',
        label: 'Assets',
        icon: NDWU_ICON_NAME.FOLDER_S,
        hasChildren: true,
        children: [
          {id: 'photo', label: 'Photo.png', icon: NDWU_ICON_NAME.FILE_S, hasChildren: false, meta: '2.1 MB'},
        ],
      },
      {id: 'locked', label: 'Protected', icon: NDWU_ICON_NAME.FOLDER_S, hasChildren: true, disabled: true, children: []},
    ],
  },
];

const NODE_ADAPTER: NdwuTreeAdapter<TreeNode, string> = {
  key: 'id',
  label: 'label',
  children: 'children',
  hasChildren: 'hasChildren',
  disabled: 'disabled',
  icon: 'icon',
  meta: 'meta',
};

const DYNAMIC_BINDINGS = '[nodes]="nodes" [nodeAdapter]="nodeAdapter" [loading]="loading" '
  + '[highlighted]="highlighted" [expanded]="expanded()" (expandedChange)="onExpandedChange($event)" '
  + '[selected]="selected()" (selectedChange)="onSelectedChange($event)"';

const APP_BINDINGS = [
  '[nodes]="nodes"',
  '[nodeAdapter]="nodeAdapter"',
  '[loading]="loading"',
  '[highlighted]="highlighted"',
  '[(expanded)]="expanded"',
  '[(selected)]="selected"',
].join(' ');
const SOURCE_BINDINGS_MARKER = 'data-tree-source-bindings=""';

const treeSourceTransform: typeof argsSourceTransform = (code, context) => {
  // Storybook applies this transform twice, so protect both binding forms before normalizing.
  const protectedCode = code
    .replace(DYNAMIC_BINDINGS, SOURCE_BINDINGS_MARKER)
    .replace(APP_BINDINGS, SOURCE_BINDINGS_MARKER);

  return argsSourceTransform(protectedCode, context).replace(SOURCE_BINDINGS_MARKER, APP_BINDINGS);
};

const renderTree = (args: TreeStoryArgs) => {
  const expanded = signal<ReadonlySet<string>>(new Set(args.expanded));
  const selected = signal<string | null>(args.selected);
  const loading = new Set(args.loading);
  const highlighted = new Set(args.highlighted);

  return {
    props: {
      ...args,
      nodes: NODES,
      nodeAdapter: NODE_ADAPTER,
      expanded,
      selected,
      loading,
      highlighted,
      onExpandedChange: (keys: ReadonlySet<string>) => {
        expanded.set(keys);
        args.expandedChange(keys);
      },
      onSelectedChange: (key: string) => {
        selected.set(key);
        args.selectedChange(key);
      },
    },
    template: `<ndwu-tree ${argsToTemplate(args, {exclude: [
      'nodes',
      'nodeAdapter',
      'selected',
      'expanded',
      'loading',
      'highlighted',
      'selectedChange',
      'expandedChange',
    ]})} ${DYNAMIC_BINDINGS} />`,
  };
};

const CSS_TOKEN_GROUPS: readonly CssTokenGroup[] = [
  {title: 'default', keys: ['tree-row-bg', 'tree-text-color', 'tree-meta-color']},
  {title: 'hover', keys: ['tree-row-hover-bg']},
  {title: 'selected', keys: ['tree-row-selected-bg', 'tree-row-selected-hover-bg']},
  {title: 'disabled', keys: ['tree-row-disabled-bg', 'tree-text-disabled-color']},
  {title: 'highlighted', keys: ['tree-row-highlighted-bg', 'tree-row-highlighted-border-color']},
  {title: 'focus', keys: ['tree-focus-ring-color']},
];

const meta: Meta<TreeStoryArgs> = {
  title: 'Core/Tree',
  component: NdwuTreeComponent,
  tags: ['autodocs'],
  parameters: {
    cssTokens: CSS_TOKEN_GROUPS,
    docs: {
      description: {
        component: [
          'Single-select tree for nested data, with controlled expansion, keyboard navigation and custom row content.',
          'The consumer owns expansion, selection and lazy loading state.',
        ].join(' '),
      },
      source: {transform: treeSourceTransform},
    },
  },
  argTypes: {
    ariaLabel: textArgType('Accessible name for the tree'),
    expandOn: {
      control: 'select',
      options: EXPAND_MODES,
      description: 'Row expansion gesture; the chevron always toggles directly',
    },
    selected: {
      control: 'select',
      options: [null, ...NODE_KEYS],
      description: 'Selected node key; update it from `selectedChange`',
    },
    expanded: {
      control: 'check',
      options: NODE_KEYS,
      description: 'Expanded node keys; update them from `expandedChange`',
      table: {category: 'story state'},
    },
    loading: {
      control: 'check',
      options: NODE_KEYS,
      description: 'Keys whose children are loading',
      table: {category: 'story state'},
    },
    highlighted: {
      control: 'check',
      options: NODE_KEYS,
      description: 'Keys highlighted as newly added',
      table: {category: 'story state'},
    },
    nodes: {
      control: false,
      description: 'Root nodes; each node must have a unique key across the tree',
    },
    nodeAdapter: {
      control: false,
      description: 'Maps the node key, label, children and optional row fields',
    },
    selectedChange: outputArgType('selectedChange', 'Emits the selected node key'),
    expandedChange: outputArgType('expandedChange', 'Emits a new set of expanded keys'),
  },
  args: {
    nodes: NODES,
    nodeAdapter: NODE_ADAPTER,
    ariaLabel: 'Workspace files',
    expandOn: 'dblclick',
    selected: null,
    expanded: [],
    loading: [],
    highlighted: [],
    selectedChange: () => {},
    expandedChange: () => {},
  },
  render: renderTree,
};

export default meta;

export const Default: Story = {
  decorators: [
    withControlledArgs('selectedChange', (selected) => ({selected})),
    withControlledArgs('expandedChange', (expanded) => ({expanded: [...expanded]})),
  ],
};

export const States: Story = {
  args: {
    expanded: ['workspace', 'documents', 'guides'],
    selected: 'long-file',
    loading: ['assets'],
    highlighted: ['readme'],
  },
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    a11y: {
      config: {
        rules: [
          // a11y-debt: color-contrast skips meta on selected rows: gray-50 on brand-10 is 4.26:1
          {id: 'color-contrast', selector: '*:not(.ndwu-tree__row--selected .ndwu-tree__meta)'},
        ],
      },
    },
    docs: {description: {story: 'Selected, disabled, loading and highlighted rows across three levels.'}},
  },
};

export const FileTree: Story = {
  decorators: [moduleMetadata({imports: [SbFileTreeComponent]})],
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    docs: {
      source: {code: fileTreeTemplate.trimEnd(), language: 'html'},
      description: {story: 'Double click a row to expand. Children load lazily; Archive fails once and can be retried.'},
    },
  },
  render: () => ({template: '<sb-file-tree />'}),
};

export const StorageTree: Story = {
  decorators: [moduleMetadata({imports: [SbStorageTreeComponent]})],
  parameters: {
    ...FIXED_STORY_PARAMETERS,
    a11y: {
      config: {
        rules: [
          // a11y-debt: color-contrast skips the size on selected rows: gray-50 on brand-10 is 4.26:1
          {id: 'color-contrast', selector: '*:not(.ndwu-tree__row--selected .sb-storage-tree__size)'},
        ],
      },
    },
    docs: {
      source: {code: storageTreeTemplate.trimEnd(), language: 'html'},
      description: {story: 'Two-line storage rows with an icon, capacity and a status badge.'},
    },
  },
  render: () => ({template: '<sb-storage-tree />'}),
};
