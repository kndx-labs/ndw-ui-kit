import {ChangeDetectionStrategy, Component, signal} from '@angular/core';
import {
  NDWU_ICON_NAME,
  NdwuBadgeComponent,
  NdwuIconComponent,
  NdwuTreeComponent,
  NdwuTreeNodeDirective,
  type NdwuBadgeTone,
  type NdwuIconName,
  type NdwuTreeAdapter,
} from '@ndw-ui-kit/core';

interface StorageNode {
  id: string;
  label: string;
  size: string;
  icon: NdwuIconName;
  tone: NdwuBadgeTone;
  status: string;
  hasChildren: boolean;
  children?: readonly StorageNode[];
}

const STORAGE_NODES: readonly StorageNode[] = [
  {
    id: 'disk-system',
    label: 'System drive',
    size: '256 GB · 184 GB free',
    icon: NDWU_ICON_NAME.FOLDER_S,
    tone: 'positive',
    status: 'Healthy',
    hasChildren: true,
    children: [
      {
        id: 'volume-main',
        label: 'Main volume',
        size: '220 GB · 152 GB free',
        icon: NDWU_ICON_NAME.FOLDER_S,
        tone: 'positive',
        status: 'Mounted',
        hasChildren: false,
      },
      {
        id: 'volume-backup',
        label: 'Recovery volume',
        size: '36 GB · 32 GB free',
        icon: NDWU_ICON_NAME.FOLDER_S,
        tone: 'warning',
        status: 'Read only',
        hasChildren: false,
      },
    ],
  },
  {
    id: 'disk-media',
    label: 'Media drive',
    size: '2 TB · 1.4 TB free',
    icon: NDWU_ICON_NAME.FOLDER_S,
    tone: 'blue',
    status: 'Healthy',
    hasChildren: false,
  },
];

const STORAGE_ADAPTER: NdwuTreeAdapter<StorageNode, string> = {
  key: 'id',
  label: 'label',
  children: 'children',
  hasChildren: 'hasChildren',
  icon: 'icon',
};

@Component({
  selector: 'sb-storage-tree',
  templateUrl: './storage-tree.component.html',
  styleUrl: './storage-tree.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuBadgeComponent, NdwuIconComponent, NdwuTreeComponent, NdwuTreeNodeDirective],
})
export class SbStorageTreeComponent {
  protected readonly nodes = STORAGE_NODES;
  protected readonly nodeAdapter = STORAGE_ADAPTER;
  protected readonly expanded = signal<ReadonlySet<string>>(new Set(['disk-system']));
  protected readonly selected = signal<string | null>('volume-main');
}
