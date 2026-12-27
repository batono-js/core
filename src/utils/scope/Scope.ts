import {__BATONO_INTERNAL_BUILD_SYMBOL, buildDefinition} from "../../internal/index.js";
import type {IInteractionGraph} from "../../types/types.js";
import {randomUUID} from 'node:crypto'
import type {ScopeResult} from "../../types/results.js";

// the "s_" prefix is reserved for unnamed scopes
const isScopeName = (name: string): boolean =>
  typeof name === 'string' && /^[A-Za-z][A-Za-z0-9_.-]*$/.test(name) && !name.startsWith('s_')

export class Scope {
  readonly #name: string | undefined
  #token?: string

  /**
   * A named scope has the same token in every graph, so a later response can address the region.
   * An unnamed scope gets a random token once and keeps it for its lifetime.
   */
  constructor(name?: string) {
    if (name !== undefined && !isScopeName(name)) {
      throw new TypeError(`invalid scope name: ${JSON.stringify(name)}`)
    }
    this.#name = name
  }

  token(_ig: IInteractionGraph): string {
    if (this.#name !== undefined) return this.#name
    return this.#token ??= `s_${randomUUID().slice(0, 8)}`
  }

  [__BATONO_INTERNAL_BUILD_SYMBOL](ig: IInteractionGraph): ScopeResult {
    return buildDefinition(ig, 'scope', {
      token: this.token(ig)
    })
  }
}
