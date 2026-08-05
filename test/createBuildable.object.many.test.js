import {bt, createBuildable, s} from "../dist/index.js";
import {describe, test} from 'node:test'
import assert from 'node:assert/strict'

describe('createBuildable — s.object().many()', () => {

  test('builds array of objects', () => {
    const Item = createBuildable('item', {
      objs: s.object({name: s.string()}).many()
    })

    const json = JSON.parse(JSON.stringify(bt.graph(Item({
      objs: [{name: 'a'}, {name: 'b'}]
    }))))

    assert.deepEqual(json.$layout.objs, [{name: 'a'}, {name: 'b'}])
  })

  test('throws when array field receives non-array', () => {
    const Item = createBuildable('item', {
      objs: s.object({name: s.string()}).many()
    })

    assert.throws(
      () => Item({objs: {name: 'a'}}),
      /expected array, got object/
    )
  })

  test('throws when an item in the array fails object validation', () => {
    const Item = createBuildable('item', {
      objs: s.object({name: s.string()}).many()
    })

    assert.throws(
      () => Item({objs: [{name: 'a'}, {name: 42}]}),
      /field "objs\[1\]\.name" expected string, got number/
    )
  })

  test('accepts empty array', () => {
    const Item = createBuildable('item', {
      objs: s.object({name: s.string()}).many()
    })

    const json = JSON.parse(JSON.stringify(bt.graph(Item({objs: []}))))
    assert.deepEqual(json.$layout.objs, [])
  })

  test('resolves nested buildable array inside each object in the array', () => {
    const Foo = createBuildable('foo', {
      name: s.string(),
    })

    const Test = createBuildable('find-name', {
      tabs: s.object({
        label: s.string(),
        items: s.buildable().many()
      }).many()
    })

    const json = JSON.parse(JSON.stringify(bt.graph(Test({
      tabs: [
        {
          label: 'foo',
          items: [
            Foo({name: 'max'})
          ]
        }
      ]
    }))))

    assert.equal(json.$layout.tabs[0].label, 'foo')
    assert.equal(json.$layout.tabs[0].items[0].$type, 'foo')
    assert.equal(json.$layout.tabs[0].items[0].name, 'max')
    assert.equal(json.$layout.tabs[0].items[0][`$${json.$graph}`], 1)
  })

})

describe('createBuildable — s.object().many() with union field', () => {

  const Foo = createBuildable('foo', {
    name: s.string(),
  })

  const Test = createBuildable('find-name', {
    tabs: s.object({
      label: s.string(),
      items: s.union(s.buildable().many(), s.buildable())
    }).many()
  })

  test('resolves union field as array of buildables', () => {
    const json = JSON.parse(JSON.stringify(bt.graph(Test({
      tabs: [
        {
          label: 'foo',
          items: [
            Foo({name: 'max'})
          ]
        }
      ]
    }))))

    assert.equal(json.$layout.tabs[0].label, 'foo')
    assert.equal(json.$layout.tabs[0].items[0].$type, 'foo')
    assert.equal(json.$layout.tabs[0].items[0].name, 'max')
    assert.equal(json.$layout.tabs[0].items[0][`$${json.$graph}`], 1)
  })

  test('resolves union field as single buildable', () => {
    const json = JSON.parse(JSON.stringify(bt.graph(Test({
      tabs: [
        {
          label: 'bar',
          items: Foo({name: 'single'})
        }
      ]
    }))))

    assert.equal(json.$layout.tabs[0].label, 'bar')
    assert.equal(json.$layout.tabs[0].items.$type, 'foo')
    assert.equal(json.$layout.tabs[0].items.name, 'single')
  })

  test('throws when union field matches neither branch', () => {
    assert.throws(
      () => Test({tabs: [{label: 'x', items: 'not-valid'}]}),
      /field "tabs\[0\]\.items" does not match any union type/
    )
  })

})

describe('createBuildable — s.enum().many()', () => {

  const Item = createBuildable('item', {
    variants: s.enum('primary', 'secondary', 'ghost').many()
  })

  test('builds array of valid enum values', () => {
    const json = JSON.parse(JSON.stringify(bt.graph(Item({
      variants: ['primary', 'ghost']
    }))))
    assert.deepEqual(json.$layout.variants, ['primary', 'ghost'])
  })

  test('throws when an item in the array is not a valid enum value', () => {
    assert.throws(
      () => Item({variants: ['primary', 'accent']}),
      /expected one of "primary", "secondary", "ghost"/
    )
  })

})

describe('createBuildable — s.record().many()', () => {

  const Item = createBuildable('item', {
    records: s.record(s.string()).many()
  })

  test('builds array of records', () => {
    const json = JSON.parse(JSON.stringify(bt.graph(Item({
      records: [{a: '1'}, {b: '2'}]
    }))))
    assert.deepEqual(json.$layout.records, [{a: '1'}, {b: '2'}])
  })

  test('throws when a record value in the array has the wrong type', () => {
    assert.throws(
      () => Item({records: [{a: '1'}, {b: 2}]}),
      /field "records\[1\]\.b" expected string, got number/
    )
  })
})
