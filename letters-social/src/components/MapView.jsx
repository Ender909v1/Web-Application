import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import MapboxGeocoder from "@mapbox/mapbox-gl-geocoder";
import "@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

const HCM = [106.7009, 10.7769]; // [longitude, latitude]

const OSM_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [
    {
      id: "osm-tiles",
      type: "raster",
      source: "osm",
    },
  ],
};

function shortPlaceName(displayName) {
  if (!displayName) return "";
  return displayName
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(", ");
}

async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
    );
    if (!res.ok) return "";
    const data = await res.json();
    return shortPlaceName(data.display_name);
  } catch {
    return "";
  }
}

function MapView({ onLocationChange }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const callbackRef = useRef(onLocationChange);
  const token = import.meta.env.VITE_MAPBOX_TOKEN;

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const skipSuggestRef = useRef(false);

  useEffect(() => {
    callbackRef.current = onLocationChange;
  }, [onLocationChange]);

  useEffect(() => {
    if (!containerRef.current) return;

    if (token) {
      const map = new mapboxgl.Map({
        accessToken: token,
        container: containerRef.current,
        style: "mapbox://styles/mapbox/streets-v12",
        center: HCM,
        zoom: 11,
      });
      mapRef.current = map;
      map.addControl(new mapboxgl.NavigationControl());

      const marker = new mapboxgl.Marker({ color: "#e63946" })
        .setLngLat(HCM)
        .addTo(map);
      markerRef.current = marker;

      const geocoder = new MapboxGeocoder({
        accessToken: token,
        mapboxgl,
        marker: false,
        placeholder: "Tìm địa điểm...",
      });
      map.addControl(geocoder, "top-left");

      function handleGeocoderResult(event) {
        const center = event.result?.center;
        if (!center) return;
        const [lng, lat] = center;
        const name = shortPlaceName(event.result?.place_name || "");
        marker.setLngLat([lng, lat]);
        callbackRef.current?.({ lng, lat, name });
      }
      geocoder.on("result", handleGeocoderResult);

      async function selectPoint(event) {
        const { lng, lat } = event.lngLat;
        marker.setLngLat([lng, lat]);
        callbackRef.current?.({ lng, lat, name: "" });
        const name = await reverseGeocode(lat, lng);
        if (name) {
          callbackRef.current?.({ lng, lat, name });
        }
      }
      map.on("click", selectPoint);

      return () => {
        geocoder.off("result", handleGeocoderResult);
        map.off("click", selectPoint);
        marker.remove();
        map.remove();
        mapRef.current = null;
        markerRef.current = null;
      };
    }

    // Free fallback: MapLibre GL + OpenStreetMap tiles (no token required)
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OSM_STYLE,
      center: HCM,
      zoom: 11,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl());

    const marker = new maplibregl.Marker({ color: "#e63946" })
      .setLngLat(HCM)
      .addTo(map);
    markerRef.current = marker;

    async function selectPoint(event) {
      const { lng, lat } = event.lngLat;
      marker.setLngLat([lng, lat]);
      callbackRef.current?.({ lng, lat, name: "" });
      const name = await reverseGeocode(lat, lng);
      if (name) {
        callbackRef.current?.({ lng, lat, name });
      }
    }
    map.on("click", selectPoint);

    return () => {
      map.off("click", selectPoint);
      marker.remove();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [token]);

  async function runSearch(searchText, signal) {
    const trimmed = searchText.trim();
    if (!trimmed) return;
    setSearching(true);
    setSearchError("");
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(trimmed)}`,
        { signal }
      );
      if (!res.ok) throw new Error("Không tìm được địa điểm");
      const data = await res.json();
      setResults(data);
      if (data.length === 0) {
        setSearchError("Không tìm thấy địa điểm phù hợp.");
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        setSearchError("Lỗi tìm kiếm địa điểm.");
      }
    } finally {
      if (!signal?.aborted) {
        setSearching(false);
      }
    }
  }

  useEffect(() => {
    if (token) return;
    if (skipSuggestRef.current) {
      skipSuggestRef.current = false;
      return;
    }
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      runSearch(trimmed, controller.signal);
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, token]);

  function handleSearch() {
    runSearch(query);
  }

  function handleSelectResult(item) {
    const lng = Number(item.lon);
    const lat = Number(item.lat);
    if (Number.isNaN(lng) || Number.isNaN(lat)) return;
    const name = shortPlaceName(item.display_name);
    skipSuggestRef.current = true;
    markerRef.current?.setLngLat([lng, lat]);
    mapRef.current?.flyTo({ center: [lng, lat], zoom: 14 });
    callbackRef.current?.({ lng, lat, name });
    setResults([]);
    setSearchError("");
    setQuery(name);
  }

  return (
    <div className="map-view-wrap">
      {!token && (
        <div className="map-search-wrap">
          <div className="map-search-form">
            <input
              type="text"
              className="map-search-input"
              placeholder="Tìm địa điểm... (VD: Chợ Bến Thành, TP.HCM)"
              value={query}
              onChange={(e) => {
                const val = e.target.value;
                setQuery(val);
                if (val.trim().length < 2) {
                  setResults([]);
                  setSearchError("");
                  setSearching(false);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.stopPropagation();
                  if (results.length > 0) {
                    handleSelectResult(results[0]);
                  } else {
                    handleSearch();
                  }
                }
              }}
              aria-label="Tìm địa điểm"
            />
            <button
              type="button"
              className="map-search-btn"
              onClick={handleSearch}
              disabled={searching || !query.trim()}
            >
              {searching ? "Đang tìm..." : "Tìm"}
            </button>
          </div>
          {searchError && <p className="form-error">{searchError}</p>}
          {results.length > 0 && (
            <ul className="map-search-results">
              {results.map((item) => (
                <li key={item.place_id}>
                  <button
                    type="button"
                    className="map-search-item"
                    onClick={() => handleSelectResult(item)}
                  >
                    {item.display_name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div
        ref={containerRef}
        className="map-container"
        aria-label="Bản đồ chọn vị trí"
      />
    </div>
  );
}

export default MapView;
