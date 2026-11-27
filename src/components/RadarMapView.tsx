import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed } from 'lucide-react';
import { CHAIN_METADATA } from '../data/redDragonflyData';
import type { NearbyStore } from '../types/redDragonfly';

interface RadarMapViewProps {
  userLat: number;
  userLng: number;
  stores: NearbyStore[];
  selectedStoreId: string | null;
  onSelectStore: (store: NearbyStore) => void;
  locationLabel: string;
}

export function RadarMapView({
  userLat,
  userLng,
  stores,
  selectedStoreId,
  onSelectStore,
  locationLabel,
}: RadarMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [userLat, userLng],
      zoom: 16,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-center map when user coordinates change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([userLat, userLng], 16, { animate: true });
    window.setTimeout(() => map.invalidateSize(), 120);
  }, [userLat, userLng]);

  // Render high-contrast senior markers & walking rings
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // 500m Overpass search radius
    L.circle([userLat, userLng], {
      radius: 500,
      color: '#C83E2B',
      weight: 2,
      dashArray: '8 8',
      fillColor: '#C83E2B',
      fillOpacity: 0.04,
    }).addTo(group);

    // ~5 minute comfortable elderly walk inner circle (~195m straight -> ~255m walk)
    L.circle([userLat, userLng], {
      radius: 195,
      color: '#2E6F40',
      weight: 2,
      fillColor: '#2E6F40',
      fillOpacity: 0.07,
    }).addTo(group);

    // User location marker
    const userIcon = L.divIcon({
      className: 'rd-user-marker',
      html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
        <div style="width:24px;height:24px;border-radius:9999px;background:#C83E2B;border:4px solid #FFFFFF;box-shadow:0 3px 10px rgba(31,29,26,0.35);"></div>
        <div style="margin-top:4px;background:#1F1D1A;color:#FFFFFF;font-size:13px;font-weight:700;padding:2px 8px;border-radius:8px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.22);">您在這裡</div>
      </div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
    L.marker([userLat, userLng], { icon: userIcon, zIndexOffset: 900 }).addTo(group);

    // Store markers (large, high-contrast, senior readable)
    stores.forEach((store) => {
      const meta = CHAIN_METADATA[store.chain];
      const isSelected = store.id === selectedStoreId;
      const icons = [
        store.accessibility.seating ? '🪑' : '',
        store.accessibility.stepFree ? '♿' : '',
        store.accessibility.restroom ? '🚻' : '',
      ]
        .filter(Boolean)
        .join('');

      const markerIcon = L.divIcon({
        className: 'rd-store-marker',
        html: `<button type="button" style="
          display:flex;flex-direction:column;align-items:center;cursor:pointer;
          transform:translate(-50%,-100%) scale(${isSelected ? 1.12 : 1});
          transition:transform 150ms ease;border:none;background:transparent;padding:0;
        ">
          <div style="
            display:flex;align-items:center;gap:6px;
            background:${isSelected ? '#C83E2B' : '#FFFFFF'};
            color:${isSelected ? '#FFFFFF' : '#1F1D1A'};
            border:3px solid ${isSelected ? '#7F1D1D' : meta.markerBg};
            border-radius:14px;padding:6px 10px;white-space:nowrap;
            box-shadow:0 6px 16px rgba(31,29,26,0.24);
            font-family:'Noto Sans TC',sans-serif;
          ">
            <span style="
              background:${isSelected ? '#FFFFFF' : meta.markerBg};
              color:${isSelected ? '#C83E2B' : '#FFFFFF'};
              font-weight:800;font-size:13px;padding:2px 6px;border-radius:7px;
            ">${meta.shortBadge}</span>
            <span style="font-weight:800;font-size:15px;font-variant-numeric:tabular-nums;">約${store.elderlyMinutes}分</span>
            ${icons ? `<span style="font-size:13px;">${icons}</span>` : ''}
          </div>
          <div style="
            width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;
            border-top:10px solid ${isSelected ? '#7F1D1D' : meta.markerBg};
          "></div>
        </button>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([store.lat, store.lng], {
        icon: markerIcon,
        zIndexOffset: isSelected ? 800 : 400,
      }).addTo(group);

      marker.on('click', () => {
        onSelectStore(store);
      });
    });
  }, [userLat, userLng, stores, selectedStoreId, onSelectStore]);

  // Smooth fly to selected store
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedStoreId) return;
    const hit = stores.find((s) => s.id === selectedStoreId);
    if (hit) {
      map.flyTo([hit.lat, hit.lng], 16.5, { duration: 0.45 });
    }
  }, [selectedStoreId, stores]);

  const handleRecenter = () => {
    mapRef.current?.flyTo([userLat, userLng], 16, { duration: 0.4 });
  };

  return (
    <div className="relative flex h-[430px] w-full flex-col overflow-hidden rounded-2xl border border-[#D8CFC4] bg-[#F2ECE3] lg:h-full lg:min-h-[520px]">
      <div ref={containerRef} className="h-full w-full z-0" aria-label="附近超商尋味雷達地圖" />

      {/* Top overlay: location + easy legend */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-[400] flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto rounded-xl border border-[#D8CFC4] bg-[#FFFFFF]/95 px-3.5 py-2 shadow-sm">
          <p className="text-sm font-bold text-[#1F1D1A]">{locationLabel}</p>
          <p className="text-xs text-[#575049]">
            綠圈約 5 分鐘慢步 · 紅虛線半徑 500 公尺 · 點擊地標看專屬菜單
          </p>
        </div>

        <button
          type="button"
          onClick={handleRecenter}
          className="pointer-events-auto inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D8CFC4] bg-[#FFFFFF] px-4 py-2 text-sm font-bold text-[#1F1D1A] shadow-sm transition-colors hover:bg-[#F2ECE3] whitespace-nowrap shrink-0"
        >
          <LocateFixed className="h-5 w-5 text-[#C83E2B]" />
          回到我的位置
        </button>
      </div>
    </div>
  );
}
