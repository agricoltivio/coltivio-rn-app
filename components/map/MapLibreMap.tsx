import {
  Camera,
  type CameraRef,
  Map,
  type MapRef,
  type LngLat,
  type InitialViewState,
  type StyleSpecification,
  RasterSource,
  Layer,
  UserLocation,
} from "@maplibre/maplibre-react-native";
import { useFocusEffect } from "@react-navigation/native";
import React, { forwardRef, useCallback, useRef, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { useTheme } from "styled-components/native";
import { MapAttribution } from "./MapAttribution";
import { MapReadyContext } from "./MapReadyContext";

export type BaseLayer = "satellite" | "map";

type MapLibreMapProps = {
  initialCenter: LngLat;
  initialZoom?: number;
  loading?: boolean;
  showUserLocation?: boolean;
  baseLayer?: BaseLayer;
  dragPan?: boolean;
  onPress?: (event: { nativeEvent: { lngLat: LngLat } }) => void;
  cameraRef?: React.RefObject<CameraRef | null>;
  // Lifts the source note above panels that screens overlay on the bottom of the map.
  attributionBottomOffset?: number;
  children?: React.ReactNode;
};

const EMPTY_STYLE: StyleSpecification = {
  version: 8,
  glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
  sources: {},
  layers: [],
};

const TILE_URLS = {
  satellite:
    "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg",
  map: "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg",
} as const;

export const MapLibreMap = forwardRef<MapRef, MapLibreMapProps>(
  function MapLibreMap(
    {
      initialCenter,
      initialZoom = 15,
      loading = false,
      showUserLocation = false,
      baseLayer = "satellite",
      dragPan = true,
      onPress,
      cameraRef,
      attributionBottomOffset,
      children,
    },
    ref,
  ) {
    const theme = useTheme();
    const [mapReady, setMapReady] = useState(false);
    // While loading, the Map isn't mounted; a Map mounted again afterwards has to report
    // onDidFinishLoadingMap anew before layers call native source methods
    if (loading && mapReady) setMapReady(false);

    // Android workaround for a MapLibre deadlock (rn-app #239): a screen pushed over the map
    // detaches the map view, and MapLibre stops its render thread with events still queued.
    // If the renderer's pending work was among them, its mailbox never runs again and the
    // next tap (queryRenderedFeatures) blocks the UI thread forever. So the map is mounted
    // anew when its screen comes back, at the camera it had when the screen was left.
    // Nothing runs while the map is in use: one camera read on blur, one remount on focus.
    const mapRef = useRef<MapRef | null>(null);
    const setMapRef = useCallback(
      (instance: MapRef | null) => {
        mapRef.current = instance;
        if (typeof ref === "function") ref(instance);
        else if (ref) ref.current = instance;
      },
      [ref],
    );
    const [mapKey, setMapKey] = useState(0);
    const [restoredViewState, setRestoredViewState] =
      useState<InitialViewState | null>(null);
    const savedViewStateRef = useRef<InitialViewState | null>(null);
    const blurredRef = useRef(false);
    useFocusEffect(
      useCallback(() => {
        if (Platform.OS !== "android") return;
        if (blurredRef.current) {
          blurredRef.current = false;
          setRestoredViewState(savedViewStateRef.current);
          setMapReady(false);
          setMapKey((key) => key + 1);
        }
        return () => {
          blurredRef.current = true;
          // Reads the camera on the UI thread, not through the render thread
          mapRef.current
            ?.getViewState()
            .then(({ center, zoom, bearing, pitch }) => {
              savedViewStateRef.current = { center, zoom, bearing, pitch };
            })
            .catch(() => {
              // The map is already gone: the remount starts at the last saved camera
            });
        };
      }, []),
    );

    return (
      <View style={styles.container}>
        {!loading && (
          <Map
            key={mapKey}
            ref={setMapRef}
            style={styles.map}
            mapStyle={EMPTY_STYLE}
            dragPan={dragPan}
            onPress={onPress}
            onDidFinishLoadingMap={() => setMapReady(true)}
            attribution={false}
            logo={false}
          >
            <Camera
              ref={cameraRef}
              initialViewState={
                restoredViewState ?? {
                  center: initialCenter,
                  zoom: initialZoom,
                }
              }
            />

            {/* Both raster sources always mounted, visibility toggled */}
            <RasterSource
              id="swisstopo-satellite"
              tiles={[TILE_URLS.satellite]}
              tileSize={256}
              maxzoom={20}
            >
              <Layer
                type="raster"
                id="satellite-layer"
                layout={{
                  visibility: baseLayer === "satellite" ? "visible" : "none",
                }}
              />
            </RasterSource>
            <RasterSource
              id="swisstopo-map"
              tiles={[TILE_URLS.map]}
              tileSize={256}
              maxzoom={18}
            >
              <Layer
                type="raster"
                id="map-layer"
                layout={{
                  visibility: baseLayer === "map" ? "visible" : "none",
                }}
              />
            </RasterSource>

            {showUserLocation && <UserLocation />}

            {/* Layers wait for the loaded map before calling native source methods */}
            <MapReadyContext.Provider value={mapReady}>
              {children}
            </MapReadyContext.Provider>
          </Map>
        )}

        {!loading && (
          <MapAttribution alignRight bottomOffset={attributionBottomOffset} />
        )}

        {(loading || !mapReady) && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={theme.colors.amber} />
          </View>
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
  },
  map: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
});
