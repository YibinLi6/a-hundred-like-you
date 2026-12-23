// What other sites' agents may do at the recovery desk: search its cards.

import { searchAction } from "../agents/card-desk.js";
import { search } from "../js/search.js";

export function registerActions({ register }) {
  register(searchAction({ ...search, share: true }));
}
