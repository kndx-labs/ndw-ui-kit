import {referencedTypes} from './api-description.js';
import {CompodocService, CompodocValues} from './compodoc.js';
import {TypeSources} from './type-source.js';

export interface ServiceDescriptionInput {
  service: CompodocService;
  classFiles: Map<string, string>;
  values: CompodocValues;
  typeSources: TypeSources;
  importLine: string | null;
  typesPointer: string | null;
}

const MAX_SERVICE_TYPES = 24;

const injectProperty = (name: string): string => {
  const base = name.replace(/^Ndwu/, '');

  return `${base.charAt(0).toLowerCase()}${base.slice(1)}`;
};

const COMMENTS = /\/\*[\s\S]*?\*\/|\/\/.*$/gm;

const referencedClasses = (members: string, {service, classFiles, typeSources}: ServiceDescriptionInput): string[] => {
  const code = members.replace(COMMENTS, '');
  const names = [...new Set(code.match(/\b[A-Z]\w*/g) ?? [])].filter((name) => name !== service.name);

  return names.flatMap((name) => {
    const file = classFiles.get(name);
    const declaration = file ? typeSources.classMembers(file, name) : null;

    return declaration ? [declaration] : [];
  });
};

export const buildServiceDescription = (input: ServiceDescriptionInput): string => {
  const {service, values, typeSources, importLine, typesPointer} = input;
  const members = typeSources.classMembers(service.file, service.name);
  const classes = members && typesPointer === null ? referencedClasses(members, input) : [];
  const types = typesPointer === null
    ? referencedTypes({typeSources, values}, [members ?? '', ...classes], {limit: MAX_SERVICE_TYPES, nestedRoots: true})
    : [];
  const declarations = [...classes, ...types];
  const parts: string[] = [];

  if (importLine) {
    parts.push(`**Import:** \`${importLine}\``, '');
  }

  parts.push(`**Usage:** \`private readonly ${injectProperty(service.name)} = inject(${service.name});\``, '');

  if (members) {
    parts.push('## Methods', '', '```ts', members, '```', '');
  }

  if (declarations.length > 0) {
    parts.push('## Types', '', '```ts', declarations.join('\n\n'), '```', '');
  }

  if (typesPointer !== null) {
    parts.push(`Types: see \`${typesPointer}\`.`, '');
  }

  return parts.join('\n').trim();
};
