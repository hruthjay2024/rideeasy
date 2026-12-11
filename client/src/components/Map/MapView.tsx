import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

// Create custom leaflet icons
const createCustomIcon = (svgString: string, color: string = '#ffd700', size: number = 36) => {
  const iconUrl = 'data:image/svg+xml;base64,' + btoa(svgString);
  return L.icon({
    iconUrl,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
};

const driverCarSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffd700" stroke="#000000" stroke-width="1.8"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.3.9L2.1 11.2c-.6.3-1.1 1-1.1 1.8V16c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2.5" fill="#000000" stroke="#ffd700" stroke-width="2"/><circle cx="17" cy="17" r="2.5" fill="#000000" stroke="#ffd700" stroke-width="2"/></svg>`;

const pickupPinSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffd700" stroke="#000000" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3" fill="#000000"/></svg>`;

const dropoffPinSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ef4444" stroke="#ffffff" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3" fill="#ffffff"/></svg>`;

const driverIcon = createCustomIcon(driverCarSvg, '#ffd700', 42);
const pickupIcon = createCustomIcon(pickupPinSvg, '#ffd700', 38);
const dropoffIcon = createCustomIcon(dropoffPinSvg, '#ef4444', 38);

export interface DriverMarker {
  id: string;
  lat: number;
  lng: number;
  name?: string;
  vehicle?: string;
  plate?: string;
}

interface MapViewProps {
  center?: [number, number];
  zoom?: number;
  pickup?: { lat: number; lng: number; address?: string } | null;
  dropoff?: { lat: number; lng: number; address?: string } | null;
  drivers?: DriverMarker[];
  activeDriverLocation?: { lat: number; lng: number } | null;
  status?: 'requested' | 'accepted' | 'in_progress' | 'completed' | string;
  onMapClick?: (lat: number, lng: number) => void;
}

// Controller to update map bounds when pickup/dropoff change
const MapController: React.FC<{
  pickup?: { lat: number; lng: number } | null;
  dropoff?: { lat: number; lng: number } | null;
  activeDriverLocation?: { lat: number; lng: number } | null;
  center?: [number, number];
}> = ({ pickup, dropoff, activeDriverLocation, center }) => {
  const map = useMap();

  useEffect(() => {
    if (activeDriverLocation && pickup) {
      const bounds = L.latLngBounds(
        [activeDriverLocation.lat, activeDriverLocation.lng],
        [pickup.lat, pickup.lng]
      );
      if (dropoff) bounds.extend([dropoff.lat, dropoff.lng]);
      map.fitBounds(bounds, { padding: [60, 60] });
    } else if (pickup && dropoff) {
      const bounds = L.latLngBounds(
        [pickup.lat, pickup.lng],
        [dropoff.lat, dropoff.lng]
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    } else if (pickup) {
      map.setView([pickup.lat, pickup.lng], 15);
    } else if (center) {
      map.setView(center, map.getZoom());
    }
  }, [pickup, dropoff, activeDriverLocation, center, map]);

  return null;
};

// Event listener for map clicks
const MapEventsHandler: React.FC<{ onMapClick?: (lat: number, lng: number) => void }> = ({ onMapClick }) => {
  useMapEvents({
    click: (e) => {
      if (onMapClick) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
};

// Helper for live tracking metrics (ETA mins & distance remaining km)
function getLiveTrackingMetrics(lat1: number, lng1: number, lat2: number, lng2: number) {
  const dLat = (lat2 - lat1) * 111;
  const dLng = (lng2 - lng1) * 111;
  const distKm = parseFloat(Math.sqrt(dLat * dLat + dLng * dLng).toFixed(1));
  const etaMins = Math.max(1, Math.round(distKm * 2.5 + 1));
  return { distKm, etaMins };
}

export const MapView: React.FC<MapViewProps> = ({
  center = [12.9716, 77.5946],
  zoom = 13,
  pickup,
  dropoff,
  drivers = [],
  activeDriverLocation,
  status = 'accepted',
  onMapClick,
}) => {
  const liveMetrics = (activeDriverLocation && pickup)
    ? getLiveTrackingMetrics(activeDriverLocation.lat, activeDriverLocation.lng, pickup.lat, pickup.lng)
    : null;

  return (
    <div className="relative w-full h-full min-h-[400px] overflow-hidden rounded-3xl border border-[#ffd60a]/20 shadow-2xl">
      
      {/* Live ETA & Distance Remaining Floating Overlay Badge */}
      {liveMetrics !== null && (
        <div className="absolute top-4 left-4 z-20 bg-[#0d0f12]/95 border border-[#ffd60a] px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-3 backdrop-blur-md">
          <div className="w-3 h-3 rounded-full bg-[#ffd60a] animate-ping"></div>
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-extrabold tracking-wider">
              {status === 'in_progress' ? 'Trip in Progress' : 'Captain En Route to Pickup'}
            </div>
            <div className="text-sm font-black text-[#ffd60a] flex items-center gap-2">
              <span>~{liveMetrics.etaMins} MINS AWAY</span>
              <span className="text-slate-300 text-xs font-semibold">({liveMetrics.distKm} km to pickup)</span>
            </div>
          </div>
        </div>
      )}

      <MapContainer
        center={center}
        zoom={zoom}
        className="w-full h-full dark-leaflet-map z-0"
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController pickup={pickup} dropoff={dropoff} activeDriverLocation={activeDriverLocation} center={center} />
        <MapEventsHandler onMapClick={onMapClick} />

        {/* Pickup Pin */}
        {pickup && (
          <Marker position={[pickup.lat, pickup.lng]} icon={pickupIcon}>
            <Popup>
              <div className="text-xs font-bold text-yellow-400">
                📌 Pickup Point
                {pickup.address && <p className="text-slate-200 mt-1">{pickup.address}</p>}
              </div>
            </Popup>
          </Marker>
        )}

        {/* Dropoff Pin */}
        {dropoff && (
          <Marker position={[dropoff.lat, dropoff.lng]} icon={dropoffIcon}>
            <Popup>
              <div className="text-xs font-bold text-rose-400">
                🏁 Destination
                {dropoff.address && <p className="text-slate-200 mt-1">{dropoff.address}</p>}
              </div>
            </Popup>
          </Marker>
        )}

        {/* Route Line */}
        {pickup && dropoff && (
          <Polyline
            positions={[
              [pickup.lat, pickup.lng],
              [dropoff.lat, dropoff.lng],
            ]}
            color="#ffd700"
            weight={5}
            dashArray="6, 8"
          />
        )}

        {/* Navigation Route Line from Driver to Pickup */}
        {activeDriverLocation && pickup && (
          <Polyline
            positions={[
              [activeDriverLocation.lat, activeDriverLocation.lng],
              [pickup.lat, pickup.lng],
            ]}
            color="#38bdf8"
            weight={5}
            dashArray="6, 6"
          />
        )}

        {/* Active Driver Live Location */}
        {activeDriverLocation && (
          <Marker
            position={[activeDriverLocation.lat, activeDriverLocation.lng]}
            icon={driverIcon}
          >
            <Popup>
              <div className="text-xs font-bold text-[#ffd60a]">
                🚗 Captain (Live Location)
                {liveMetrics && <p className="text-slate-300 font-normal mt-0.5">ETA: ~{liveMetrics.etaMins} mins ({liveMetrics.distKm} km)</p>}
              </div>
            </Popup>
          </Marker>
        )}

        {/* Available Nearby Drivers */}
        {!activeDriverLocation &&
          drivers.map((drv) => (
            <Marker key={drv.id} position={[drv.lat, drv.lng]} icon={driverIcon}>
              <Popup>
                <div className="text-xs">
                  <div className="font-bold text-yellow-400">{drv.name || 'Available Captain'}</div>
                  {drv.vehicle && <div className="text-slate-300">{drv.vehicle}</div>}
                  {drv.plate && <div className="text-slate-400 text-[10px] uppercase font-mono">{drv.plate}</div>}
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
};
