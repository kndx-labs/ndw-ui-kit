import {expectTypeOf} from 'vitest';
import type {NdwuOption, NdwuOptionAdapter, NdwuOptionConfig, NdwuOptionFieldKey} from './shared.types';
import {NDWU_DEFAULT_OPTION_ADAPTER, ndwuMapRawOptionsByValue, ndwuNormalizeOptions} from './options';

describe('ndwuMapRawOptionsByValue', () => {
  it('maps raw options to normalized values by index', () => {
    const rawOptions = [{id: 'first'}, {id: 'second'}];
    const normalizedOptions: NdwuOption[] = [
      {value: 'value-a', label: 'A'},
      {value: 'value-b', label: 'B'},
    ];

    const rawByValue = ndwuMapRawOptionsByValue(rawOptions, normalizedOptions);

    expect(rawByValue.get('value-a')).toBe(rawOptions[0]);
    expect(rawByValue.get('value-b')).toBe(rawOptions[1]);
  });

  it('keeps the last raw option for duplicate normalized values', () => {
    const first = {id: 'first'};
    const last = {id: 'last'};
    const rawByValue = ndwuMapRawOptionsByValue(
      [first, last],
      [
        {value: 'duplicate', label: 'First'},
        {value: 'duplicate', label: 'Last'},
      ],
    );

    expect(rawByValue.get('duplicate')).toBe(last);
  });
});

describe('ndwuNormalizeOptions option variant', () => {
  it('preserves the default adapter variant', () => {
    const options = ndwuNormalizeOptions(
      [{value: 1, label: 'a', variant: 'danger'}],
      NDWU_DEFAULT_OPTION_ADAPTER,
    );
    const option = options.at(0);

    expect(option).toBeDefined();

    if (!option) {
      return;
    }

    expect(option).toMatchObject({variant: 'danger'});
  });

  it('omits variant when the adapter resolves it as undefined', () => {
    const options = ndwuNormalizeOptions(
      [{value: 1, label: 'a'}],
      NDWU_DEFAULT_OPTION_ADAPTER,
    );

    const option = options.at(0);

    expect(option).toBeDefined();

    if (!option) {
      return;
    }

    expect('variant' in option).toBe(false);
  });

  it('supports a function selector for variant', () => {
    interface Item {
      id: number;
      title: string;
      destructive: boolean;
    }

    const adapter: NdwuOptionAdapter<Item> = {
      value: 'id',
      label: 'title',
      variant: (item) => item.destructive ? 'danger' : undefined,
    };
    const options = ndwuNormalizeOptions(
      [
        {id: 1, title: 'danger', destructive: true},
        {id: 2, title: 'default', destructive: false},
      ],
      adapter,
    );

    const dangerOption = options.at(0);
    const defaultOption = options.at(1);

    expect(dangerOption).toBeDefined();
    expect(defaultOption).toBeDefined();

    if (!dangerOption || !defaultOption) {
      return;
    }

    expect(dangerOption).toMatchObject({variant: 'danger'});
    expect('variant' in defaultOption).toBe(false);
  });
});

describe('ndwuNormalizeOptions nullable fields', () => {
  interface NullableItem {
    id: number;
    name: string;
    note: string | null;
    kind: 'danger' | null;
    group: string | null;
    off: boolean | null;
  }

  const item: NullableItem = {id: 1, name: 'a', note: null, kind: null, group: null, off: null};

  it('omits optional fields resolved as null by key', () => {
    const adapter: NdwuOptionAdapter<NullableItem> = {
      value: 'id',
      label: 'name',
      secondaryText: 'note',
      variant: 'kind',
      groupId: 'group',
      disabled: 'off',
      hidden: 'off',
    };

    expect(ndwuNormalizeOptions([item], adapter)).toStrictEqual([
      {value: 1, label: 'a', disabled: false, hidden: false},
    ]);
  });

  it('omits optional fields resolved as null by function', () => {
    const adapter: NdwuOptionAdapter<NullableItem> = {
      value: 'id',
      label: 'name',
      secondaryText: () => null,
      variant: () => null,
      groupId: () => null,
    };

    expect(ndwuNormalizeOptions([item], adapter)).toStrictEqual([
      {value: 1, label: 'a', disabled: false, hidden: false},
    ]);
  });

  it('keeps an empty string in optional text fields', () => {
    const adapter: NdwuOptionAdapter<NullableItem> = {
      value: 'id',
      label: 'name',
      secondaryText: () => '',
      groupId: () => '',
    };

    expect(ndwuNormalizeOptions([item], adapter)).toStrictEqual([
      {value: 1, label: 'a', secondaryText: '', groupId: '', disabled: false, hidden: false},
    ]);
  });

  it('calls each selector once, label after the optional text fields', () => {
    const calls: string[] = [];
    const track = <R>(name: string, result: R) => (): R => {
      calls.push(name);

      return result;
    };

    ndwuNormalizeOptions([item], {
      value: track('value', 1),
      label: track('label', 'a'),
      secondaryText: track('secondaryText', 'b'),
      variant: track('variant', null),
      groupId: track('groupId', null),
      disabled: track('disabled', false),
      hidden: track('hidden', false),
    });

    expect(calls).toEqual(['value', 'secondaryText', 'variant', 'groupId', 'label', 'disabled', 'hidden']);
  });
});

describe('NdwuOptionAdapter types', () => {
  interface Item {
    id: number;
    code: string;
    name: string;
    note?: string;
    comment: string | null;
    off?: boolean;
    meta: {tag: string};
  }

  interface ExtendedItem extends Item {
    extra: string;
  }

  it('limits field keys to properties of a matching type', () => {
    expectTypeOf<NdwuOptionFieldKey<Item, string | number>>().toEqualTypeOf<'id' | 'code' | 'name'>();
    expectTypeOf<NdwuOptionFieldKey<Item, string>>().toEqualTypeOf<'code' | 'name'>();
    expectTypeOf<NdwuOptionFieldKey<Item, string | null | undefined>>()
      .toEqualTypeOf<'code' | 'name' | 'note' | 'comment'>();
    expectTypeOf<NdwuOptionFieldKey<Item, boolean | null | undefined>>().toEqualTypeOf<'off'>();
  });

  it('accepts an adapter of a base type for a derived type', () => {
    expectTypeOf<NdwuOptionAdapter<Item>>().toExtend<NdwuOptionAdapter<ExtendedItem>>();
  });

  it('rejects keys of a wrong type and accepts function selectors', () => {
    const valid: NdwuOptionAdapter<Item> = {
      value: (item) => item.meta.tag,
      label: (item) => String(item.id),
      disabled: (item) => item.name === '',
    };
    const invalid: NdwuOptionAdapter<Item> = {
      // @ts-expect-error -- object property can't be a value
      value: 'meta',
      // @ts-expect-error -- optional property can't be a label
      label: 'note',
      // @ts-expect-error -- string property can't be a disabled flag
      disabled: 'name',
    };
    const numericLabel: NdwuOptionAdapter<Item> = {
      value: 'id',
      // @ts-expect-error -- number property can't be a label
      label: 'id',
    };

    expect([valid, invalid, numericLabel]).toHaveLength(3);
  });

  it('checks a DI config against an explicit item type', () => {
    const config = {optionAdapter: {value: 'id', label: 'name'}} satisfies NdwuOptionConfig<Item>;

    expect(config.optionAdapter.value).toBe('id');
  });
});
