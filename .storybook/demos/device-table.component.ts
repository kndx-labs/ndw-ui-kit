import {ChangeDetectionStrategy, Component, computed, signal} from '@angular/core';
import {
  NDWU_ICON_NAME,
  NdwuBadgeComponent,
  NdwuButtonComponent,
  NdwuCheckboxComponent,
  NdwuIconButtonComponent,
  NdwuIconComponent,
  NdwuToggleComponent,
} from '@ndw-ui-kit/core';
import {
  NdwuCellDefDirective,
  NdwuCellDirective,
  NdwuColumnDefDirective,
  NdwuColumnPinComponent,
  NdwuColumnResizeDirective,
  NdwuHeaderCellDefDirective,
  NdwuHeaderCellDirective,
  NdwuHeaderRowComponent,
  NdwuHeaderRowDefDirective,
  NdwuNoDataRowDirective,
  NdwuPaginatorComponent,
  NdwuRowComponent,
  NdwuRowDefDirective,
  NdwuSortDirective,
  NdwuSortHeaderComponent,
  NdwuTableComponent,
  NdwuTableDataSource,
  NdwuTableSkeletonComponent,
  NdwuTableToolbarComponent,
} from '@ndw-ui-kit/core/table';
import {NdwuEmptyStateComponent} from '@ndw-ui-kit/core/widgets';
import {DEVICES, Device, TABLE_TEXTS} from '../helpers/story-table';

const NAME_PREFIXES = ['Guest', 'Lab', 'Office', 'Mesh', 'Repeater'] as const;
const BANDS = ['2.4 GHz', '5 GHz'] as const;
const STATUSES = ['online', 'offline'] as const satisfies readonly Device['status'][];

const pick = <T>(values: readonly [T, ...T[]], index: number): T => {
  return values[index % values.length] ?? values[0];
};

@Component({
  selector: 'sb-device-table',
  templateUrl: './device-table.component.html',
  styleUrl: './device-table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NdwuTableComponent,
    NdwuColumnDefDirective,
    NdwuHeaderCellDefDirective,
    NdwuCellDefDirective,
    NdwuHeaderCellDirective,
    NdwuCellDirective,
    NdwuHeaderRowDefDirective,
    NdwuRowDefDirective,
    NdwuHeaderRowComponent,
    NdwuRowComponent,
    NdwuNoDataRowDirective,
    NdwuSortDirective,
    NdwuSortHeaderComponent,
    NdwuPaginatorComponent,
    NdwuTableToolbarComponent,
    NdwuColumnResizeDirective,
    NdwuTableSkeletonComponent,
    NdwuColumnPinComponent,
    NdwuBadgeComponent,
    NdwuButtonComponent,
    NdwuEmptyStateComponent,
    NdwuCheckboxComponent,
    NdwuIconButtonComponent,
    NdwuIconComponent,
    NdwuToggleComponent,
  ],
})
export class SbDeviceTableComponent {
  protected readonly ICON_NAME = NDWU_ICON_NAME;

  protected readonly texts = TABLE_TEXTS;

  protected readonly dataSource = new NdwuTableDataSource<Device>({
    filterPredicate: (device, filter) => {
      return device.name.toLowerCase().includes(filter)
        || device.ip.includes(filter)
        || device.band.toLowerCase().includes(filter);
    },
  });

  protected readonly rows = this.dataSource.data;

  protected readonly displayedColumns = ['select', 'enabled', 'name', 'band', 'ip', 'status', 'actions'];
  protected readonly skeletonWidths = ['48px', '72px', '170px', '88px', '130px', '96px', '88px'];

  protected readonly namePinned = signal(false);

  private readonly selectedIds = signal<ReadonlySet<number>>(new Set());
  protected readonly selectedCount = computed(() => this.selectedIds().size);
  protected readonly loading = signal(false);
  private readonly expandedIds = signal<ReadonlySet<number>>(new Set());
  private readonly toggledIds = signal<ReadonlySet<number>>(new Set());
  protected readonly lastAction = signal<string | null>(null);

  protected readonly pageIndex = this.dataSource.pageIndex;
  protected readonly pageSize = this.dataSource.pageSize;

  protected readonly visibleRows = this.dataSource.page;

  constructor() {
    this.rows.set(DEVICES);
    this.pageSize.set(5);
  }

  private readonly pageSelectedCount = computed(() => {
    const ids = this.selectedIds();

    return this.visibleRows().filter((device) => ids.has(device.id)).length;
  });

  protected readonly isAllSelected = computed(() => {
    const page = this.visibleRows();

    return page.length > 0 && this.pageSelectedCount() === page.length;
  });

  protected readonly isIndeterminate = computed(() => {
    const count = this.pageSelectedCount();

    return count > 0 && count < this.visibleRows().length;
  });

  protected isSelected(device: Device): boolean {
    return this.selectedIds().has(device.id);
  }

  protected toggleRow(device: Device): void {
    this.selectedIds.update((ids) => this.toggled(ids, device.id));
  }

  protected toggleAll(): void {
    const page = this.visibleRows();
    const next = new Set(this.selectedIds());

    if (this.isAllSelected()) {
      page.forEach((device) => next.delete(device.id));
    } else {
      page.forEach((device) => next.add(device.id));
    }

    this.selectedIds.set(next);
  }

  protected onFilterChange(event: Event): void {
    this.dataSource.filter.set((event.target as HTMLInputElement).value);
    this.pageIndex.set(0);
  }

  protected toggleExpand(device: Device): void {
    this.expandedIds.update((ids) => this.toggled(ids, device.id));
  }

  protected isExpanded(device: Device): boolean {
    return this.expandedIds().has(device.id);
  }

  protected isDetailRow = (_index: number, _row: Device): boolean => true;

  protected toggleLoading(): void {
    this.loading.update((loading) => !loading);
  }

  protected isEnabled(device: Device): boolean {
    return this.toggledIds().has(device.id) ? device.status !== 'online' : device.status === 'online';
  }

  protected toggleEnabled(device: Device): void {
    this.toggledIds.update((ids) => this.toggled(ids, device.id));
  }

  protected onRowMenu(device: Device): void {
    this.lastAction.set(`Row menu: ${device.name}`);
  }

  protected onDelete(device: Device): void {
    this.removeRows([device]);
    this.lastAction.set(`Deleted ${device.name}`);
  }

  protected onAdd(): void {
    const device = this.nextDevice();

    this.rows.update((rows) => [...rows, device]);
    this.pageIndex.set(Math.max(0, Math.ceil(this.rows().length / this.pageSize()) - 1));
    this.lastAction.set(`Added ${device.name}`);
  }

  protected onDeleteSelected(): void {
    const ids = this.selectedIds();
    const doomed = this.rows().filter((device) => ids.has(device.id));

    if (doomed.length === 0) {
      return;
    }

    this.removeRows(doomed);
    this.lastAction.set(`Deleted ${doomed.length} device(s)`);
  }

  protected onSettings(): void {
    this.lastAction.set('Column settings');
  }

  protected macFor(device: Device): string {
    return `AA:BB:CC:${device.id.toString().padStart(2, '0')}:DD:EE`;
  }

  protected dbmFor(device: Device): number {
    return 30 + device.id * 3;
  }

  protected trackById(_index: number, device: Device): number {
    return device.id;
  }

  private nextDevice(): Device {
    const id = this.rows().reduce((max, device) => Math.max(max, device.id), 0) + 1;

    return {
      id,
      name: `${pick(NAME_PREFIXES, id)}-${1000 + id}`,
      band: pick(BANDS, id),
      ip: `192.168.1.${120 + id}`,
      status: pick(STATUSES, id),
    };
  }

  private removeRows(doomed: readonly Device[]): void {
    const ids = new Set(doomed.map((device) => device.id));

    this.rows.update((rows) => rows.filter((device) => !ids.has(device.id)));
    this.selectedIds.update((set) => new Set([...set].filter((id) => !ids.has(id))));
    this.expandedIds.update((set) => new Set([...set].filter((id) => !ids.has(id))));
  }

  private toggled(ids: ReadonlySet<number>, id: number): ReadonlySet<number> {
    const next = new Set(ids);

    if (!next.delete(id)) {
      next.add(id);
    }

    return next;
  }
}
