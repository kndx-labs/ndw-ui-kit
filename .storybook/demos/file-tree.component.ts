import {ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal, viewChild} from '@angular/core';
import {
  NDWU_ICON_NAME,
  NdwuButtonComponent,
  NdwuIconComponent,
  NdwuTreeComponent,
  NdwuTreeNodeDirective,
  type NdwuIconName,
  type NdwuTreeAdapter,
} from '@ndw-ui-kit/core';

interface FileNode {
  id: string;
  label: string;
  icon: NdwuIconName;
  isFolder: boolean;
  children?: readonly FileNode[];
  error?: string;
}

const FILE_TREE_ADAPTER: NdwuTreeAdapter<FileNode, string> = {
  key: 'id',
  label: 'label',
  children: 'children',
  // Undefined children mean lazy and expandable; an empty array means known empty.
  hasChildren: (node) => node.isFolder && node.children?.length !== 0,
  icon: 'icon',
};

const INITIAL_NODES: readonly FileNode[] = [
  {
    id: 'workspace',
    label: 'Workspace',
    icon: NDWU_ICON_NAME.FOLDER_S,
    isFolder: true,
    children: [
      {
        id: 'documents',
        label: 'Documents',
        icon: NDWU_ICON_NAME.FOLDER_S,
        isFolder: true,
      },
      {
        id: 'archive',
        label: 'Archive',
        icon: NDWU_ICON_NAME.FOLDER_S,
        isFolder: true,
      },
    ],
  },
];

const LOAD_DELAY_MS = 1000;
const HIGHLIGHT_DELAY_MS = 2000;

@Component({
  selector: 'sb-file-tree',
  templateUrl: './file-tree.component.html',
  styleUrl: './file-tree.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuButtonComponent, NdwuIconComponent, NdwuTreeComponent, NdwuTreeNodeDirective],
})
export class SbFileTreeComponent {
  protected readonly nodes = signal<readonly FileNode[]>(INITIAL_NODES);
  protected readonly nodeAdapter = FILE_TREE_ADAPTER;
  protected readonly expanded = signal<ReadonlySet<string>>(new Set(['workspace']));
  protected readonly selected = signal<string | null>(null);
  protected readonly loading = signal<ReadonlySet<string>>(new Set());
  protected readonly highlighted = signal<ReadonlySet<string>>(new Set());
  protected readonly tree = viewChild(NdwuTreeComponent);
  protected readonly openFolderKey = computed(() => this.findOpenFolder(this.nodes(), this.expanded()));

  private readonly failedOnce = new Set<string>();
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private readonly destroyRef = inject(DestroyRef);
  private highlightTimer: ReturnType<typeof setTimeout> | null = null;
  private nextFileId = 1;

  constructor() {
    this.destroyRef.onDestroy(() => {
      for (const timer of this.timers) {
        clearTimeout(timer);
      }

      this.timers.clear();
    });
  }

  protected onNodeExpanded(node: FileNode): void {
    if (node.children !== undefined) {
      return;
    }

    const shouldFail = node.id === 'archive' && !this.failedOnce.has(node.id);

    if (shouldFail) {
      this.failedOnce.add(node.id);
    }

    this.loading.update((keys) => new Set([...keys, node.id]));
    this.schedule(LOAD_DELAY_MS, () => {
      if (shouldFail) {
        this.nodes.update((nodes) => this.updateNode(nodes, node.id, (current) => ({
          ...current,
          error: 'Could not load. Expand to retry.',
        })));
        this.expanded.update((keys) => this.withoutKey(keys, node.id));
      } else {
        this.nodes.update((nodes) => this.updateNode(nodes, node.id, (current) => {
          const next = {...current};

          delete next.error;

          return {
            ...next,
            children: [
              {id: `${node.id}-report`, label: 'Report.pdf', icon: NDWU_ICON_NAME.FILE_S, isFolder: false},
              {id: `${node.id}-photos`, label: 'Photos', icon: NDWU_ICON_NAME.FOLDER_S, isFolder: true, children: []},
            ],
          };
        }));
      }

      this.loading.update((keys) => this.withoutKey(keys, node.id));
    });
  }

  protected addFile(): void {
    const folderKey = this.openFolderKey();

    if (folderKey === null) {
      return;
    }

    const key = `new-file-${this.nextFileId++}`;

    this.nodes.update((nodes) => this.updateNode(nodes, folderKey, (folder) => ({
      ...folder,
      children: [
        ...(folder.children ?? []),
        {id: key, label: `New file ${this.nextFileId - 1}.txt`, icon: NDWU_ICON_NAME.FILE_S, isFolder: false},
      ],
    })));
    this.highlighted.set(new Set([key]));
    this.tree()?.scrollToNode(key);

    if (this.highlightTimer !== null) {
      clearTimeout(this.highlightTimer);
      this.timers.delete(this.highlightTimer);
    }

    this.highlightTimer = this.schedule(HIGHLIGHT_DELAY_MS, () => {
      this.highlighted.update((keys) => this.withoutKey(keys, key));
      this.highlightTimer = null;
    });
  }

  private schedule(delay: number, callback: () => void): ReturnType<typeof setTimeout> {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      callback();
    }, delay);

    this.timers.add(timer);

    return timer;
  }

  private findOpenFolder(nodes: readonly FileNode[], expanded: ReadonlySet<string>): string | null {
    for (const node of nodes) {
      if (node.isFolder && expanded.has(node.id) && node.children !== undefined) {
        return node.id;
      }

      const childFolder = this.findOpenFolder(node.children ?? [], expanded);

      if (childFolder !== null) {
        return childFolder;
      }
    }

    return null;
  }

  private updateNode(
    nodes: readonly FileNode[],
    key: string,
    update: (node: FileNode) => FileNode,
  ): readonly FileNode[] {
    return nodes.map((node) => {
      if (node.id === key) {
        return update(node);
      }

      if (node.children === undefined) {
        return node;
      }

      return {...node, children: this.updateNode(node.children, key, update)};
    });
  }

  private withoutKey(keys: ReadonlySet<string>, key: string): ReadonlySet<string> {
    const next = new Set(keys);

    next.delete(key);

    return next;
  }
}
