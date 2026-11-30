import {lines} from './story-template';

const quote = (value: string): string => {
  const escaped = value
    .replaceAll('\\', '\\\\')
    .replaceAll('\'', '\\\'')
    .replaceAll('"', '\\u0022');

  return `'${escaped}'`;
};

const objectLiteral = (item: object): string => {
  const fields = Object.entries(item as Record<string, unknown>).flatMap(([key, value]) => {
    if (typeof value === 'string') {
      return [`${key}: ${quote(value)}`];
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
      return [`${key}: ${String(value)}`];
    }

    return [];
  });

  return `{${fields.join(', ')}}`;
};

export const indent = (template: string): string => {
  return template
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n');
};

export const arrayLiteral = (items: readonly object[]): string => {
  if (items.length === 0) {
    return '[]';
  }

  return lines(['[', items.map((item) => indent(objectLiteral(item))).join(',\n'), ']']);
};
