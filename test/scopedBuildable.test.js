import {describe, test} from 'node:test'
import assert from 'node:assert/strict'
import {bt, scopable} from '../dist/index.js'
import {createBuildable, s} from '../dist/utils/create-buildable/index.js'
import {__BATONO_INTERNAL_BUILD_SYMBOL} from "../dist/internal/index.js";

describe('ScopedBuildable', () => {

  const Item = scopable(createBuildable('item', {
    label: s.string()
  }))

  test('adds $node to built result', () => {
    const scope = bt.createScope()
    const item = Item({label: 'foo'})
    const graph = bt.graph(bt.scope(item, scope))
    const json = JSON.parse(JSON.stringify(graph))
    assert.deepEqual(json.$layout.$node, [scope.token(graph)])
  })

  test('preserves original node type', () => {
    const scope = bt.createScope()
    const item = Item({label: 'foo'})
    const json = JSON.parse(JSON.stringify(bt.graph(bt.scope(item, scope))))
    assert.equal(json.$layout.$type, 'item')
    assert.equal(json.$layout.label, 'foo')
  })

  test('preserves $graph token', () => {
    const scope = bt.createScope()
    const item = Item({label: 'foo'})
    const json = JSON.parse(JSON.stringify(bt.graph(bt.scope(item, scope))))
    assert.equal(json.$layout[`$${json.$graph}`], 1)
  })

  test('two different scopes generate different tokens', () => {
    const graph = bt.graph({
      [__BATONO_INTERNAL_BUILD_SYMBOL](graph) {
      }
    })
    const scope1 = bt.createScope()
    const scope2 = bt.createScope()
    assert.notEqual(scope1.token(graph), scope2.token(graph))
  })

  test('same scope used on multiple nodes produces same $node token', () => {
    const scope = bt.createScope()
    const item1 = Item({label: 'foo'})
    const item2 = Item({label: 'bar'})
    const row = createBuildable('row', {
      items: s.buildable().many()
    })
    const rows = createBuildable('rows', {
      items: s.buildable().many()
    })

    const graph = bt.graph(
      rows({
          items: [
            row({
              items: [item1.scope(scope)]
            }),
            row({
              items: [item2.scope(scope)]
            }),
          ]
        }
      )
    )

    const json = graph.toJSON()

    assert.deepEqual(json.$layout.items[0].items[0].$node, [scope.token(graph)])
    assert.deepEqual(json.$layout.items[1].items[0].$node, [scope.token(graph)])
    assert.deepEqual(json.$layout.items[0].items[0].$node, json.$layout.items[1].items[0].$node)
  })

})

describe('Scope tokens', () => {

  const Item = createBuildable('item', {label: s.string()})
  const List = createBuildable('list', {items: s.buildable().many()})

  test('a named scope has the same token in every graph', () => {
    const orders = bt.createScope('orders')
    const other = bt.createScope()
    const page = bt.graph(List({items: [bt.scope(Item({label: 'a'}), other), bt.scope(Item({label: 'b'}), orders)]})).toJSON()
    const partial = bt.graph(bt.scope(Item({label: 'c'}), orders)).toJSON()

    assert.deepEqual(page.$layout.items[1].$node, ['orders'])
    assert.deepEqual(partial.$layout.$node, ['orders'])
  })

  test('an unnamed scope keeps its token in every graph and never collides', () => {
    const table = bt.createScope()
    const other = bt.createScope()
    const page = bt.graph(List({items: [bt.scope(Item({label: 'a'}), other), bt.scope(Item({label: 'b'}), table)]})).toJSON()
    const partial = bt.graph(bt.scope(Item({label: 'c'}), table)).toJSON()

    assert.deepEqual(partial.$layout.$node, page.$layout.items[1].$node)
    assert.notDeepEqual(page.$layout.items[0].$node, page.$layout.items[1].$node)
  })

  test('rejects invalid and reserved names', () => {
    for (const name of ['', '1a', 'a b', 's_1', 's_abc', 5, null]) {
      assert.throws(() => bt.createScope(name), TypeError)
    }
  })

})

describe('createBuildable — s.scope', () => {

  const Item = createBuildable('item', {
    label: s.string(),
    scope: s.scope()
  })

  test('accepts Scope instance', () => {
    const scope = bt.createScope()
    const json = JSON.parse(JSON.stringify(bt.graph(Item({
      label: 'test',
      scope
    }))))
    assert.equal(json.$layout.scope.$type, 'scope')
    assert.ok(json.$layout.scope.token.startsWith('s_'))
  })

  test('throws when scope field receives non-Scope', () => {
    assert.throws(
      () => Item({label: 'test', scope: 'not-a-scope'}),
      /expected Scope, got string/
    )
  })

  test('throws when scope field receives plain object', () => {
    assert.throws(
      () => Item({label: 'test', scope: {token: 's_123'}}),
      /expected Scope, got object/
    )
  })
})
