#!/usr/bin/env tsx

import {Builder, parseString} from 'xml2js';
import {promisify} from 'node:util';
import chalk from 'chalk';
import {SPRITE_ICONS_DIR} from './conf';
import {ICON_EXPECTED_DIMENSIONS} from './utils/sprite/svg';
import {normalizeColor} from './utils/fmt';
import {type SvgTransformResult, isPictogramFile, runSvgPreprocess} from './utils/sprite/preprocess';

const parseXML = promisify(parseString);

const SVG_CHILD_ELEMENTS = ['path', 'circle', 'rect', 'ellipse', 'line', 'polygon', 'polyline', 'g', 'use'] as const;

interface XmlNode {
  $?: Record<string, string>;
  [child: string]: unknown;
}

const getXmlNodes = (value: unknown): XmlNode[] => {
  if (Array.isArray(value)) {
    return value as XmlNode[];
  }

  if (typeof value === 'object' && value !== null) {
    return [value as XmlNode];
  }

  return [];
};

/**
 * Recursively replace every fill/stroke color in the element tree with `toColor`.
 * Absent attributes and null-normalized values (none, transparent) are left as is.
 */
const replaceAllColors = (element: XmlNode, toColor: string): void => {
  const attributes = element.$;

  if (normalizeColor(attributes?.fill) !== null && attributes) {
    attributes.fill = toColor;
  }

  if (normalizeColor(attributes?.stroke) !== null && attributes) {
    attributes.stroke = toColor;
  }

  for (const childType of SVG_CHILD_ELEMENTS) {
    for (const child of getXmlNodes(element[childType])) {
      replaceAllColors(child, toColor);
    }
  }
};

const buildXml = (obj: unknown): string => {
  const builder = new Builder({
    headless: true,
    renderOpts: {pretty: false},
  });

  return builder.buildObject(obj);
};

const transformIcon = async (content: string): Promise<SvgTransformResult> => {
  const parsed = await parseXML(content) as {svg?: XmlNode};

  if (!parsed.svg) {
    return {ok: false, reason: 'Invalid SVG structure'};
  }

  replaceAllColors(parsed.svg, 'currentColor');

  return {ok: true, content: buildXml(parsed)};
};

runSvgPreprocess({
  label: 'icon',
  webhookTitle: 'Icon Preprocessing Failures',
  outputDir: SPRITE_ICONS_DIR,
  include: (file) => !isPictogramFile(file),
  expectedDimensions: ICON_EXPECTED_DIMENSIONS,
  transform: transformIcon,
})
  .catch((error: unknown) => {
    console.error(chalk.red('Icon preprocessing failed:'), error);
    process.exit(1);
  });
