"use client";

import { useEffect, useReducer } from "react";
import { SPEED_DELAY, type Speed } from "./types";

export type PlayerStatus = "idle" | "playing";

export interface PlayerState {
  index: number;
  total: number;
  status: PlayerStatus;
  speed: Speed;
}

export type PlayerAction =
  | { type: "loaded"; total: number }
  | { type: "reset" }
  | { type: "play" }
  | { type: "pause" }
  | { type: "next" }
  | { type: "prev" }
  | { type: "goto"; index: number }
  | { type: "tick" }
  | { type: "setSpeed"; speed: Speed };

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

export function playerReducer(
  state: PlayerState,
  action: PlayerAction,
): PlayerState {
  switch (action.type) {
    case "loaded": {
      const total = Math.max(0, action.total);
      if (total === 0) return { ...state, total: 0, index: 0, status: "idle" };
      const index = clamp(state.index, 0, total - 1);
      return { ...state, total, index };
    }
    case "reset":
      return { ...state, index: 0, status: "idle" };
    case "play": {
      if (state.total === 0) return state;
      // relance depuis le début si on était à la fin
      const index = state.index >= state.total - 1 ? 0 : state.index;
      return { ...state, index, status: "playing" };
    }
    case "pause":
      return { ...state, status: "idle" };
    case "next": {
      if (state.total === 0) return state;
      return {
        ...state,
        index: clamp(state.index + 1, 0, state.total - 1),
      };
    }
    case "prev": {
      if (state.total === 0) return state;
      return { ...state, index: clamp(state.index - 1, 0, state.total - 1) };
    }
    case "goto":
      return { ...state, index: clamp(action.index, 0, Math.max(0, state.total - 1)) };
    case "tick": {
      if (state.total === 0) return state;
      const next = state.index + 1;
      if (next >= state.total - 1) {
        return { ...state, index: state.total - 1, status: "idle" };
      }
      return { ...state, index: next };
    }
    case "setSpeed":
      return { ...state, speed: action.speed };
    default:
      return state;
  }
}

export function initialPlayerState(speed: Speed): PlayerState {
  return { index: 0, total: 0, status: "idle", speed };
}

/**
 * Contrôleur de lecture étape par étape :
 * gère la cadence réelle (vitesse), la lecture continue et la navigation.
 */
export function usePlayer(total: number, speed: Speed) {
  const [state, dispatch] = useReducer(
    playerReducer,
    speed,
    // Initialisation avec le total déjà connu : le HTML rendu par le serveur
    // affiche alors le bon nombre d'étapes dès le premier rendu.
    (s) => ({ ...initialPlayerState(s), total: Math.max(0, total) }),
  );

  useEffect(() => {
    dispatch({ type: "loaded", total });
  }, [total]);

  useEffect(() => {
    if (state.status !== "playing") return;
    if (state.total === 0) return;
    if (state.index >= state.total - 1) {
      dispatch({ type: "pause" });
      return;
    }
    const timer = window.setTimeout(
      () => dispatch({ type: "tick" }),
      SPEED_DELAY[state.speed],
    );
    return () => window.clearTimeout(timer);
  }, [state.status, state.index, state.total, state.speed]);

  return [state, dispatch] as const;
}
