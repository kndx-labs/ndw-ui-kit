import {NdwuTreeAdapter} from './ndwu-tree.types';
import {buildTreeRows} from './ndwu-tree-rows';

interface Node {
  id: string;
  children?: Node[];
  lazy?: boolean;
  off?: boolean;
}

const adapter: NdwuTreeAdapter<Node, string> = {
  key: 'id',
  label: (node) => `Node ${node.id}`,
  children: 'children',
};
const NODES: Node[] = [
  {id: 'a', children: [{id: 'a1', children: [{id: 'a1x'}]}, {id: 'a2'}]},
  {id: 'b'},
];
const keys = (expanded: string[]): string[] => {
  return buildTreeRows(NODES, adapter, new Set(expanded)).map(({key}) => key);
};

describe('buildTreeRows', () => {
  it('lists only visible nodes, parents first', () => {
    expect(keys([])).toEqual(['a', 'b']);
    expect(keys(['a', 'a1'])).toEqual(['a', 'a1', 'a1x', 'a2', 'b']);
    expect(keys(['a1'])).toEqual(['a', 'b']);
  });

  it('sets level and position among siblings', () => {
    const rows = buildTreeRows(NODES, adapter, new Set(['a']));

    expect(rows.map(({level, posInSet, setSize}) => [level, posInSet, setSize]))
      .toEqual([[1, 1, 2], [2, 1, 2], [2, 2, 2], [1, 2, 2]]);
  });

  it('takes hasChildren from the adapter, else from children', () => {
    const nodes: Node[] = [{id: 'x', lazy: true}, {id: 'y', children: []}];
    const flags = (custom: NdwuTreeAdapter<Node, string>): boolean[][] => {
      return buildTreeRows(nodes, custom, new Set(['x', 'y'])).map((row) => [row.expandable, row.expanded]);
    };

    expect(flags(adapter)).toEqual([[false, false], [false, false]]);
    expect(flags({...adapter, hasChildren: 'lazy'})).toEqual([[true, true], [false, false]]);
  });

  it('hides children of a node whose hasChildren is false', () => {
    const rows = buildTreeRows(NODES, {...adapter, hasChildren: () => false}, new Set(['a']));

    expect(rows.map(({key}) => key)).toEqual(['a', 'b']);
  });

  it('fills optional fields', () => {
    const [row] = buildTreeRows([{id: 'z', off: true}], {
      ...adapter,
      disabled: 'off',
      icon: () => 'folder_S',
    }, new Set());

    expect(row).toMatchObject({label: 'Node z', disabled: true, icon: 'folder_S', meta: null});
  });
});
