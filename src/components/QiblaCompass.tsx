import { useEffect, useState } from 'react';
import { Compass, LocateFixed, MapPin, Navigation } from 'lucide-react';
import { CITY_PRESETS, getText } from '../data/i18n';
import type { UserPreferences } from '../types';
import {
  angularDifferenceDeg,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  toBengaliDigits,
} from '../utils/islamicMath';

interface QiblaCompassProps {
  preferences: UserPreferences;
}

export function QiblaCompass({ preferences }: QiblaCompassProps) {
  const lang = preferences.language;
  const isBn = lang === 'bn';
  const t = getText(lang);

  const city = CITY_PRESETS.find((c) => c.id === preferences.cityId) ?? CITY_PRESETS[0];
  const lat = preferences.customLocation ? preferences.customLocation.lat : city.lat;
  const lng = preferences.customLocation ? preferences.customLocation.lng : city.lng;
  const locationName = preferences.customLocation
    ? preferences.customLocation.name
    : isBn
      ? `${city.nameBn}, ${city.countryBn}`
      : `${city.nameEn}, ${city.countryEn}`;

  const qiblaBearing = calculateQiblaBearing(lat, lng);
  const distanceKm = calculateDistanceToKaabaKm(lat, lng);

  // Start heading slightly offset so user can experience alignment or click "Snap to Qibla"
  const [heading, setHeading] = useState<number>(0);
  const [sensorActive, setSensorActive] = useState(false);
  const [sensorNotice, setSensorNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!sensorActive) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const webkitHeading = (event as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        setHeading(Math.round(webkitHeading));
      } else if (typeof event.alpha === 'number' && !Number.isNaN(event.alpha)) {
        setHeading(Math.round((360 - event.alpha) % 360));
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => window.removeEventListener('deviceorientation', handleOrientation, true);
  }, [sensorActive]);

  const handleEnableSensor = async () => {
    setSensorNotice(null);
    const DeviceOrientationAny = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DeviceOrientationAny?.requestPermission === 'function') {
      try {
        const perm = await DeviceOrientationAny.requestPermission();
        if (perm === 'granted') {
          setSensorActive(true);
          return;
        }
      } catch {
        // Fall through to notice
      }
      setSensorNotice(t.qibla.sensorUnavailable);
      return;
    }

    if ('DeviceOrientationEvent' in window) {
      setSensorActive(true);
      setSensorNotice(t.qibla.sensorUnavailable);
    } else {
      setSensorNotice(t.qibla.sensorUnavailable);
    }
  };

  const diff = angularDifferenceDeg(heading, qiblaBearing);
  const isAligned = diff <= 4;
  // Shortest signed turn direction
  const signedDelta = ((qiblaBearing - heading + 540) % 360) - 180;
  const guidanceText = isAligned
    ? t.qibla.aligned
    : signedDelta > 0
      ? t.qibla.turnRight
      : t.qibla.turnLeft;

  const dialRotation = -heading;
  const qiblaPointerRotation = qiblaBearing - heading;

  const fmtNum = (val: number | string) => (isBn ? toBengaliDigits(val) : String(val));

  return (
    <div className="space-y-6" data-testid="qibla-compass">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.qibla.title}</h1>
          <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">{t.qibla.subtitle}</p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--d360-text-secondary)]">
          <MapPin className="h-3.5 w-3.5 text-[var(--d360-gold)]" />
          <span>{locationName}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Precision SVG Compass Card */}
        <div className="lg:col-span-7 d360-card rounded-3xl p-6 sm:p-8 flex flex-col items-center space-y-6">
          {/* Status Readout */}
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Navigation
              className={`h-4 w-4 ${
                isAligned ? 'text-[var(--d360-emerald)]' : 'text-[var(--d360-gold)]'
              }`}
            />
            <span
              className={
                isAligned ? 'text-[var(--d360-emerald)]' : 'text-[var(--d360-text)]'
              }
              data-testid="qibla-guidance"
            >
              {guidanceText}
            </span>
          </div>

          {/* Interactive Precision Compass SVG */}
          <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
            {/* Fixed top reference notch */}
            <div
              className={`absolute -top-1 left-1/2 -translate-x-1/2 z-20 h-4 w-1 rounded-full transition-colors ${
                isAligned ? 'bg-[var(--d360-emerald)]' : 'bg-[var(--d360-gold)]'
              }`}
              aria-hidden="true"
            />

            <svg
              viewBox="0 0 320 320"
              className="w-full h-full"
              role="img"
              aria-label={`Qibla compass pointing ${qiblaBearing} degrees clockwise from North`}
            >
              {/* Outer architectural ring */}
              <circle
                cx="160"
                cy="160"
                r="146"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className={
                  isAligned
                    ? 'text-[var(--d360-emerald)] transition-colors duration-300'
                    : 'text-[var(--d360-border)] transition-colors duration-300'
                }
              />
              <circle
                cx="160"
                cy="160"
                r="128"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="2 6"
                className="text-[var(--d360-border)]"
              />

              {/* Rotating Degree Dial */}
              <g
                style={{
                  transform: `rotate(${dialRotation}deg)`,
                  transformOrigin: '160px 160px',
                  transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {Array.from({ length: 36 }).map((_, idx) => {
                  const deg = idx * 10;
                  const isMajor = deg % 90 === 0;
                  return (
                    <line
                      key={deg}
                      x1="160"
                      y1={isMajor ? 22 : 26}
                      x2="160"
                      y2={isMajor ? 36 : 33}
                      stroke="currentColor"
                      strokeWidth={isMajor ? 2 : 1}
                      className={
                        deg === 0
                          ? 'text-red-500 dark:text-red-400'
                          : 'text-[var(--d360-text-muted)]'
                      }
                      transform={`rotate(${deg} 160 160)`}
                    />
                  );
                })}

                <text
                  x="160"
                  y="54"
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${-dialRotation} 160 54)`}
                  className="fill-red-600 dark:fill-red-400 text-[13px] font-bold"
                >
                  N
                </text>
                <text
                  x="266"
                  y="160"
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${-dialRotation} 266 160)`}
                  className="fill-current text-[var(--d360-text-muted)] text-[12px] font-semibold"
                >
                  E
                </text>
                <text
                  x="160"
                  y="266"
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${-dialRotation} 160 266)`}
                  className="fill-current text-[var(--d360-text-muted)] text-[12px] font-semibold"
                >
                  S
                </text>
                <text
                  x="54"
                  y="160"
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${-dialRotation} 54 160)`}
                  className="fill-current text-[var(--d360-text-muted)] text-[12px] font-semibold"
                >
                  W
                </text>
              </g>

              {/* Qibla Direction Needle & Kaaba Marker */}
              <g
                style={{
                  transform: `rotate(${qiblaPointerRotation}deg)`,
                  transformOrigin: '160px 160px',
                  transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <line
                  x1="160"
                  y1="160"
                  x2="160"
                  y2="82"
                  stroke={isAligned ? '#10B981' : '#C89B3C'}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <polygon
                  points="160,64 169,86 160,80 151,86"
                  fill={isAligned ? '#10B981' : '#C89B3C'}
                />
                {/* Stylized Kaaba cube marker */}
                <rect
                  x="148"
                  y="148"
                  width="24"
                  height="24"
                  rx="4"
                  fill="#0B1915"
                  stroke="#E5C16F"
                  strokeWidth="2"
                />
                <line x1="149" y1="155" x2="171" y2="155" stroke="#E5C16F" strokeWidth="2" />
              </g>
            </svg>
          </div>

          {/* Interactive Dial Controls */}
          <div className="w-full max-w-sm space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--d360-text-secondary)]">
                <label htmlFor="qibla-heading-slider">{t.qibla.manualDial}</label>
                <span className="font-mono-tabular font-semibold text-[var(--d360-text)]">
                  {fmtNum(heading)}°
                </span>
              </div>
              <input
                id="qibla-heading-slider"
                type="range"
                min={0}
                max={359}
                value={heading}
                onChange={(e) => {
                  setSensorActive(false);
                  setHeading(Number(e.target.value));
                }}
                className="w-full accent-[var(--d360-emerald)]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSensorActive(false);
                  setHeading(Math.round(qiblaBearing));
                }}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#046A4E] hover:bg-[#035740] px-4 text-xs font-semibold text-white transition-colors"
              >
                <Compass className="h-4 w-4" />
                <span>{t.qibla.alignNow}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleEnableSensor()}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-4 text-xs font-semibold text-[var(--d360-text)] hover:border-[var(--d360-emerald)]/60 transition-colors"
              >
                <LocateFixed className="h-4 w-4 text-[var(--d360-gold)]" />
                <span>{sensorActive ? t.qibla.sensorActive : t.qibla.enableSensor}</span>
              </button>
            </div>

            {sensorNotice && (
              <p className="text-center text-xs text-[var(--d360-text-muted)]">{sensorNotice}</p>
            )}
          </div>
        </div>

        {/* Astronomical Metrics Side Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="d360-card rounded-3xl p-6 space-y-5">
            <div>
              <p className="text-xs font-medium text-[var(--d360-text-muted)]">
                {t.qibla.bearingLabel}
              </p>
              <p
                className="mt-1 font-mono-tabular text-3xl font-bold text-[var(--d360-emerald)]"
                data-testid="qibla-bearing-value"
              >
                {fmtNum(qiblaBearing)}°
              </p>
              <p className="mt-1 text-xs text-[var(--d360-text-secondary)]">
                {isBn ? 'উত্তর দিক থেকে ঘড়ির কাঁটার দিকে' : 'Clockwise from True North'}
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--d360-border-subtle)]">
              <p className="text-xs font-medium text-[var(--d360-text-muted)]">
                {t.qibla.distanceLabel}
              </p>
              <p className="mt-1 font-mono-tabular text-2xl font-bold text-[var(--d360-gold)]">
                {fmtNum(distanceKm.toLocaleString())} km
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--d360-border-subtle)] grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[var(--d360-text-muted)]">
                  {isBn ? 'আপনার স্থানাঙ্ক' : 'Your Coordinates'}
                </p>
                <p className="mt-1 font-mono-tabular font-medium">
                  {lat.toFixed(3)}°, {lng.toFixed(3)}°
                </p>
              </div>
              <div>
                <p className="text-[var(--d360-text-muted)]">
                  {isBn ? 'পবিত্র কাবা' : 'Al-Kaaba'}
                </p>
                <p className="mt-1 font-mono-tabular font-medium">21.422°, 39.826°</p>
              </div>
            </div>
          </div>

          <div className="d360-card rounded-2xl p-5 space-y-2">
            <p className="font-arabic text-xl text-right text-[var(--d360-gold)]">
              فَوَلِّ وَجْهَكَ شَطْرَ الْمَسْجِدِ الْحَرَامِ
            </p>
            <p className="text-xs leading-relaxed text-[var(--d360-text-secondary)]">
              {isBn
                ? '“সুতরাং আপনার মুখ মসজিদুল হারামের দিকে ফেরান।” — সূরা আল-বাকারা ২:১৪৪'
                : '“So turn your face toward al-Masjid al-Haram.” — Surah Al-Baqarah 2:144'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
