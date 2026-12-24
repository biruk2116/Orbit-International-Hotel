import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { BRAND_CONFIG } from '../config/media';

const HotelConfigContext = createContext({
  hotelName: BRAND_CONFIG.name,
  logoUrl: '',
  faviconUrl: '',
  description: '',
  address: BRAND_CONFIG.address,
  city: 'Addis Ababa',
  country: 'Ethiopia',
  contactEmail: BRAND_CONFIG.email,
  phone: BRAND_CONFIG.phone,
  website: '',
  classification: '5-Star Luxury Hotel',
  currency: 'ETB',
  timeZone: 'Africa/Addis_Ababa',
  checkInTime: '14:00',
  checkOutTime: '12:00',
  branding: {},
  refreshConfig: () => {},
});

export function HotelConfigProvider({ children }) {
  const [config, setConfig] = useState({
    hotelName: BRAND_CONFIG.name,
    logoUrl: '',
    faviconUrl: '',
    description: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}. Refined accommodations, signature dining, and attentive 24-hour concierge hospitality.`,
    address: BRAND_CONFIG.address,
    city: 'Addis Ababa',
    country: 'Ethiopia',
    contactEmail: BRAND_CONFIG.email,
    phone: BRAND_CONFIG.phone,
    website: '',
    classification: '5-Star Luxury Hotel',
    currency: 'ETB',
    timeZone: 'Africa/Addis_Ababa',
    checkInTime: '14:00',
    checkOutTime: '12:00',
    branding: {},
  });

  const applyConfig = (cfg) => {
    if (!cfg) return;
    setConfig((prev) => ({
      ...prev,
      ...cfg,
      hotelName: cfg.hotelName || prev.hotelName,
      address: cfg.address || prev.address,
      contactEmail: cfg.contactEmail || prev.contactEmail,
      phone: cfg.phone || prev.phone,
      description: cfg.description || prev.description,
    }));
    if (cfg.hotelName) {
      document.title = `${cfg.hotelName} — ${BRAND_CONFIG.tagline}`;
    }
    if (cfg.faviconUrl) {
      const iconEl = document.querySelector("link[rel~='icon']");
      if (iconEl) iconEl.href = cfg.faviconUrl;
    }
  };

  const refreshConfig = async () => {
    try {
      const { data } = await api.get('/admin/public-config');
      applyConfig(data.data?.config);
    } catch {
      // Keep static fallback config if backend is unreachable
    }
  };

  useEffect(() => {
    refreshConfig();
    const handleUpdate = (e) => {
      if (e.detail) {
        applyConfig(e.detail);
      } else {
        refreshConfig();
      }
    };
    window.addEventListener('orbit-config-updated', handleUpdate);
    return () => window.removeEventListener('orbit-config-updated', handleUpdate);
  }, []);

  return (
    <HotelConfigContext.Provider value={{ ...config, refreshConfig }}>
      {children}
    </HotelConfigContext.Provider>
  );
}

export const useHotelConfig = () => useContext(HotelConfigContext);
