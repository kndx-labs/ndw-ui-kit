import {type PackageInfo, ReleasePublishError} from './release-pipeline';

const CHANGELOG_SPLIT_MARKER = '<!-- CHANGELOG SPLIT MARKER -->';
const REFERENCE_DEFINITION_RE = /^\[([^\]]+)\]:\s*(\S+)\s*$/;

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

const transformBold = (text: string): string => {
  return text.replace(/\*\*(.+?)\*\*/g, '*$1*');
};

const slackLinkToken = (index: number): string => {
  return `\u0000SLACK_LINK_${index}\u0000`;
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
        const token = slackLinkToken(links.length);

        const escapedLabel = transformBold(escapeText(label));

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
      transformed = transformBold(transformed);

      for (const [index, link] of links.entries()) {
        transformed = transformed.replace(slackLinkToken(index), link);
      }

      return transformed;
    })
    .join('');
};

const parseReferences = (lines: string[]): Map<string, string> => {
  const references = new Map<string, string>();

  for (const line of lines) {
    const definition = REFERENCE_DEFINITION_RE.exec(line.trim());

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

interface TableColumns {
  commit: number;
  type: number;
  description: number;
}

const findTableColumns = (headers: string[]): TableColumns => {
  return {
    commit: headers.findIndex((header) => header.toLowerCase() === 'commit'),
    type: headers.findIndex((header) => header.toLowerCase() === 'type'),
    description: headers.findIndex((header) => header.toLowerCase() === 'description'),
  };
};

const convertTableRow = (
  cells: string[],
  columns: TableColumns,
  references: Map<string, string>,
): string => {
  if (columns.commit !== -1 && columns.type !== -1 && columns.description !== -1) {
    const commit = transformInline(cells[columns.commit] ?? '', references);
    const type = transformInline(cells[columns.type] ?? '', references);
    const description = transformInline(cells[columns.description] ?? '', references);

    return `• \`${type}\` ${description} (${commit})`;
  }

  return `• ${cells.map((cell) => transformInline(cell, references)).join(' — ')}`;
};

const drainJoinedLines = (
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
  const columns = findTableColumns(headers);

  while (index < lines.length) {
    const row = parseTableRow(lines[index]);

    if (row === undefined || isSeparatorRow(row)) {
      break;
    }

    output.push(convertTableRow(row, columns, references));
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
  const flush = (): void => {
    drainJoinedLines(paragraph, output, references);
    drainJoinedLines(listItem, output, references, '• ');
  };

  for (let index = 0; index < lines.length;) {
    const line = lines[index];
    const cells = parseTableRow(line);
    const nextCells = lines[index + 1] === undefined ? undefined : parseTableRow(lines[index + 1]);

    if (cells !== undefined && nextCells !== undefined && isSeparatorRow(nextCells)) {
      flush();
      index = appendTableRows(lines, index + 2, cells, references, output);

      continue;
    }

    index += 1;

    if (line.trim() === '' || isChangelogMetadata(line) || REFERENCE_DEFINITION_RE.test(line.trim())) {
      flush();
      output.push('');

      continue;
    }

    const scope = /^### (.+)$/.exec(line);

    if (scope !== null) {
      flush();
      output.push(`*${transformInline(scope[1], references)}*`);

      continue;
    }

    const listStart = /^[-*] (.*)$/.exec(line);

    if (listStart !== null) {
      flush();
      listItem.push(listStart[1]);

      continue;
    }

    if (listItem.length > 0 && /^\s+\S/.test(line)) {
      listItem.push(line.trim());

      continue;
    }

    drainJoinedLines(listItem, output, references, '• ');
    paragraph.push(line.trim());
  }

  flush();

  return output
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

export const formatPackageVersion = (pkg: PackageInfo): string => {
  return `${pkg.name}@${pkg.version}`;
};

export const buildPublishedMessage = (pkg: PackageInfo, block?: string): string => {
  const converted = block === undefined ? '' : toSlackMarkdown(block);
  const title = `📦 *${formatPackageVersion(pkg)}* published`;

  return converted === '' ? title : `${title}\n\n${converted}`;
};

const formatPackageList = (packages: PackageInfo[]): string => {
  return packages.map(formatPackageVersion).join(', ');
};

export const buildFailureMessage = (error: ReleasePublishError): string => {
  const firstErrorLine = error.message.split(/\r?\n/, 1)[0].replace(/`/g, '\'');
  const lines = [
    `❌ *${formatPackageVersion(error.failed)}* failed to publish`,
    `\`${firstErrorLine}\``,
  ];

  if (error.published.length > 0) {
    lines.push(`Published: ${formatPackageList(error.published)}`);
  }

  if (error.notAttempted.length > 0) {
    lines.push(`Not attempted: ${formatPackageList(error.notAttempted)}`);
  }

  return lines.join('\n');
};
