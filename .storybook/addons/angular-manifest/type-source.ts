import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {parser, types as t} from 'storybook/internal/babel';

interface SourceFile {
  code: string;
  statements: t.Statement[];
}

const PARSER_PLUGINS: parser.ParserPlugin[] = ['typescript', 'decorators-legacy'];

const unwrapExport = (statement: t.Statement): t.Statement => {
  if ((t.isExportNamedDeclaration(statement) || t.isExportDefaultDeclaration(statement)) && t.isStatement(statement.declaration)) {
    return statement.declaration;
  }

  return statement;
};

type ClassMember = t.ClassBody['body'][number];

const NG_HOOK = /^ng[A-Z]/;

const classDeclaration = (source: SourceFile, className: string): t.ClassDeclaration | null => {
  const declaration = source.statements
    .map(unwrapExport)
    .find((statement): statement is t.ClassDeclaration => t.isClassDeclaration(statement) && statement.id?.name === className);

  return declaration ?? null;
};

const memberName = (member: ClassMember): string | null => {
  return 'key' in member && t.isIdentifier(member.key) ? member.key.name : null;
};

const isPublicInstance = (member: ClassMember): boolean => {
  const accessibility = 'accessibility' in member ? member.accessibility : undefined;
  const isStatic = 'static' in member && member.static === true;

  return accessibility !== 'private' && accessibility !== 'protected' && !isStatic;
};

const lineStart = (code: string, offset: number): number => {
  return code.lastIndexOf('\n', offset - 1) + 1;
};

const reindent = (text: string): string => {
  const lines = text.split('\n');
  const indents = lines.filter((line) => line.trim()).map((line) => /^\s*/.exec(line)?.[0].length ?? 0);
  const common = Math.min(...indents);

  return lines.map((line) => (line.trim() ? `  ${line.slice(common)}` : '')).join('\n');
};

const signatureEnd = (member: ClassMember, name: string, overloaded: Set<string | null>): number | null => {
  if (t.isTSDeclareMethod(member)) {
    return member.end ?? null;
  }

  if (t.isClassMethod(member) && member.kind === 'method' && !overloaded.has(name)) {
    return member.body.start ?? null;
  }

  if (t.isClassProperty(member) && member.readonly && member.typeAnnotation) {
    return member.typeAnnotation.end ?? null;
  }

  return null;
};

const memberSignature = (source: SourceFile, member: ClassMember, overloaded: Set<string | null>): string | null => {
  const name = memberName(member);

  if (name === null || name === 'constructor' || NG_HOOK.test(name) || !isPublicInstance(member)) {
    return null;
  }

  const end = signatureEnd(member, name, overloaded);
  const {start} = member;

  if (end === null || start === null || start === undefined) {
    return null;
  }

  const decorators = 'decorators' in member ? member.decorators : null;
  const signatureStart = decorators?.at(-1)?.end ?? start;
  const {code} = source;
  const body = code
    .slice(signatureStart, end)
    .trim()
    .replace(/;$/, '')
    .replace(/^public\s+/, '');
  const signature = `${code.slice(lineStart(code, start), start)}${body};`;
  const doc = member.leadingComments
    ?.filter((comment) => comment.type === 'CommentBlock' && comment.value.startsWith('*'))
    .at(-1);

  return doc ? `${code.slice(lineStart(code, doc.start ?? 0), doc.end ?? 0)}\n${signature}` : signature;
};

/**
 * Reads interface / type alias declarations and class type parameters verbatim from the library sources: Compodoc's
 * JSON merges generic arguments (`Record<K | V>`), turns object types into `literal type` and has no component type
 * parameters. `files` lists the files read, for the manifest cache.
 */
export class TypeSources {
  public readonly files = new Set<string>();
  private readonly sources = new Map<string, SourceFile | null>();

  constructor(
    private readonly rootDir: string,
    private readonly declarationFiles: Map<string, string>,
  ) {}

  public has(name: string): boolean {
    return this.declarationFiles.has(name);
  }

  public declaration(name: string): string | null {
    const file = this.declarationFiles.get(name);

    if (!file) {
      return null;
    }

    const node = this.find(file, (statement) => {
      return (t.isTSInterfaceDeclaration(statement) || t.isTSTypeAliasDeclaration(statement)) && statement.id.name === name;
    });

    return node ? `export ${node}` : null;
  }

  public typeParameters(file: string, className: string): string | null {
    const source = this.source(file);
    const declaration = source ? classDeclaration(source, className) : null;

    return source && declaration?.typeParameters ? this.text(source, declaration.typeParameters) : null;
  }

  public classMembers(file: string, className: string): string | null {
    const source = this.source(file);
    const declaration = source ? classDeclaration(source, className) : null;

    if (!source || !declaration) {
      return null;
    }

    const members = declaration.body.body;
    const overloaded = new Set(
      members.filter((member) => t.isTSDeclareMethod(member) && isPublicInstance(member)).map(memberName),
    );
    const blocks = members.flatMap((member) => {
      const signature = memberSignature(source, member, overloaded);

      return signature === null ? [] : [reindent(signature)];
    });

    if (blocks.length === 0) {
      return null;
    }

    const typeParameters = declaration.typeParameters ? this.text(source, declaration.typeParameters) : '';

    return `export declare class ${className}${typeParameters} {\n${blocks.join('\n')}\n}`;
  }

  private find(file: string, matches: (statement: t.Statement) => boolean): string | null {
    const source = this.source(file);
    const statement = source?.statements.map(unwrapExport).find(matches);

    return source && statement ? this.text(source, statement) : null;
  }

  private text(source: SourceFile, node: t.Node): string {
    return source.code.slice(node.start ?? 0, node.end ?? 0);
  }

  private source(file: string): SourceFile | null {
    const path = join(this.rootDir, file);

    if (!this.sources.has(path)) {
      this.sources.set(path, this.parse(path));
    }

    return this.sources.get(path) ?? null;
  }

  private parse(path: string): SourceFile | null {
    try {
      const code = readFileSync(path, 'utf8');

      this.files.add(path);

      return {code, statements: parser.parse(code, {sourceType: 'module', plugins: PARSER_PLUGINS}).program.body};
    } catch {
      return null;
    }
  }
}
