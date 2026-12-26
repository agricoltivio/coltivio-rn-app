import * as Sentry from "@sentry/react-native";
import { type GeoJSONSourceRef } from "@maplibre/maplibre-react-native";
import { RefObject, useEffect, useRef } from "react";
import { useMapReady } from "./MapReadyContext";

// Marks the selected features via maplibre's feature state instead of a property in
// the GeoJSON, so a selection change only restyles the layer and doesn't re-parse the
// source.
//
// Contract for a layer using it:
// - Every feature needs a top-level `id` (not only in `properties`): GeoJSONSource has
//   no promoteId prop in maplibre-react-native 11.5, and without an id
//   setFeatureState matches nothing. Features sharing an id (e.g. the parts of a
//   plot) share the state, so they highlight together.
// - Paint expressions read the state with
//   ["boolean", ["feature-state", "selected"], false], never ["get", "selected"].
// - Keep the selection out of the feature collection's memo dependencies, otherwise
//   the source is rebuilt on every selection change again.
// - Pass the feature collection as `data`: maplibre drops the state of features
//   whose data changed, so the selection is applied again after a refetch.
//
// The selection lives in native maplibre state, not in the GeoJSON: to debug a
// missing highlight, check the feature ids and the paint expressions first.
export function useSelectedFeatureState(
  sourceRef: RefObject<GeoJSONSourceRef | null>,
  selectedIds: string[],
  // The source data: new data gets the selection again, e.g. after a refetch
  data: GeoJSON.FeatureCollection,
) {
  // Ids marked as selected on the map, to unmark them when the selection changes.
  // Explicit false instead of removeFeatureState(): clearing all state raced with
  // the following setFeatureState, so a changed selection wasn't shown.
  const markedIdsRef = useRef<string[]>([]);
  // Joined, so a new array with the same ids doesn't rerun the effect
  const selectedKey = selectedIds.join(",");
  // A map opened with a selection (e.g. from the plots list) would otherwise run this before
  // maplibre has registered the native source, and nothing reruns it afterwards: the selection
  // is applied once the map has loaded.
  const mapReady = useMapReady();
  useEffect(() => {
    const source = sourceRef.current;
    if (!mapReady || !source) return;
    const nextIds = selectedKey ? selectedKey.split(",") : [];
    const unmarkIds = markedIdsRef.current.filter(
      (id) => !nextIds.includes(id),
    );
    markedIdsRef.current = nextIds;

    // Set to true by the cleanup: a newer selection, new data or an unmount replaces
    // this attempt, so a pending retry must not run any more
    let cancelled = false;
    let retryTimeout: ReturnType<typeof setTimeout> | undefined;

    const applySelection = (attempt: number) => {
      const updates = [
        ...unmarkIds.map((id) =>
          source.setFeatureState({ id }, { selected: false }),
        ),
        ...nextIds.map((id) =>
          source.setFeatureState({ id }, { selected: true }),
        ),
      ];
      Promise.all(updates).catch((error: unknown) => {
        if (cancelled) return;
        // The source is already gone when the screen closes right after a selection change:
        // nothing left to mark
        if (isSourceNotMountedError(error)) return;
        // On Android this effect can run before the native side has added a just mounted
        // source (e.g. after toggling a layer) to the map: maplibre-react-native has no
        // event for that, and nothing reruns the effect afterwards, so try again shortly
        // instead of leaving the selection unmarked.
        const retryDelay = SOURCE_NOT_ATTACHED_RETRY_DELAYS_MS[attempt];
        if (isSourceNotAttachedError(error) && retryDelay !== undefined) {
          retryTimeout = setTimeout(
            () => applySelection(attempt + 1),
            retryDelay,
          );
          return;
        }
        Sentry.captureException(error);
      });
    };
    applySelection(0);

    return () => {
      cancelled = true;
      clearTimeout(retryTimeout);
    };
  }, [mapReady, sourceRef, selectedKey, data]);
}

// Waits between the attempts to mark the selection on a source that isn't attached yet.
// The gap is usually a few milliseconds, the later attempts cover slow devices.
const SOURCE_NOT_ATTACHED_RETRY_DELAYS_MS = [50, 250, 1000];

function isSourceNotMountedError(error: unknown): boolean {
  if (!(error instanceof Error) || !error.message.includes("reactTag")) {
    return false;
  }
  // iOS: "could not find", Android: "resolved to `view` null"
  return (
    error.message.includes("could not find") ||
    error.message.includes("resolved to")
  );
}

function isSourceNotAttachedError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.includes("Source is not attached to a map")
  );
}
