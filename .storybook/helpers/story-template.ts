const LEADING_SPACES = /^ */;
const LINT_COMMENT = '<!-- eslint-';

/**
 * Removes the common indentation of the lines after the first one,
 * so a multiline template literal written inside code renders with its own nesting.
 * Blank lines are ignored when the indentation is measured and become empty.
 */
export const dedent = (template: string): string => {
  const [first = '', ...rest] = template.trim().split('\n');

  const indents = rest
    .filter((line) => line.trim() !== '')
    .map((line) => LEADING_SPACES.exec(line)?.[0].length ?? 0);

  const common = indents.length > 0 ? Math.min(...indents) : 0;
  const restTrimmed = rest.map((line) => {
    return line.trim() === '' ? '' : line.slice(common).trimEnd();
  });

  return [first, ...restTrimmed].join('\n');
};

/** Joins the templates of a fixed story with a newline. */
export const lines = (items: readonly string[]): string => {
  return items.join('\n');
};

export const group = (items: readonly string[]): string => {
  return `<div>\n${lines(items)}\n</div>`;
};

/**
 * Prepares a template imported with `?raw` for a story and its "Show code":
 * drops the lines that hold an own-line ESLint comment and trims the text.
 * Uses only calls the MCP manifest evaluator supports, so the story keeps its snippet.
 */
export const prepareRawTemplate = (raw: string): string => {
  return raw
    .split('\n')
    .filter((line) => {
      const text = line.trim();

      return !(text.startsWith(LINT_COMMENT) && text.endsWith('-->'));
    })
    .join('\n')
    .trim();
};
