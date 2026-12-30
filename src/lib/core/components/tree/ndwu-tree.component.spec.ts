import {ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal} from '@angular/core';
import {TestBed, type ComponentFixture} from '@angular/core/testing';
import {By} from '@angular/platform-browser';
import {describe, expect, it, vi} from 'vitest';
import {NdwuTreeComponent} from './ndwu-tree.component';
import {NdwuTreeNodeDirective} from './ndwu-tree-node.directive';
import type {NdwuTreeAdapter, NdwuTreeExpandOn} from './ndwu-tree.types';

interface TreeNode {
  id: string;
  children?: TreeNode[];
  hasChildren?: boolean;
  disabled?: boolean;
  meta?: string;
  icon?: 'file_S';
}

const NODE_ADAPTER: NdwuTreeAdapter<TreeNode, string> = {
  key: 'id',
  label: 'id',
  children: 'children',
  hasChildren: 'hasChildren',
  disabled: 'disabled',
  icon: 'icon',
  meta: 'meta',
};

const createNodes = (): TreeNode[] => [
  {id: 'docs', hasChildren: true},
  {id: 'media', hasChildren: true, children: [{id: 'photo'}]},
  {id: 'readme', meta: '4 KB', icon: 'file_S'},
  {id: 'locked', hasChildren: true, disabled: true, children: [{id: 'secret'}]},
];

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuTreeComponent],
  template: `
    <ndwu-tree
      ariaLabel="Files"
      [nodes]="nodes()"
      [nodeAdapter]="nodeAdapter"
      [loading]="loading()"
      [highlighted]="highlighted()"
      [expandOn]="expandOn()"
      [(expanded)]="expanded"
      [(selected)]="selected"
      (selectedChange)="onSelectedChange($event)"
      (expandedChange)="onExpandedChange($event)"
      (nodeExpanded)="onNodeExpanded($event)"
    />
  `,
})
class TreeTestHostComponent {
  public readonly nodes = signal<TreeNode[]>(createNodes());
  public readonly nodeAdapter = NODE_ADAPTER;
  public readonly expanded = signal<ReadonlySet<string>>(new Set());
  public readonly selected = signal<string | null>(null);
  public readonly loading = signal<ReadonlySet<string>>(new Set());
  public readonly highlighted = signal<ReadonlySet<string>>(new Set());
  public readonly expandOn = signal<NdwuTreeExpandOn>('toggle');
  public readonly expandedNodes: string[] = [];
  public onNodeExpanded: (node: TreeNode) => void = (node) => this.expandedNodes.push(node.id);
  public onSelectedChange: (key: string) => void = () => {};
  public onExpandedChange: (keys: ReadonlySet<string>) => void = () => {};
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuTreeComponent, NdwuTreeNodeDirective],
  template: `
    <ndwu-tree
      ariaLabel="Files"
      [nodes]="nodes()"
      [nodeAdapter]="nodeAdapter"
      [(expanded)]="expanded"
      [(selected)]="selected"
    >
      <ng-template
        [ndwuTreeNode]="nodes()"
        let-node
        let-level="level"
        let-expanded="expanded"
        let-selected="selected"
        let-disabled="disabled"
      >
        <span class="custom">{{ node.id }}|{{ level }}|{{ expanded }}|{{ selected }}|{{ disabled }}</span>
      </ng-template>
    </ndwu-tree>
  `,
})
class TreeTemplateTestHostComponent {
  public readonly nodes = signal<TreeNode[]>(createNodes());
  public readonly nodeAdapter = NODE_ADAPTER;
  public readonly expanded = signal<ReadonlySet<string>>(new Set());
  public readonly selected = signal<string | null>(null);
}

const originalScrollIntoView = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
const scrollIntoViewMock = vi.fn();

const createFixture = (): ComponentFixture<TreeTestHostComponent> => {
  const fixture = TestBed.createComponent(TreeTestHostComponent);

  fixture.detectChanges();

  return fixture;
};

const row = (fixture: ComponentFixture<TreeTestHostComponent>, key: string): HTMLElement => {
  const rows = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.ndwu-tree__row')];
  const found = rows.find((element) => element.querySelector('.ndwu-tree__label')?.textContent?.trim() === key);

  if (!found) {
    throw new Error(`Tree row ${key} not found`);
  }

  return found;
};

const toggle = (fixture: ComponentFixture<TreeTestHostComponent>, key: string): HTMLElement => {
  const found = row(fixture, key).querySelector<HTMLElement>('.ndwu-tree__toggle');

  if (!found) {
    throw new Error(`Tree toggle ${key} not found`);
  }

  return found;
};

const tree = (fixture: ComponentFixture<TreeTestHostComponent>): NdwuTreeComponent<TreeNode, string> => {
  const component = fixture.debugElement.query(By.directive(NdwuTreeComponent))?.componentInstance;

  if (!component) {
    throw new Error('Tree component not found');
  }

  return component as NdwuTreeComponent<TreeNode, string>;
};

describe('NdwuTreeComponent', () => {
  beforeEach(() => {
    scrollIntoViewMock.mockReset();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoViewMock,
    });
    TestBed.configureTestingModule({
      imports: [TreeTestHostComponent, TreeTemplateTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();

    if (originalScrollIntoView) {
      Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalScrollIntoView);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
    }
  });

  it('names the tree and renders default content from the adapter', () => {
    const fixture = createFixture();

    expect((fixture.nativeElement as HTMLElement).querySelector('[role="tree"]')?.getAttribute('aria-label')).toBe('Files');
    expect(row(fixture, 'readme').querySelector('.ndwu-tree__label')?.textContent?.trim()).toBe('readme');
    expect(row(fixture, 'readme').querySelector('.ndwu-tree__meta')?.textContent?.trim()).toBe('4 KB');
    expect(row(fixture, 'readme').querySelector('ndwu-icon')).not.toBeNull();
  });

  it('expands from the chevron without selecting', () => {
    const fixture = createFixture();
    const host = fixture.componentInstance;

    toggle(fixture, 'media').click();
    fixture.detectChanges();
    expect([...host.expanded()]).toEqual(['media']);
    expect(host.expandedNodes).toEqual(['media']);
    expect(host.selected()).toBeNull();
    expect(row(fixture, 'photo').getAttribute('aria-level')).toBe('2');
  });

  it('emits nodeExpanded for user expansion only', () => {
    const fixture = createFixture();
    const host = fixture.componentInstance;

    host.expanded.set(new Set(['media']));
    fixture.detectChanges();
    toggle(fixture, 'media').click();
    fixture.detectChanges();
    expect(host.expandedNodes).toEqual([]);
    toggle(fixture, 'media').click();
    expect(host.expandedNodes).toEqual(['media']);
  });

  it.each([
    {expandOn: 'toggle', afterClick: [], afterDblclick: []},
    {expandOn: 'click', afterClick: ['media'], afterDblclick: ['media']},
    {expandOn: 'dblclick', afterClick: [], afterDblclick: ['media']},
  ] as const)('row clicks with expandOn=$expandOn', ({expandOn, afterClick, afterDblclick}) => {
    const fixture = createFixture();
    const host = fixture.componentInstance;

    host.expandOn.set(expandOn);
    fixture.detectChanges();
    row(fixture, 'media').click();
    fixture.detectChanges();
    expect(host.selected()).toBe('media');
    expect([...host.expanded()]).toEqual(afterClick);
    row(fixture, 'media').dispatchEvent(new MouseEvent('dblclick', {bubbles: true}));
    expect([...host.expanded()]).toEqual(afterDblclick);
  });

  it('treats a double click on a lazy chevron as one expansion', () => {
    const fixture = createFixture();
    const host = fixture.componentInstance;

    host.expandOn.set('dblclick');
    host.onNodeExpanded = (node) => {
      host.expandedNodes.push(node.id);
      host.loading.set(new Set([node.id]));
    };
    fixture.detectChanges();
    toggle(fixture, 'docs').click();
    fixture.detectChanges();
    toggle(fixture, 'docs').click();
    toggle(fixture, 'docs').dispatchEvent(new MouseEvent('dblclick', {bubbles: true}));
    expect(host.expandedNodes).toEqual(['docs']);
    expect([...host.expanded()]).toEqual(['docs']);
    expect(host.selected()).toBeNull();
  });

  it('collapses again when the load fails at once, and allows a retry', () => {
    const fixture = createFixture();
    const host = fixture.componentInstance;

    host.onNodeExpanded = (node) => {
      host.expandedNodes.push(node.id);
      host.expanded.set(new Set());
    };
    toggle(fixture, 'docs').click();
    fixture.detectChanges();
    expect(row(fixture, 'docs').getAttribute('aria-expanded')).toBe('false');
    toggle(fixture, 'docs').click();
    expect(host.expandedNodes).toEqual(['docs', 'docs']);
  });

  it('shows the value of a consumer that rejects a change in the handler', () => {
    const fixture = createFixture();
    const host = fixture.componentInstance;
    const expanded: ReadonlySet<string> = new Set(['media']);

    host.expanded.set(expanded);
    host.selected.set('readme');
    host.onSelectedChange = () => host.selected.set('readme');
    host.onExpandedChange = () => host.expanded.set(expanded);
    fixture.detectChanges();
    row(fixture, 'photo').click();
    toggle(fixture, 'media').click();
    fixture.detectChanges();
    expect(row(fixture, 'photo').getAttribute('aria-selected')).toBe('false');
    expect(row(fixture, 'readme').getAttribute('aria-selected')).toBe('true');
    expect(row(fixture, 'media').getAttribute('aria-expanded')).toBe('true');
  });

  it('shows a spinner instead of the chevron while loading', () => {
    const fixture = createFixture();

    fixture.componentInstance.loading.set(new Set(['docs']));
    fixture.detectChanges();
    expect(toggle(fixture, 'docs').querySelector('ndwu-spokes-loader')).not.toBeNull();
    expect(toggle(fixture, 'docs').querySelector('ndwu-icon')).toBeNull();
  });

  it('does not select or expand a disabled row', () => {
    const fixture = createFixture();

    toggle(fixture, 'locked').click();
    row(fixture, 'locked').click();
    expect([...fixture.componentInstance.expanded()]).toEqual([]);
    expect(fixture.componentInstance.selected()).toBeNull();
  });

  it('indents by level and marks states with classes', () => {
    const fixture = createFixture();
    const host = fixture.componentInstance;

    host.expanded.set(new Set(['media']));
    host.selected.set('photo');
    host.highlighted.set(new Set(['readme']));
    fixture.detectChanges();
    expect(row(fixture, 'media').style.paddingLeft).toBe('12px');
    expect(row(fixture, 'photo').style.paddingLeft).toBe('40px');
    expect(row(fixture, 'photo').classList).toContain('ndwu-tree__row--selected');
    expect(row(fixture, 'readme').classList).toContain('ndwu-tree__row--highlighted');
    expect(row(fixture, 'locked').classList).toContain('ndwu-tree__row--disabled');
  });

  it('scrolls to a node revealed in the same tick and ignores unknown keys', () => {
    const fixture = createFixture();

    fixture.componentInstance.expanded.set(new Set(['media']));
    tree(fixture).scrollToNode('photo');
    tree(fixture).scrollToNode('nope');
    fixture.detectChanges();
    expect(scrollIntoViewMock.mock.contexts).toEqual([row(fixture, 'photo')]);
    expect(scrollIntoViewMock).toHaveBeenCalledWith({block: 'nearest'});
  });

  it('provides all five values to custom node content', () => {
    const fixture = TestBed.createComponent(TreeTemplateTestHostComponent);

    fixture.detectChanges();

    const customText = (): string => {
      const element = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.custom')]
        .find((entry) => entry.textContent?.startsWith('media|'));

      return element?.textContent?.trim() ?? '';
    };

    expect(customText()).toBe('media|1|false|false|false');

    const mediaContent = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.custom')]
      .find((entry) => entry.textContent?.startsWith('media|'));
    const mediaRow = mediaContent?.closest<HTMLElement>('.ndwu-tree__row');
    const toggleElement = mediaRow?.querySelector<HTMLElement>('.ndwu-tree__toggle');

    toggleElement?.click();
    fixture.detectChanges();
    mediaRow?.click();
    fixture.detectChanges();
    expect(customText()).toBe('media|1|true|true|false');
  });

  it('defaults to double-click expansion when expandOn is unbound', () => {
    const fixture = TestBed.createComponent(TreeTemplateTestHostComponent);

    fixture.detectChanges();

    const mediaRow = (): HTMLElement => {
      const found = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.custom')]
        .find((element) => element.textContent?.trim().startsWith('media|'))
        ?.closest<HTMLElement>('.ndwu-tree__row');

      if (!found) {
        throw new Error('Tree row media not found');
      }

      return found;
    };

    mediaRow().click();
    fixture.detectChanges();
    expect([...fixture.componentInstance.expanded()]).toEqual([]);

    mediaRow().dispatchEvent(new MouseEvent('dblclick', {bubbles: true}));
    fixture.detectChanges();
    expect([...fixture.componentInstance.expanded()]).toEqual(['media']);
  });
});
