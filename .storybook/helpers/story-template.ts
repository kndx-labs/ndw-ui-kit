const LEADING_SPACES = /^ */;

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

/**
 * Tag for the markup of a fixed story: a multiline value keeps the indentation of the line it is put on,
 * an array becomes one line per item, and the result is dedented.
 */
export const html = (strings: TemplateStringsArray, ...values: readonly (string | readonly string[])[]): string => {
  const markup = strings.reduce((result, part, index) => {
    const value = values[index - 1] ?? '';
    const text = typeof value === 'string' ? value : lines(value);
    const indentation = LEADING_SPACES.exec(result.slice(result.lastIndexOf('\n') + 1))?.[0] ?? '';

    return `${result}${text.replaceAll('\n', `\n${indentation}`)}${part}`;
  });

  return dedent(markup);
};

export const group = (items: readonly string[]): string => {
  return `<div>\n${lines(items)}\n</div>`;
};
