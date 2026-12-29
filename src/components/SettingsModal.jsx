import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Sparkles,
  Layers,
  Download,
  Upload,
  RotateCcw,
  Cloud,
  Check,
  Palette,
  Globe,
  Image as ImageIcon,
  Plus,
  Trash2,
  CalendarCheck,
  User,
  Flag,
  Clock,
  MapPin,
  Search,
} from 'lucide-react';
import { MOTION_INTENSITIES } from '../lib/motion';
import {
  CATEGORY_COLOR_SWATCHES,
  THEME_PRESETS,
} from '../lib/planner';
import { HOLIDAY_COUNTRIES } from '../lib/holidays';
import {
  WEATHER_CITY_PRESETS,
  WORLD_CLOCK_PRESETS,
  searchCityCoordinates,
} from '../lib/weather';
import { getCopy } from '../lib/i18n';
import { getMonthNames } from '../utils/dates';

/**
 * Clean 4-Tab Settings Modal housing ALL customization so the main workspace
 * stays serene and uncluttered:
 * - General (Profile, ES/EN, Theme, Cover Art, Density, Week Start, Motion)
 * - Clocks & Weather (12h/24h, World Clocks, Weather City, °C/°F, Geolocation)
 * - Holidays & Layers (Countries, Observances, Holy Week/Ash Wed, Seasons, Categories)
 * - Data (.ics export, JSON backup/import, Reset)
 */
export default function SettingsModal({
  isOpen,
  locale = 'es',
  onChangeLocale,
  userName = '',
  onChangeUserName,
  weekStartsOn = 'mon',
  onChangeWeekStart,
  calendarDensity = 'editorial',
  onChangeDensity,
  theme = 'editorial',
  onChangeTheme,
  bannerMode = 'artwork',
  onChangeBannerMode,
  activeMonthIndex = 0,
  customBanners = {},
  onSetCustomBanner,
  onClearCustomBanner,
  holidaySettings,
  onUpdateHolidaySettings,
  clockWeather,
  onUpdateClockWeather,
  categories = [],
  onAddCategory,
  onDeleteCategory,
  motionIntensity,
  motionProfile,
  visibleProjects,
  onChangeMotionIntensity,
  onToggleProjectLayer,
  onShowAllLayers,
  onExportBackup,
  onExportIcs,
  onTriggerImport,
  onResetDemo,
  storageNotice,
  onClose,
}) {
  const isEn = locale === 'en';
  const t = getCopy(locale);
  const ts = t.settings;
  const monthNames = getMonthNames(locale);
  const bannerUploadRef = useRef(null);

  const [activeTab, setActiveTab] = useState('general');
  const [newCatName, setNewCatName] = useState('');
  const [newCatSwatchIdx, setNewCatSwatchIdx] = useState(0);
  const [cityQuery, setCityQuery] = useState('');
  const [cityStatus, setCityStatus] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handleBannerFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxW = 1100;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          onSetCustomBanner(String(activeMonthIndex), dataUrl);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCreateCategory = (e) => {
    e.preventDefault();
    const cleaned = newCatName.trim();
    if (!cleaned) return;
    const swatch = CATEGORY_COLOR_SWATCHES[newCatSwatchIdx] || CATEGORY_COLOR_SWATCHES[0];
    onAddCategory({ label: cleaned, ...swatch });
    setNewCatName('');
  };

  const selectedClockIds = clockWeather?.clocks || ['mx-cdmx', 'us-ny', 'es-mad'];
  const weatherCity = clockWeather?.weatherCity || WEATHER_CITY_PRESETS[0];
  const tempUnit = clockWeather?.tempUnit === 'F' ? 'F' : 'C';
  const use24h = Boolean(clockWeather?.use24h);

  const handleToggleClock = (id) => {
    const exists = selectedClockIds.includes(id);
    const next = exists
      ? selectedClockIds.filter((c) => c !== id)
      : [...selectedClockIds, id].slice(0, 3);
    onUpdateClockWeather({ clocks: next });
  };

  const handleSearchCity = async (e) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    setCityStatus(isEn ? 'Searching...' : 'Buscando...');
    try {
      const found = await searchCityCoordinates(cityQuery);
      if (found) {
        onUpdateClockWeather({ weatherCity: found });
        setCityQuery('');
        setCityStatus(isEn ? `Updated to ${found.name}` : `Actualizado a ${found.name}`);
      } else {
        setCityStatus(isEn ? 'City not found' : 'Ciudad no encontrada');
      }
    } catch {
      setCityStatus(isEn ? 'Offline — choose a preset below' : 'Sin conexión — elige una ciudad debajo');
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    setCityStatus(isEn ? 'Locating...' : 'Ubicando...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onUpdateClockWeather({
          weatherCity: {
            name: isEn ? 'My Location' : 'Mi ubicación',
            lat: Number(pos.coords.latitude.toFixed(4)),
            lon: Number(pos.coords.longitude.toFixed(4)),
            country: '',
          },
        });
        setCityStatus('');
      },
      () => setCityStatus(isEn ? 'Location permission denied' : 'Permiso de ubicación denegado')
    );
  };

  const hasCustomMonthBanner = Boolean(customBanners[String(activeMonthIndex)]);

  const tabs = [
    { id: 'general', label: isEn ? 'General' : 'General' },
    { id: 'clocks', label: isEn ? 'Clocks & Weather' : 'Relojes y Clima' },
    { id: 'holidays', label: isEn ? 'Holidays & Layers' : 'Festivos y Capas' },
    { id: 'data', label: isEn ? 'Data' : 'Datos' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="settings-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E42]/45 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
          initial={motionProfile.backdrop.initial}
          animate={motionProfile.backdrop.animate}
          exit={motionProfile.backdrop.exit}
          onClick={onClose}
        >
          <motion.div
            key="settings-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-modal-title"
            initial={motionProfile.modalCard.initial}
            animate={motionProfile.modalCard.animate}
            exit={motionProfile.modalCard.exit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-[22px] border border-black/12 bg-white shadow-lifted my-auto"
          >
            {/* Header + Minimal Tabs */}
            <div className="bg-[#0B1E42] px-6 pt-5 pb-0 text-[#F6F4EC]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#E5A93C]">
                    ✦ {ts.eyebrow}
                  </p>
                  <h2 id="settings-modal-title" className="font-serif text-xl font-bold text-white">
                    {ts.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white transition"
                  aria-label={t.common.close}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex items-center gap-1 overflow-x-auto">
                {tabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`shrink-0 border-b-2 px-3.5 py-2.5 font-display text-[11px] font-bold uppercase tracking-wider transition ${
                        active
                          ? 'border-[#E5A93C] text-white'
                          : 'border-transparent text-white/55 hover:text-white/85'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-6 max-h-[72vh] overflow-y-auto">
              {/* TAB 1: GENERAL */}
              {activeTab === 'general' && (
                <>
                  <section className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-[#1554D6]" />
                      <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                        {ts.profileTitle}
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="settings-user-name"
                          className="mb-1 flex items-center gap-1 text-[11px] font-medium text-ink-muted"
                        >
                          <User className="h-3 w-3" /> {ts.nameLabel}
                        </label>
                        <input
                          id="settings-user-name"
                          type="text"
                          value={userName}
                          onChange={(e) => onChangeUserName(e.target.value)}
                          maxLength={32}
                          placeholder={ts.namePlaceholder}
                          className="w-full rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2 text-xs text-[#1C1B18] focus:border-[#1554D6] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <span className="mb-1 block text-[11px] font-medium text-ink-muted">
                          {ts.languageLabel}
                        </span>
                        <div className="grid grid-cols-2 gap-1 rounded-xl border border-black/10 bg-[#FAF9F4] p-1">
                          <button
                            type="button"
                            onClick={() => onChangeLocale('es')}
                            className={`rounded-lg py-1.5 font-display text-[11px] font-bold transition ${
                              locale === 'es' ? 'bg-[#0B1E42] text-[#E5A93C]' : 'text-ink-muted'
                            }`}
                          >
                            Español
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeLocale('en')}
                            className={`rounded-lg py-1.5 font-display text-[11px] font-bold transition ${
                              locale === 'en' ? 'bg-[#0B1E42] text-[#E5A93C]' : 'text-ink-muted'
                            }`}
                          >
                            English
                          </button>
                        </div>
                      </div>

                      <div>
                        <span className="mb-1 block text-[11px] font-medium text-ink-muted">
                          {ts.weekStartLabel}
                        </span>
                        <div className="grid grid-cols-2 gap-1 rounded-xl border border-black/10 bg-[#FAF9F4] p-1">
                          <button
                            type="button"
                            onClick={() => onChangeWeekStart('mon')}
                            className={`rounded-lg py-1.5 font-display text-[11px] font-bold transition ${
                              weekStartsOn === 'mon' ? 'bg-[#0B1E42] text-white' : 'text-ink-muted'
                            }`}
                          >
                            {ts.monday}
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeWeekStart('sun')}
                            className={`rounded-lg py-1.5 font-display text-[11px] font-bold transition ${
                              weekStartsOn === 'sun' ? 'bg-[#0B1E42] text-white' : 'text-ink-muted'
                            }`}
                          >
                            {ts.sunday}
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="space-y-2.5 pt-4 border-t border-black/[0.08]">
                    <div className="flex items-center gap-2">
                      <Palette className="h-4 w-4 text-[#E5A93C]" />
                      <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                        {ts.themeTitle}
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {THEME_PRESETS.map((preset) => {
                        const selected = theme === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => onChangeTheme(preset.id)}
                            className={`rounded-xl border p-2.5 text-left transition ${
                              selected
                                ? 'border-[#1554D6] bg-[#EEF4FF]/60 ring-2 ring-[#1554D6]/20'
                                : 'border-black/10 bg-[#FAF9F4] hover:border-black/20'
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              <span
                                className="h-5 w-5 rounded-full border border-black/15"
                                style={{ backgroundColor: preset.previewBg }}
                              />
                              <span
                                className="h-3.5 w-3.5 rounded-full"
                                style={{ backgroundColor: preset.previewAccent }}
                              />
                              <span
                                className="h-3.5 w-3.5 rounded-full"
                                style={{ backgroundColor: preset.previewSecondary }}
                              />
                            </div>
                            <p className="mt-2 font-display text-[11px] font-bold text-[#0B1E42]">
                              {isEn ? preset.labelEn : preset.labelEs}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="space-y-3 pt-4 border-t border-black/[0.08]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ImageIcon className="h-4 w-4 text-[#1554D6]" />
                        <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                          {ts.bannerTitle} ({monthNames[activeMonthIndex]})
                        </h3>
                      </div>

                      {onChangeDensity && (
                        <div className="inline-flex rounded-lg border border-black/10 bg-[#FAF9F4] p-0.5 text-[10.5px]">
                          <button
                            type="button"
                            onClick={() => onChangeDensity('editorial')}
                            className={`rounded-md px-2 py-1 font-medium ${
                              calendarDensity === 'editorial' ? 'bg-[#0B1E42] text-white' : 'text-ink-muted'
                            }`}
                          >
                            Editorial
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeDensity('compact')}
                            className={`rounded-md px-2 py-1 font-medium ${
                              calendarDensity === 'compact' ? 'bg-[#0B1E42] text-white' : 'text-ink-muted'
                            }`}
                          >
                            {isEn ? 'Compact' : 'Compacto'}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onChangeBannerMode('artwork')}
                        className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                          bannerMode === 'artwork'
                            ? 'bg-[#0B1E42] text-[#E5A93C]'
                            : 'border border-black/10 bg-[#FAF9F4] text-ink-muted'
                        }`}
                      >
                        ✦ {ts.bannerArt}
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeBannerMode('minimal')}
                        className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                          bannerMode === 'minimal'
                            ? 'bg-[#0B1E42] text-white'
                            : 'border border-black/10 bg-[#FAF9F4] text-ink-muted'
                        }`}
                      >
                        {ts.bannerMinimal}
                      </button>
                      <button
                        type="button"
                        onClick={() => bannerUploadRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#1554D6]/35 bg-[#EEF4FF] px-3 py-2 text-xs font-semibold text-[#1554D6] hover:bg-[#1554D6] hover:text-white transition"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {ts.uploadMonthBanner}
                      </button>
                      {hasCustomMonthBanner && (
                        <button
                          type="button"
                          onClick={() => onClearCustomBanner(String(activeMonthIndex))}
                          className="rounded-xl border border-black/12 px-3 py-2 text-xs text-ink-muted hover:text-red-600 transition"
                        >
                          {ts.removeCustomBanner}
                        </button>
                      )}
                      <input
                        ref={bannerUploadRef}
                        type="file"
                        accept="image/*"
                        onChange={handleBannerFileChange}
                        className="hidden"
                      />
                    </div>
                  </section>

                  <section className="space-y-2.5 pt-4 border-t border-black/[0.08]">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#E5A93C]" />
                      <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                        {ts.motionTitle}
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {MOTION_INTENSITIES.map((option) => {
                        const selected = motionIntensity === option.id;
                        const label = isEn
                          ? option.id === 'soft'
                            ? 'Soft Editorial'
                            : option.id === 'tactile'
                              ? 'Full Tactile'
                              : 'Reduced'
                          : option.label;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => onChangeMotionIntensity(option.id)}
                            className={`rounded-xl border p-3 text-left transition ${
                              selected
                                ? 'border-[#1554D6] bg-[#EEF4FF]/70 ring-2 ring-[#1554D6]/20'
                                : 'border-black/10 bg-[#FAF9F4] hover:border-black/20'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display text-xs font-bold text-[#0B1E42]">
                                {label}
                              </span>
                              {selected && <Check className="h-3.5 w-3.5 text-[#1554D6]" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </>
              )}

              {/* TAB 2: CLOCKS & WEATHER */}
              {activeTab === 'clocks' && clockWeather && onUpdateClockWeather && (
                <>
                  <section className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-[#1554D6]" />
                        <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                          {isEn ? 'Cover World Clocks (up to 3)' : 'Relojes en Portada (hasta 3)'}
                        </h3>
                      </div>

                      <div className="inline-flex rounded-xl border border-black/10 bg-[#FAF9F4] p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => onUpdateClockWeather({ use24h: false })}
                          className={`rounded-lg px-2.5 py-1 font-bold ${
                            !use24h ? 'bg-[#0B1E42] text-white' : 'text-ink-muted'
                          }`}
                        >
                          12h
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateClockWeather({ use24h: true })}
                          className={`rounded-lg px-2.5 py-1 font-bold ${
                            use24h ? 'bg-[#0B1E42] text-white' : 'text-ink-muted'
                          }`}
                        >
                          24h
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-ink-muted">
                      {isEn
                        ? 'Choose which world timezones appear subtly inside your monthly cover.'
                        : 'Elige qué relojes mundiales se muestran integrados en la portada de tu calendario.'}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {WORLD_CLOCK_PRESETS.map((preset) => {
                        const active = selectedClockIds.includes(preset.id);
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleToggleClock(preset.id)}
                            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                              active
                                ? 'bg-[#0B1E42] text-[#E5A93C] shadow-sm'
                                : 'bg-[#FAF9F4] border border-black/10 text-ink-muted hover:text-[#0B1E42]'
                            }`}
                          >
                            {preset.flag} {isEn ? preset.labelEn : preset.labelEs}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="space-y-3 pt-4 border-t border-black/[0.08]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Cloud className="h-4 w-4 text-[#1554D6]" />
                        <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                          {isEn ? 'Live Weather City' : 'Ciudad para Clima en Vivo'} ({weatherCity.name})
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateClockWeather({ tempUnit: tempUnit === 'C' ? 'F' : 'C' })
                          }
                          className="rounded-lg border border-black/12 bg-[#FAF9F4] px-2.5 py-1 font-display text-[11px] font-bold text-[#0B1E42]"
                        >
                          °{tempUnit}
                        </button>
                        <button
                          type="button"
                          onClick={handleUseMyLocation}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#1554D6]/30 bg-[#EEF4FF] px-2.5 py-1 text-[11px] font-semibold text-[#1554D6] hover:bg-[#1554D6] hover:text-white transition"
                        >
                          <MapPin className="h-3 w-3" />
                          {isEn ? 'My location' : 'Mi ubicación'}
                        </button>
                      </div>
                    </div>

                    <form onSubmit={handleSearchCity} className="flex gap-2">
                      <input
                        type="text"
                        value={cityQuery}
                        onChange={(e) => setCityQuery(e.target.value)}
                        placeholder={isEn ? 'Search any city in the world...' : 'Buscar cualquier ciudad del mundo...'}
                        className="min-w-0 flex-1 rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2 text-xs text-[#1C1B18] focus:border-[#1554D6] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-xl bg-[#0B1E42] px-3.5 py-2 font-display text-[10.5px] font-bold uppercase text-white hover:bg-[#1554D6]"
                      >
                        <Search className="h-3.5 w-3.5" />
                        {isEn ? 'Find' : 'Buscar'}
                      </button>
                    </form>

                    {cityStatus && <p className="text-xs text-[#1554D6]">✦ {cityStatus}</p>}

                    <div className="flex flex-wrap gap-1.5">
                      {WEATHER_CITY_PRESETS.map((preset) => {
                        const selected = preset.name === weatherCity.name;
                        return (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => onUpdateClockWeather({ weatherCity: preset })}
                            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                              selected
                                ? 'bg-[#1554D6] text-white'
                                : 'bg-[#FAF9F4] border border-black/10 text-ink-muted hover:text-[#0B1E42]'
                            }`}
                          >
                            {preset.name}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </>
              )}

              {/* TAB 3: HOLIDAYS, SEASONS & LAYERS */}
              {activeTab === 'holidays' && (
                <>
                  {holidaySettings && onUpdateHolidaySettings && (
                    <section className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Flag className="h-4 w-4 text-[#1554D6]" />
                        <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                          {isEn
                            ? 'Holidays, Holy Week & Seasons'
                            : 'Festivos, Semana Santa y Estaciones'}
                        </h3>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {HOLIDAY_COUNTRIES.map((c) => {
                          const active = (holidaySettings.countries || ['MX']).includes(c.id);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                const list = holidaySettings.countries || ['MX'];
                                const next = active
                                  ? list.length > 1
                                    ? list.filter((x) => x !== c.id)
                                    : list
                                  : [...list, c.id];
                                onUpdateHolidaySettings({ countries: next });
                              }}
                              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                                active
                                  ? 'bg-[#0B1E42] text-white shadow-sm'
                                  : 'bg-[#FAF9F4] border border-black/10 text-ink-muted hover:text-[#0B1E42]'
                              }`}
                            >
                              {c.flag} {isEn ? c.labelEn : c.labelEs}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateHolidaySettings({
                              includeObservances: !holidaySettings.includeObservances,
                            })
                          }
                          className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                            holidaySettings.includeObservances
                              ? 'bg-[#FFF5DC] border border-[#E5A93C]/50 text-[#7D5107]'
                              : 'bg-[#FAF9F4] border border-black/10 text-ink-subtle'
                          }`}
                        >
                          ✦ {isEn ? 'Cultural / Non-statutory' : 'No de ley y culturales'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateHolidaySettings({
                              includeLiturgical: !holidaySettings.includeLiturgical,
                            })
                          }
                          className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                            holidaySettings.includeLiturgical
                              ? 'bg-[#EEF4FF] border border-[#1554D6]/30 text-[#0B1E42]'
                              : 'bg-[#FAF9F4] border border-black/10 text-ink-subtle'
                          }`}
                        >
                          ✝ {isEn ? 'Holy Week & Ash Wed' : 'Semana Santa y Miércoles de Ceniza'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateHolidaySettings({
                              includeSeasons: !holidaySettings.includeSeasons,
                            })
                          }
                          className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                            holidaySettings.includeSeasons
                              ? 'bg-[#E6F4F0] border border-[#2E7D6B]/30 text-[#1D5B4C]'
                              : 'bg-[#FAF9F4] border border-black/10 text-ink-subtle'
                          }`}
                        >
                          🌿 {isEn ? 'Seasons' : 'Estaciones del año'}
                        </button>

                        <div className="inline-flex rounded-xl border border-black/10 bg-[#FAF9F4] p-0.5 ml-auto">
                          <button
                            type="button"
                            onClick={() => onUpdateHolidaySettings({ hemisphere: 'north' })}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                              holidaySettings.hemisphere !== 'south'
                                ? 'bg-[#0B1E42] text-white'
                                : 'text-ink-muted'
                            }`}
                          >
                            {isEn ? 'North' : 'Norte'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateHolidaySettings({ hemisphere: 'south' })}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                              holidaySettings.hemisphere === 'south'
                                ? 'bg-[#0B1E42] text-white'
                                : 'text-ink-muted'
                            }`}
                          >
                            {isEn ? 'South' : 'Sur'}
                          </button>
                        </div>
                      </div>
                    </section>
                  )}

                  <section className="space-y-3 pt-4 border-t border-black/[0.08]">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Layers className="h-4 w-4 text-[#1554D6]" />
                        <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                          {ts.categoriesTitle}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={onShowAllLayers}
                        className="text-[11px] font-medium text-[#1554D6] hover:underline"
                      >
                        {t.common.showAll}
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {categories.map((cat) => {
                        const active = visibleProjects[cat.id] !== false;
                        return (
                          <div
                            key={cat.id}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                              active
                                ? 'border-black/12 bg-white text-[#0B1E42] shadow-sm'
                                : 'border-dashed border-black/15 bg-[#F6F4EC]/60 text-ink-subtle opacity-60'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onToggleProjectLayer(cat.id)}
                              className="inline-flex items-center gap-1.5"
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: cat.dot }}
                              />
                              <span>{isEn ? cat.labelEn : cat.labelEs}</span>
                            </button>
                            {categories.length > 2 && (
                              <button
                                type="button"
                                onClick={() => onDeleteCategory(cat.id)}
                                className="ml-0.5 text-ink-subtle hover:text-red-600"
                                aria-label="Delete category"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <form onSubmit={handleCreateCategory} className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        placeholder={ts.addCategoryPlaceholder}
                        maxLength={22}
                        className="min-w-[160px] flex-1 rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2 text-xs text-[#1C1B18] focus:border-[#1554D6] focus:bg-white focus:outline-none"
                      />
                      <div className="flex items-center gap-1.5">
                        {CATEGORY_COLOR_SWATCHES.map((sw, idx) => (
                          <button
                            key={sw.dot}
                            type="button"
                            onClick={() => setNewCatSwatchIdx(idx)}
                            className={`h-5 w-5 rounded-full transition-transform ${
                              newCatSwatchIdx === idx ? 'scale-125 ring-2 ring-[#E5A93C] ring-offset-1' : ''
                            }`}
                            style={{ backgroundColor: sw.dot }}
                            aria-label={`Color ${idx + 1}`}
                          />
                        ))}
                      </div>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-xl bg-[#0B1E42] px-3 py-2 font-display text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#1554D6] transition"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {ts.addCategoryBtn}
                      </button>
                    </form>
                  </section>
                </>
              )}

              {/* TAB 4: DATA & BACKUP */}
              {activeTab === 'data' && (
                <section className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Cloud className="h-4 w-4 text-[#0B1E42]" />
                    <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                      {ts.backupTitle}
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={onExportIcs}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1554D6] px-4 py-3 font-display text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#1044B2] transition"
                    >
                      <CalendarCheck className="h-4 w-4" />
                      {ts.exportIcs}
                    </button>
                    <button
                      type="button"
                      onClick={onExportBackup}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1E42] px-4 py-3 font-display text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#1554D6] transition"
                    >
                      <Download className="h-4 w-4" />
                      {ts.exportJson}
                    </button>
                    <button
                      type="button"
                      onClick={onTriggerImport}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-black/15 bg-white px-4 py-3 font-display text-[11px] font-bold uppercase tracking-wider text-[#0B1E42] hover:border-[#1554D6] transition"
                    >
                      <Upload className="h-4 w-4" />
                      {ts.importJson}
                    </button>
                    <button
                      type="button"
                      onClick={onResetDemo}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-black/12 bg-[#FAF9F4] px-4 py-3 font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted hover:border-[#E5A93C] hover:text-[#9A6810] transition"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {ts.reset}
                    </button>
                  </div>

                  {storageNotice && (
                    <p className="text-xs font-medium text-[#1554D6]">✦ {storageNotice}</p>
                  )}

                  <div className="rounded-xl border border-black/[0.08] bg-[#F6F4EC] px-4 py-3 text-xs text-ink-muted leading-relaxed">
                    {ts.cloudNote}
                  </div>
                </section>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
