import { Meadow } from "@/api/meadows.api";
import {
  GeoJSONSource,
  type GeoJSONSourceRef,
  Images,
  Layer,
  type LngLat,
} from "@maplibre/maplibre-react-native";
import { areaLabelPlacement } from "@/utils/geo-spatials";
import React, { useMemo, useRef } from "react";
import { useSelectedFeatureState } from "./useSelectedFeatureState";
import { useTheme } from "styled-components/native";

const STRIPE_PATTERN_ID = "meadow-stripes";
const stripePattern = require("@/assets/map/meadow-stripes.png");

type MeadowsLayerProps = {
  meadows: Meadow[];
  selectedMeadowId?: string | null;
  /** Hidden from the layer, e.g. the meadow currently being edited */
  excludeMeadowId?: string;
  onMeadowPress?: (meadowId: string, lngLat: LngLat) => void;
};

export function MeadowsLayer({
  meadows,
  selectedMeadowId,
  excludeMeadowId,
  onMeadowPress,
}: MeadowsLayerProps) {
  const theme = useTheme();

  const visibleMeadows = useMemo(
    () => meadows.filter((meadow) => meadow.id !== excludeMeadowId),
    [meadows, excludeMeadowId],
  );

  const featureCollection = useMemo(
    (): GeoJSON.FeatureCollection => ({
      type: "FeatureCollection",
      features: visibleMeadows.map((meadow) => ({
        type: "Feature",
        // Feature id for the selection state
        id: meadow.id,
        properties: { id: meadow.id },
        geometry: meadow.geometry,
      })),
    }),
    [visibleMeadows],
  );

  const sourceRef = useRef<GeoJSONSourceRef>(null);
  const selectedMeadowIds = useMemo(
    () => (selectedMeadowId ? [selectedMeadowId] : []),
    [selectedMeadowId],
  );
  useSelectedFeatureState(sourceRef, selectedMeadowIds, featureCollection);

  const labelCollection = useMemo(
    (): GeoJSON.FeatureCollection => ({
      type: "FeatureCollection",
      features: visibleMeadows.flatMap((meadow): GeoJSON.Feature[] => {
        const placement = areaLabelPlacement(meadow.geometry);
        if (!placement) return [];
        return [
          {
            type: "Feature",
            properties: { name: meadow.name, area: placement.area },
            geometry: placement.point,
          },
        ];
      }),
    }),
    [visibleMeadows],
  );

  function handlePress(event: {
    stopPropagation(): void;
    nativeEvent: { features: GeoJSON.Feature[]; lngLat: LngLat };
  }) {
    if (!onMeadowPress) return;
    event.stopPropagation();
    // Meadows never overlap, so the first hit is the tapped meadow
    const meadowId = event.nativeEvent.features[0]?.properties?.id;
    if (typeof meadowId === "string") {
      onMeadowPress(meadowId, event.nativeEvent.lngLat);
    }
  }

  return (
    <>
      <Images images={{ [STRIPE_PATTERN_ID]: stripePattern }} />
      <GeoJSONSource
        ref={sourceRef}
        id="meadows"
        data={featureCollection}
        onPress={onMeadowPress ? handlePress : undefined}
      >
        <Layer
          type="fill"
          id="meadows-fill"
          paint={{ "fill-pattern": STRIPE_PATTERN_ID }}
        />
        <Layer
          type="line"
          id="meadows-stroke"
          paint={{
            "line-color": [
              "case",
              ["boolean", ["feature-state", "selected"], false],
              theme.colors.warning,
              theme.colors.secondary,
            ],
            "line-width": [
              "case",
              ["boolean", ["feature-state", "selected"], false],
              4,
              2.5,
            ],
          }}
        />
      </GeoJSONSource>
      <GeoJSONSource id="meadows-labels" data={labelCollection}>
        <Layer
          type="symbol"
          id="meadows-label-text"
          layout={{
            "text-field": ["get", "name"],
            "text-size": 14,
            "text-anchor": "center",
            "text-allow-overlap": false,
            // Larger areas win when labels collide (lower keys are placed first)
            "symbol-sort-key": ["*", -1, ["get", "area"]],
          }}
          paint={{
            "text-color": "#FFFFFF",
            "text-halo-color": theme.colors.primary,
            "text-halo-width": 2,
          }}
        />
      </GeoJSONSource>
    </>
  );
}
