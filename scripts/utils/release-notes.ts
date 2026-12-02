import type {PackageInfo} from './release-pipeline';

const CHANGELOG_SPLIT_MARKER = '<!-- CHANGELOG SPLIT MARKER -->';

export const extractChangelogBlock = (markdown: string, version: string): string | undefined => {
  const markerIndex = markdown.indexOf(CHANGELOG_SPLIT_MARKER);
  const block = (markerIndex === -1 ? markdown : markdown.slice(0, markerIndex)).trim();
  const firstHeading = block.split('\n').find((line) => {
    return line.startsWith('# ');
  });

  if (firstHeading === undefined) {
    return undefined;
  }

  const headingVersion = firstHeading.slice(2);

  if (headingVersion !== version && !headingVersion.startsWith(`${version} `)) {
    return undefined;
  }

  return block;
};

const parseTableRow = (line: string): string[] | undefined => {
  const trimmed = line.trim();

  if (!trimmed.includes('|')) {
    return undefined;
  }

  return trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
};

const isSeparatorRow = (cells: string[]): boolean => {
  return cells.every((cell) => /^:?-+:?$/.test(cell));
};

const escapeText = (text: string): string => {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
};

const transformInline = (text: string, references: Map<string, string>): string => {
  return text
    .split(/(`[^`]*`)/g)
    .map((part) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        return `\`${escapeText(part.slice(1, -1))}\``;
      }

      const links: string[] = [];
      const linkToken = (url: string, label: string): string => {
        const token = `\u0000SLACK_LINK_${links.length}\u0000`;

        const escapedLabel = escapeText(label).replace(/\*\*(.+?)\*\*/g, '*$1*');

        links.push(`<${url}|${escapedLabel}>`);

        return token;
      };
      let transformed = part.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, url: string) => {
        return linkToken(url, label);
      });

      transformed = transformed.replace(/\[([^\]]+)\]/g, (match, label: string) => {
        const url = references.get(label);

        return url === undefined ? match : linkToken(url, label);
      });
      transformed = escapeText(transformed);
      transformed = transformed.replace(/\*\*(.+?)\*\*/g, '*$1*');

      for (const [index, link] of links.entries()) {
        transformed = transformed.replace(`\u0000SLACK_LINK_${index}\u0000`, link);
      }

      return transformed;
    })
    .join('');
};

const parseReferences = (lines: string[]): Map<string, string> => {
  const references = new Map<string, string>();

  for (const line of lines) {
    const definition = /^\[([^\]]+)\]:\s*(\S+)\s*$/.exec(line.trim());

    if (definition !== null) {
      const url = definition[2].replace(/^<|>$/g, '');

      references.set(definition[1], url);
    }
  }

  return references;
};

const isChangelogMetadata = (line: string): boolean => {
  return /^\s*<a name=.*<\/a>\s*$/.test(line) || /^# .+$/.test(line);
};

const convertTableRow = (headers: string[], cells: string[], references: Map<string, string>): string => {
  const commitIndex = headers.findIndex((header) => header.toLowerCase() === 'commit');
  const typeIndex = headers.findIndex((header) => header.toLowerCase() === 'type');
  const descriptionIndex = headers.findIndex((header) => header.toLowerCase() === 'description');

  if (commitIndex !== -1 && typeIndex !== -1 && descriptionIndex !== -1) {
    const commit = transformInline(cells[commitIndex] ?? '', references);
    const type = transformInline(cells[typeIndex] ?? '', references);
    const description = transformInline(cells[descriptionIndex] ?? '', references);

    return `• \`${type}\` ${description} (${commit})`;
  }

  return `• ${cells.map((cell) => transformInline(cell, references)).join(' — ')}`;
};

const appendJoinedLines = (
  lines: string[],
  output: string[],
  references: Map<string, string>,
  prefix = '',
): void => {
  if (lines.length === 0) {
    return;
  }

  output.push(`${prefix}${transformInline(lines.map((line) => line.trim()).join(' '), references)}`);
  lines.length = 0;
};

const appendTableRows = (
  lines: string[],
  index: number,
  headers: string[],
  references: Map<string, string>,
  output: string[],
): number => {
  while (index < lines.length) {
    const row = parseTableRow(lines[index]);

    if (row === undefined || isSeparatorRow(row)) {
      break;
    }

    output.push(convertTableRow(headers, row, references));
    index += 1;
  }

  return index;
};

export const toSlackMarkdown = (block: string): string => {
  const lines = block.split(/\r?\n/);
  const references = parseReferences(lines);
  const output: string[] = [];
  const paragraph: string[] = [];
  const listItem: string[] = [];

  for (let index = 0; index < lines.length;) {
    const line = lines[index];
    const cells = parseTableRow(line);
    const nextCells = lines[index + 1] === undefined ? undefined : parseTableRow(lines[index + 1]);

    if (cells !== undefined && nextCells !== undefined && isSeparatorRow(nextCells)) {
      appendJoinedLines(paragraph, output, references);
      appendJoinedLines(listItem, output, references, '• ');
      index = appendTableRows(lines, index + 2, cells, references, output);

      continue;
    }

    index += 1;

    if (line.trim() === '' || isChangelogMetadata(line) || /^\[[^\]]+\]:\s*\S+\s*$/.test(line.trim())) {
      appendJoinedLines(paragraph, output, references);
      appendJoinedLines(listItem, output, references, '• ');
      output.push('');

      continue;
    }

    const scope = /^### (.+)$/.exec(line);

    if (scope !== null) {
      appendJoinedLines(paragraph, output, references);
      appendJoinedLines(listItem, output, references, '• ');
      output.push(`*${transformInline(scope[1], references)}*`);

      continue;
    }

    const listStart = /^[-*] (.*)$/.exec(line);

    if (listStart !== null) {
      appendJoinedLines(paragraph, output, references);
      appendJoinedLines(listItem, output, references, '• ');
      listItem.push(listStart[1]);

      continue;
    }

    if (listItem.length > 0 && /^\s+\S/.test(line)) {
      listItem.push(line.trim());

      continue;
    }

    appendJoinedLines(listItem, output, references, '• ');
    paragraph.push(line.trim());
  }

  appendJoinedLines(paragraph, output, references);
  appendJoinedLines(listItem, output, references, '• ');

  return output
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

export const buildPublishedMessage = (pkg: PackageInfo, block?: string): string => {
  const converted = block === undefined ? '' : toSlackMarkdown(block);
  const title = `📦 *${pkg.name}@${pkg.version}* published`;

  return converted === '' ? title : `${title}\n\n${converted}`;
};

const formatPackageList = (packages: PackageInfo[]): string => {
  return packages.map((pkg) => `${pkg.name}@${pkg.version}`).join(', ');
};

export const buildFailureMessage = (
  failed: PackageInfo,
  errorMessage: string,
  published: PackageInfo[],
  notAttempted: PackageInfo[],
): string => {
  const firstErrorLine = errorMessage.split(/\r?\n/, 1)[0].replace(/`/g, '\'');
  const lines = [`❌ *${failed.name}@${failed.version}* failed to publish`, `\`${firstErrorLine}\``];

  if (published.length > 0) {
    lines.push(`Published: ${formatPackageList(published)}`);
  }

  if (notAttempted.length > 0) {
    lines.push(`Not attempted: ${formatPackageList(notAttempted)}`);
  }

  return lines.join('\n');
};
