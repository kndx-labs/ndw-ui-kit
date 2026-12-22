import {DocsPage, Heading, useOf} from '@storybook/addon-docs/blocks';
import {Fragment, type ReactElement, createElement, memo, useLayoutEffect, useRef, useState} from 'react';
import {styled} from 'storybook/theming';
import {resetCssTokens, rootTokenDefaults} from './preview';
import {type CssTokenGroup, type CssTokensParameters, cssTokenName, groupTokenNames} from './shared';

interface CssTokenRow {
  readonly default?: string;
  readonly light: string;
  readonly dark: string;
}

type CssTokenRows = Readonly<Record<string, CssTokenRow>>;

interface CssTokensTableProps {
  readonly groups: readonly CssTokenGroup[];
}

const HEADING_TEXT = 'CSS tokens';
// @dprint-ignore
const HINT = 'Defaults of the component\'s CSS tokens in the light and dark themes. Try other values in the CSS tokens tab of a story with Controls.';
const COLUMN_TITLES = ['Token', 'Default', 'Light', 'Dark'] as const;
const NOT_SET = 'not set globally';
const NO_VALUE = '—';
const EMPTY_GROUPS: readonly CssTokenGroup[] = [];
const EMPTY_ROWS: CssTokenRows = {};

const Scroll = styled.div({
  overflowX: 'auto',
});

const Table = styled.table({
  '& th': {textAlign: 'left'},
  '& tbody th[scope="row"]': {fontWeight: 'normal'},
});

const Swatch = styled.span(({theme}) => {
  const backgroundImageChunks = [
    'linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%)',
    'linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%)',
  ];

  return {
    'display': 'inline-block',
    'width': 16,
    'height': 16,
    'marginRight': 8,
    'verticalAlign': 'middle',
    'overflow': 'hidden',
    'borderRadius': 4,
    'border': `1px solid ${theme.appBorderColor}`,
    'backgroundColor': '#fff',
    'backgroundImage': backgroundImageChunks.join(', '),
    'backgroundSize': '8px 8px',
    'backgroundPosition': '0 0, 4px 4px',
    '& > span': {display: 'block', width: '100%', height: '100%'},
  };
});

const readRows = (groups: readonly CssTokenGroup[], light: Element, dark: Element): CssTokenRows => {
  const names = groupTokenNames(groups);
  const defaults = rootTokenDefaults(names);
  const lightStyle = getComputedStyle(light);
  const darkStyle = getComputedStyle(dark);

  return Object.fromEntries(
    names.map((name) => {
      const defaultValue = defaults[name];

      return [
        name,
        {
          ...(defaultValue === undefined ? {} : {default: defaultValue}),
          light: lightStyle.getPropertyValue(name).trim(),
          dark: darkStyle.getPropertyValue(name).trim(),
        },
      ];
    }),
  );
};

const valueCell = (value: string | undefined): ReactElement => {
  if (!value) {
    return createElement('td', null, NO_VALUE);
  }

  const swatch = CSS.supports('color', value)
    ? createElement(
      Swatch,
      {'className': 'sb-unstyled', 'aria-hidden': true},
      createElement('span', {style: {background: value}}),
    )
    : null;

  return createElement('td', null, swatch, createElement('code', null, value));
};

const defaultCell = (row: CssTokenRow | undefined): ReactElement => {
  if (row === undefined) {
    return createElement('td', null, NO_VALUE);
  }

  return createElement('td', null, row.default === undefined ? NOT_SET : createElement('code', null, row.default));
};

const groupBody = (group: CssTokenGroup, groupIndex: number, rows: CssTokenRows): ReactElement => {
  return createElement(
    'tbody',
    {key: groupIndex},
    createElement('tr', null, createElement('th', {scope: 'rowgroup', colSpan: COLUMN_TITLES.length}, group.title)),
    ...group.keys.map(cssTokenName).map((name) => {
      const row = rows[name];

      return createElement(
        'tr',
        {key: `${groupIndex}:${name}`},
        createElement('th', {scope: 'row'}, createElement('code', null, name)),
        defaultCell(row),
        valueCell(row?.light),
        valueCell(row?.dark),
      );
    }),
  );
};

const CssTokensHeading = memo((): ReactElement => {
  return createElement(Fragment, null, createElement(Heading, null, HEADING_TEXT), createElement('p', null, HINT));
});

const CssTokensTable = ({groups}: CssTokensTableProps): ReactElement => {
  const light = useRef<HTMLDivElement>(null);
  const dark = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<CssTokenRows>(EMPTY_ROWS);

  useLayoutEffect(
    () => {
      if (!light.current || !dark.current) {
        return;
      }

      resetCssTokens();
      setRows(readRows(groups, light.current, dark.current));
    },
    [groups],
  );

  const head = createElement(
    'thead',
    null,
    createElement('tr', null, ...COLUMN_TITLES.map((title) => createElement('th', {key: title, scope: 'col'}, title))),
  );

  return createElement(
    Fragment,
    null,
    createElement('div', {'ref': light, 'className': 'ndwu-theme-light', 'hidden': true, 'aria-hidden': true}),
    createElement('div', {'ref': dark, 'className': 'ndwu-theme-dark', 'hidden': true, 'aria-hidden': true}),
    createElement(
      Scroll,
      {'tabIndex': 0, 'role': 'region', 'aria-label': HEADING_TEXT},
      createElement(
        Table,
        {'aria-label': HEADING_TEXT},
        head,
        ...groups.map((group, index) => groupBody(group, index, rows)),
      ),
    ),
  );
};

const CssTokensDocsBlock = (): ReactElement | null => {
  const {preparedMeta} = useOf('meta', ['meta']);
  const groups = (preparedMeta.parameters as CssTokensParameters).cssTokens ?? EMPTY_GROUPS;

  if (groups.length === 0) {
    return null;
  }

  return createElement(Fragment, null, createElement(CssTokensHeading), createElement(CssTokensTable, {groups}));
};

export const CssTokensDocsPage = (): ReactElement => {
  return createElement(Fragment, null, createElement(DocsPage), createElement(CssTokensDocsBlock));
};
