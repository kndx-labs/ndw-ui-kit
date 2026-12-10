import {lines} from './story-template';

/**
 * Prints story data (arrays, objects, strings, primitives) as TypeScript literals for story templates and "Show code".
 * Written in the subset the `angular-manifest` static evaluator supports, so stories that use it get snippets in
 * `/manifests/components.json`.
 */

const IDENTIFIER_START = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_$';
const IDENTIFIER_PART = `${IDENTIFIER_START}0123456789`;

const isString = (value: unknown): value is string => {
  return String(value) === value;
};

const isPrimitive = (value: unknown): boolean => {
  return value === null || value === undefined || Number(value) === value || Boolean(value) === value;
};

const isIdentifier = (key: string): boolean => {
  return key.length > 0
    && IDENTIFIER_START.includes(key.slice(0, 1))
    && key.split('').every((char) => IDENTIFIER_PART.includes(char));
};

const quote = (value: string): string => {
  const escaped = value
    .replaceAll('\\', '\\\\')
    .replaceAll('\'', '\\\'')
    .replaceAll('"', '&quot;');

  return `'${escaped}'`;
};

const objectLiteral = (value: object, format: (item: unknown) => string): string => {
  const entries = Object.entries(value)
    .filter(([, item]) => item !== undefined)
    .map(([key, item]) => `${isIdentifier(key) ? key : quote(key)}: ${format(item)}`);

  return `{${entries.join(', ')}}`;
};

export const literal = (value: unknown): string => {
  if (Array.isArray(value)) {
    return `[${value.map((item) => literal(item)).join(', ')}]`;
  }

  if (isPrimitive(value)) {
    return String(value);
  }

  if (isString(value)) {
    return quote(value);
  }

  return objectLiteral(value as object, literal);
};

export const indent = (template: string): string => {
  return template
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n');
};

export const arrayLiteral = (items: readonly unknown[]): string => {
  return items.length === 0 ? '[]' : lines(['[', ...items.map((item) => indent(`${literal(item)},`)), ']']);
};
