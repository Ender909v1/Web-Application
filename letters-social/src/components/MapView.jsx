import { useEffect, useRef, useState } from "react";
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

function formatArcgisCandidate(cand, idx) {
  const lat = cand.location?.y;
  const lng = cand.location?.x;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  const attrs = cand.attributes || {};
  const title = attrs.PlaceName || cand.address || "Địa điểm";
  const subtitle = attrs.Place_addr || (cand.address !== title ? cand.address : "");
  const shortLabel = attrs.PlaceName
    ? [attrs.PlaceName, shortPlaceName(attrs.Place_addr)].filter(Boolean).slice(0, 2).join(" - ")
    : shortPlaceName(cand.address) || title;
  return {
    id: `arc-${idx}-${lat.toFixed(5)}-${lng.toFixed(5)}`,
    title,
    subtitle,
    shortLabel,
    lat,
    lng,
  };
}

function formatPhotonFeature(feature, idx) {
  const props = feature.properties || {};
  const [lng, lat] = feature.geometry?.coordinates || [];
  if (typeof lng !== "number" || typeof lat !== "number") return null;

  const streetLine = [props.housenumber, props.street].filter(Boolean).join(" ");
  const title = props.name || streetLine || props.district || props.city || "Địa điểm";
  const subtitleParts = [
    props.name ? streetLine : "",
    props.district,
    props.city || props.county,
    props.state && props.state !== props.city ? props.state : "",
    props.country,
  ].filter((part, i, arr) => Boolean(part) && part !== title && arr.indexOf(part) === i);

  const shortLabel = [title, props.district || props.city]
    .filter((part, i, arr) => Boolean(part) && arr.indexOf(part) === i)
    .slice(0, 2)
    .join(", ");

  return {
    id: `ph-${props.osm_type || "x"}-${props.osm_id || idx}-${lat.toFixed(5)}-${lng.toFixed(5)}`,
    title,
    subtitle: subtitleParts.join(", "),
    shortLabel: shortLabel || title,
    lat,
    lng,
  };
}

function formatNominatimItem(item) {
  const lng = Number(item.lon);
  const lat = Number(item.lat);
  if (Number.isNaN(lng) || Number.isNaN(lat)) return null;
  const parts = (item.display_name || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const title = item.name || parts[0] || "Địa điểm";
  const subtitle = parts.slice(parts[0] === title ? 1 : 0, 4).join(", ");
  return {
    id: `nom-${item.place_id}`,
    title,
    subtitle,
    shortLabel: shortPlaceName(item.display_name) || title,
    lat,
    lng,
  };
}

async function searchPlacesSmart(query, center, signal) {
  const [biasLng, biasLat] = center || HCM;
  const collected = [];
  const seen = new Set();

  function addItem(item) {
    if (!item) return;
    const key = `${item.title.toLowerCase()}|${item.lat.toFixed(3)}|${item.lng.toFixed(3)}`;
    if (seen.has(key)) return;
    seen.add(key);
    collected.push(item);
  }

  // 1. ArcGIS World Geocoder (strongest POI/school/mall/landmark matching in Vietnam, free, CORS-enabled)
  try {
    const arcRes = await fetch(
      `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&SingleLine=${encodeURIComponent(query)}&location=${biasLng},${biasLat}&outFields=PlaceName,Place_addr&maxLocations=6`,
      { signal }
    );
    if (arcRes.ok) {
      const arcData = await arcRes.json();
      (arcData.candidates || []).forEach((c, idx) => addItem(formatArcgisCandidate(c, idx)));
    }
  } catch (err) {
    if (err.name === "AbortError") throw err;
  }

  // 2. Photon fuzzy autocomplete supplement/fallback
  if (collected.length < 4) {
    try {
      const photonRes = await fetch(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&lat=${biasLat}&lon=${biasLng}&limit=5`,
        { signal }
      );
      if (photonRes.ok) {
        const photonData = await photonRes.json();
        (photonData.features || []).forEach((f, idx) => addItem(formatPhotonFeature(f, idx)));
      }
    } catch (err) {
      if (err.name === "AbortError") throw err;
    }
  }

  // 3. Nominatim fallback
  if (collected.length < 2) {
    try {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&accept-language=vi&limit=5&q=${encodeURIComponent(query)}`,
        { signal }
      );
      if (nomRes.ok) {
        const nomData = await nomRes.json();
        (nomData || []).forEach((item) => addItem(formatNominatimItem(item)));
      }
    } catch (err) {
      if (err.name === "AbortError") throw err;
    }
  }

  return collected.slice(0, 6);
}

async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch(
      `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?f=json&location=${lng},${lat}`
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data.address;
      if (addr) {
        const label = addr.PlaceName
          ? [addr.PlaceName, addr.District || addr.City].filter(Boolean).join(", ")
          : shortPlaceName(addr.LongLabel || addr.Match_addr);
        if (label) return label;
      }
    }
  } catch {
    // Fallback below
  }

  try {
    const res = await fetch(
      `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&limit=1`
    );
    if (res.ok) {
      const data = await res.json();
      const first = data.features?.[0];
      if (first) {
        const formatted = formatPhotonFeature(first, 0);
        if (formatted?.shortLabel) return formatted.shortLabel;
      }
    }
  } catch {
    // Fallback below
  }

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&accept-language=vi&lat=${lat}&lon=${lng}`
    );
    if (!res.ok) return "";
    const data = await res.json();
    return shortPlaceName(data.display_name);
  } catch {
    return "";
  }
}

function MapView({ onLocationChange, initialLocation = null }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const callbackRef = useRef(onLocationChange);
  const initialCenterRef = useRef(
    initialLocation &&
      typeof initialLocation.lng === "number" &&
      typeof initialLocation.lat === "number"
      ? { coords: [initialLocation.lng, initialLocation.lat], zoom: 14 }
      : { coords: HCM, zoom: 11 }
  );
  const token = import.meta.env.VITE_MAPBOX_TOKEN;

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [searchError, setSearchError] = useState("");
  const skipSuggestRef = useRef(false);

  useEffect(() => {
    callbackRef.current = onLocationChange;
  }, [onLocationChange]);

  useEffect(() => {
    if (!containerRef.current) return;

    const { coords: startCenter, zoom: startZoom } = initialCenterRef.current;

    if (token) {
      let cancelled = false;
      let cleanup = () => {};

      Promise.all([
        import("mapbox-gl"),
        import("mapbox-gl/dist/mapbox-gl.css"),
        import("@mapbox/mapbox-gl-geocoder"),
        import("@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css"),
      ]).then(([mapboxMod, , geocoderMod]) => {
        if (cancelled || !containerRef.current) return;
        const mapboxgl = mapboxMod.default || mapboxMod;
        const MapboxGeocoder = geocoderMod.default || geocoderMod;

        const map = new mapboxgl.Map({
          accessToken: token,
          container: containerRef.current,
          style: "mapbox://styles/mapbox/streets-v12",
          center: startCenter,
          zoom: startZoom,
        });
        mapRef.current = map;
        map.addControl(new mapboxgl.NavigationControl());

        const marker = new mapboxgl.Marker({ color: "#e63946" })
          .setLngLat(startCenter)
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

        cleanup = () => {
          geocoder.off("result", handleGeocoderResult);
          map.off("click", selectPoint);
          marker.remove();
          map.remove();
          mapRef.current = null;
          markerRef.current = null;
        };
      });

      return () => {
        cancelled = true;
        cleanup();
      };
    }

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OSM_STYLE,
      center: startCenter,
      zoom: startZoom,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl());

    const marker = new maplibregl.Marker({ color: "#e63946" })
      .setLngLat(startCenter)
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
      const centerObj = mapRef.current?.getCenter?.();
      const center = centerObj ? [centerObj.lng, centerObj.lat] : HCM;
      const items = await searchPlacesSmart(trimmed, center, signal);
      setResults(items);
      if (items.length === 0) {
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
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, token]);

  function handleSearch() {
    runSearch(query);
  }

  function handleSelectResult(item) {
    skipSuggestRef.current = true;
    markerRef.current?.setLngLat([item.lng, item.lat]);
    mapRef.current?.flyTo({ center: [item.lng, item.lat], zoom: 15 });
    callbackRef.current?.({ lng: item.lng, lat: item.lat, name: item.shortLabel });
    setResults([]);
    setSearchError("");
    setQuery(item.shortLabel);
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setSearchError("Trình duyệt không hỗ trợ định vị.");
      return;
    }
    setLocating(true);
    setSearchError("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        markerRef.current?.setLngLat([lng, lat]);
        mapRef.current?.flyTo({ center: [lng, lat], zoom: 15 });
        callbackRef.current?.({ lng, lat, name: "" });
        const name = await reverseGeocode(lat, lng);
        if (name) {
          skipSuggestRef.current = true;
          setQuery(name);
          callbackRef.current?.({ lng, lat, name });
        }
        setLocating(false);
      },
      () => {
        setSearchError("Không lấy được vị trí hiện tại.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  return (
    <div className="map-view-wrap">
      {!token && (
        <div className="map-search-wrap">
          <div className="map-search-form">
            <input
              type="text"
              className="map-search-input"
              placeholder="Gõ tên quán, trường, địa điểm... (VD: Landmark 81, Ben Thanh)"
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
              {searching ? "..." : "Tìm"}
            </button>
            <button
              type="button"
              className="map-gps-btn"
              onClick={handleUseMyLocation}
              disabled={locating}
              title="Dùng vị trí hiện tại của tôi"
            >
              {locating ? "..." : "GPS"}
            </button>
          </div>
          {searchError && <p className="form-error">{searchError}</p>}
          {results.length > 0 && (
            <ul className="map-search-results">
              {results.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="map-search-item"
                    onClick={() => handleSelectResult(item)}
                  >
                    <strong className="map-search-item-title">{item.title}</strong>
                    {item.subtitle && (
                      <small className="map-search-item-sub">{item.subtitle}</small>
                    )}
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
