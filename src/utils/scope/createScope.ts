import {Scope} from "./Scope.js";

export const createScope = (name?: string): Scope => new Scope(name)
