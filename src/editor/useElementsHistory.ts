import { useCallback, useReducer } from "react";
import type { MemeElement } from "./types.ts";

const MAX_HISTORY = 100;
/** Consecutive updates with the same key within this window form one undo step. */
const COALESCE_MS = 1000;

type Elements = MemeElement[];
type Update = (elements: Elements) => Elements;

type State = {
  elements: Elements;
  past: Elements[];
  future: Elements[];
  coalesceKey: string | null;
  at: number;
};

type Action =
  | { type: "set"; update: Update; coalesceKey?: string; now: number }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "reset" };

const initialState: State = { elements: [], past: [], future: [], coalesceKey: null, at: 0 };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "set": {
      const next = action.update(state.elements);
      if (next === state.elements) return state;
      const coalesce =
        action.coalesceKey !== undefined &&
        action.coalesceKey === state.coalesceKey &&
        action.now - state.at < COALESCE_MS;
      return {
        elements: next,
        past: coalesce ? state.past : [...state.past, state.elements].slice(-MAX_HISTORY),
        future: [],
        coalesceKey: action.coalesceKey ?? null,
        at: action.now,
      };
    }
    case "undo": {
      if (state.past.length === 0) return state;
      return {
        elements: state.past[state.past.length - 1],
        past: state.past.slice(0, -1),
        future: [state.elements, ...state.future],
        coalesceKey: null,
        at: 0,
      };
    }
    case "redo": {
      if (state.future.length === 0) return state;
      return {
        elements: state.future[0],
        past: [...state.past, state.elements],
        future: state.future.slice(1),
        coalesceKey: null,
        at: 0,
      };
    }
    case "reset":
      return initialState;
  }
}

/**
 * Meme elements with undo/redo. Elements are immutable arrays, so each
 * history entry is just a reference to a previous array.
 */
export default function useElementsHistory() {
  const [state, dispatch] = useReducer(reducer, initialState);

  /** Pass a coalesceKey for continuous edits (typing, sliders) to merge them into one step. */
  const setElements = useCallback(
    (update: Update, coalesceKey?: string) =>
      dispatch({ type: "set", update, coalesceKey, now: Date.now() }),
    []
  );
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);
  /** Start over with no elements and an empty history (new background). */
  const reset = useCallback(() => dispatch({ type: "reset" }), []);

  return {
    elements: state.elements,
    setElements,
    undo,
    redo,
    reset,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}
