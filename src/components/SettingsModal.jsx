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
} from 'lucide-react';
import { MOTION_INTENSITIES } from '../lib/motion';
import {
  CATEGORY_COLOR_SWATCHES,
  THEME_PRESETS,
} from '../lib/planner';
import { HOLIDAY_COUNTRIES } from '../lib/holidays';
import { getCopy } from '../lib/i18n';
import { getMonthNames } from '../utils/dates';

export default function SettingsModal({
  isOpen,
  locale = 'es',
  onChangeLocale,
  userName = '',
  onChangeUserName,
  weekStartsOn = 'mon',
  onChangeWeekStart,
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
  const t = getCopy(locale);
  const ts = t.settings;
  const monthNames = getMonthNames(locale);
  const bannerUploadRef = useRef(null);

  const [newCatName, setNewCatName] = useState('');
  const [newCatSwatchIdx, setNewCatSwatchIdx] = useState(0);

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
        // Compress gracefully to max 1100px wide JPEG so localStorage stays lean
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
    onAddCategory({
      label: cleaned,
      ...swatch,
    });
    setNewCatName('');
  };

  const hasCustomMonthBanner = Boolean(customBanners[String(activeMonthIndex)]);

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
            {/* Header */}
            <div className="flex items-center justify-between bg-[#0B1E42] px-6 py-4 text-[#F6F4EC]">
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

            <div className="p-5 sm:p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              {/* 1. Profile, Language (ES/EN) & Week Start */}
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
                          locale === 'es'
                            ? 'bg-[#0B1E42] text-[#E5A93C] shadow-sm'
                            : 'text-ink-muted hover:text-[#0B1E42]'
                        }`}
                      >
                        Español
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeLocale('en')}
                        className={`rounded-lg py-1.5 font-display text-[11px] font-bold transition ${
                          locale === 'en'
                            ? 'bg-[#0B1E42] text-[#E5A93C] shadow-sm'
                            : 'text-ink-muted hover:text-[#0B1E42]'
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
                          weekStartsOn === 'mon'
                            ? 'bg-[#0B1E42] text-white shadow-sm'
                            : 'text-ink-muted hover:text-[#0B1E42]'
                        }`}
                      >
                        {ts.monday}
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeWeekStart('sun')}
                        className={`rounded-lg py-1.5 font-display text-[11px] font-bold transition ${
                          weekStartsOn === 'sun'
                            ? 'bg-[#0B1E42] text-white shadow-sm'
                            : 'text-ink-muted hover:text-[#0B1E42]'
                        }`}
                      >
                        {ts.sunday}
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* 2. Editorial Visual Theme Presets */}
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
                          {locale === 'en' ? preset.labelEn : preset.labelEs}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2.5 Multi-Country Holidays, Semana Santa & Seasons */}
              {holidaySettings && onUpdateHolidaySettings && (
                <section className="space-y-3 pt-4 border-t border-black/[0.08]">
                  <div className="flex items-center gap-2">
                    <Flag className="h-4 w-4 text-[#1554D6]" />
                    <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                      {locale === 'en'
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
                          {c.flag} {locale === 'en' ? c.labelEn : c.labelEs}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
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
                      ✦ {locale === 'en' ? 'Cultural / Non-statutory' : 'No de ley y culturales'}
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
                      ✝ {locale === 'en' ? 'Holy Week & Ash Wed' : 'Semana Santa y Miércoles de Ceniza'}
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
                      🌿 {locale === 'en' ? 'Seasons' : 'Estaciones del año'}
                    </button>

                    <div className="inline-flex rounded-xl border border-black/10 bg-[#FAF9F4] p-0.5 ml-auto">
                      <button
                        type="button"
                        onClick={() => onUpdateHolidaySettings({ hemisphere: 'north' })}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          holidaySettings.hemisphere !== 'south'
                            ? 'bg-[#0B1E42] text-white'
                            : 'text-ink-muted'
                        }`}
                      >
                        {locale === 'en' ? 'North' : 'Norte'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateHolidaySettings({ hemisphere: 'south' })}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          holidaySettings.hemisphere === 'south'
                            ? 'bg-[#0B1E42] text-white'
                            : 'text-ink-muted'
                        }`}
                      >
                        {locale === 'en' ? 'South' : 'Sur'}
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* 3. Monthly Calendar Header Artwork */}
              <section className="space-y-3 pt-4 border-t border-black/[0.08]">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-[#1554D6]" />
                  <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                    {ts.bannerTitle} ({monthNames[activeMonthIndex]})
                  </h3>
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

              {/* 4. Custom Categories & Calendar Layers */}
              <section className="space-y-3 pt-4 border-t border-black/[0.08]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#1554D6]" />
                    <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                      {ts.categoriesTitle} & {ts.layersTitle}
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
                          <span>{locale === 'en' ? cat.labelEn : cat.labelEs}</span>
                        </button>
                        {categories.length > 2 && (
                          <button
                            type="button"
                            onClick={() => onDeleteCategory(cat.id)}
                            className="ml-0.5 text-ink-subtle hover:text-red-600"
                            aria-label={`Eliminar ${cat.labelEs}`}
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

              {/* 5. Motion Intensity */}
              <section className="space-y-2.5 pt-4 border-t border-black/[0.08]">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#E5A93C]" />
                  <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                    {ts.motionTitle}
                  </h3>
                </div>
                <p className="text-xs text-ink-muted">{ts.motionNote}</p>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {MOTION_INTENSITIES.map((option) => {
                    const selected = motionIntensity === option.id;
                    const label =
                      locale === 'en'
                        ? option.id === 'soft'
                          ? 'Soft Editorial'
                          : option.id === 'tactile'
                            ? 'Full Tactile'
                            : 'Reduced'
                        : option.label;
                    return (
                      <button
                        key={option.id}
                        id={`motion-intensity-${option.id}`}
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

              {/* 6. Backup, .ics & Cloud Readiness */}
              <section className="space-y-3 pt-4 border-t border-black/[0.08]">
                <div className="flex items-center gap-2">
                  <Cloud className="h-4 w-4 text-[#0B1E42]" />
                  <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                    {ts.backupTitle}
                  </h3>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={onExportIcs}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1554D6] px-3 py-2.5 font-display text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#1044B2] transition"
                  >
                    <CalendarCheck className="h-3.5 w-3.5" />
                    {ts.exportIcs}
                  </button>
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1E42] px-3 py-2.5 font-display text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#1554D6] transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {ts.exportJson}
                  </button>
                  <button
                    type="button"
                    onClick={onTriggerImport}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-black/15 bg-white px-3 py-2.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#0B1E42] hover:border-[#1554D6] transition"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {ts.importJson}
                  </button>
                  <button
                    type="button"
                    onClick={onResetDemo}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2.5 font-display text-[10px] font-bold uppercase tracking-wider text-ink-muted hover:border-[#E5A93C] hover:text-[#9A6810] transition"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {ts.reset}
                  </button>
                </div>

                {storageNotice && (
                  <p className="text-xs font-medium text-[#1554D6]">✦ {storageNotice}</p>
                )}

                <div className="rounded-xl border border-black/[0.08] bg-[#F6F4EC] px-3.5 py-2.5 text-[11px] text-ink-muted leading-relaxed">
                  {ts.cloudNote}
                </div>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
