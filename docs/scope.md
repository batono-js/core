# Scope

Scopes enable **partial re-rendering** — the client can replace a specific subtree without reloading the full graph.

---

## Concepts

| Concept           | Role                                                        |
|-------------------|-------------------------------------------------------------|
| `Scope`           | Token carrier — identifies a replaceable region             |
| `ScopedBuildable` | Wraps an `IBuildable` and marks its output with `$node`     |
| `scopable()`      | Factory wrapper that adds `.scope()` to buildable instances |

---

## Basic Usage

Name every scope that a later response has to address. An unnamed scope created anew for each request (for example inside a route handler) gets a different token every time, so the tokens of two responses do not match.

```ts
import {bt} from '@batono/core'

const tableScope = bt.createScope('table')

const graph = bt.graph(
  bt.scope(table, tableScope)
)
```

The serialized output:

```json
{
  "$g_745jwh": 1,
  "$type": "table",
  "$node": ["table"]
}
```

When the client triggers an action with `replace: tableScope`, the server returns a new graph. The client replaces the node on the current screen that carries `$node: "table"` with the returned layout. The response does not have to repeat the token.

---

## `createScope(name?)`

```ts
const orders = bt.createScope('orders')   // token is always "orders"
const scope = bt.createScope()            // random, e.g. "s_3f9a1c0e"
```

Give a scope a **name** when a later response has to address the same region, for example a partial update that is built as its own graph. A named scope has the same token in every graph. Two scopes with the same name address the same region.

A name starts with a letter and may contain letters, digits, `_`, `.` and `-`. The prefix `s_` is reserved for unnamed scopes. An invalid name throws a `TypeError`.

An unnamed scope gets a random token on its first build and keeps it as long as the object lives. The token changes when the server restarts and differs between server processes, so use a name when that matters.

---

## `bt.scope(buildable, scope)`

```ts
bt.scope(table, tableScope)
```

Wraps a buildable with a `ScopedBuildable` that adds `$node` to the serialized output. Does not mutate the original buildable.

---

## `scopable(factory)`

For buildables that are frequently scoped, `scopable()` adds `.scope()` directly to the instance:

```ts
import {scopable, createBuildable, s} from '@batono/core'

const Table = scopable(createBuildable('table', {
  title: s.string()
}))

const tableScope = bt.createScope()

Table({title: 'Bookings'}).scope(tableScope)
```

Without `scopable`:

```ts
bt.scope(Table({title: 'Bookings'}), tableScope)
```

---

## Multiple Scopes

A single node can belong to multiple scopes — `.scope()` is chainable:

```ts
Table({title: 'Bookings'})
  .scope(tableScope)
  .scope(sectionScope)
```

Serialized output:

```json
{
  "$g_745jwh": 1,
  "$type": "table",
  "$node": ["s_3f9a1c0e", "s_b72d04e1"]
}
```

An action with `replace: tableScope` targets the node with `"s_3f9a1c0e"` in its `$node` array.

---

## Same Scope on Multiple Nodes

The same `Scope` instance can mark multiple nodes. A replace action has one response, so only one place is replaced: the first matching node in reading order (an outer node before its inner ones).

```ts
const scope = bt.createScope()

bt.graph(
  bt.rows(
    bt.row(bt.scope(header, scope)),
    bt.row(bt.scope(table, scope))
  )
)
```

Both `header` and `table` will have the same `$node` token, and a replace action targeting this scope replaces `header` only. To update both, put the scope on a common container.

---

## Token Generation

Unnamed tokens are random (`s_3f9a1c0e`) and belong to the `Scope` object, not to a graph. Named scopes use their name. The `$graph` token separates graphs from different responses.

---

## Using Scope in `createBuildable`

```ts
import {createBuildable, s} from '@batono/core'

const Button = createBuildable('button', {
  label: s.string(),
  replace: s.scope()
})

Button({
  label: 'Reload',
  replace: tableScope
})
```

Serialized:

```json
{
  "$g_745jwh": 1,
  "$type": "button",
  "label": "Reload",
  "replace": {
    "$type": "scope",
    "token": "s_3f9a1c0e"
  }
}
```
