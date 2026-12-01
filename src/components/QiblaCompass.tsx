import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass,
  Crosshair,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  ShieldAlert,
} from 'lucide-react';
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
  onUpdatePreferences?: (patch: Partial<UserPreferences>) => void;
}

type SensorStatus =
  | 'idle'
  | 'listening'
  | 'active_true'
  | 'relative_only'
  | 'unavailable';

function getCardinalLabel(bearing: number, isBn: boolean): string {
  const dirsEn = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const dirsBn = [
    'উত্তর',
    'উত্তর-উত্তর-পূর্ব',
    'উত্তর-পূর্ব',
    'পূর্ব-উত্তর-পূর্ব',
    'পূর্ব',
    'পূর্ব-দক্ষিণ-পূর্ব',
    'দক্ষিণ-পূর্ব',
    'দক্ষিণ-দক্ষিণ-পূর্ব',
    'দক্ষিণ',
    'দক্ষিণ-দক্ষিণ-পশ্চিম',
    'দক্ষিণ-পশ্চিম',
    'পশ্চিম-দক্ষিণ-পশ্চিম',
    'পশ্চিম',
    'পশ্চিম-উত্তর-পশ্চিম',
    'উত্তর-পশ্চিম',
    'উত্তর-উত্তর-পশ্চিম',
  ];
  const idx = Math.round((((bearing % 360) + 360) % 360) / 22.5) % 16;
  return isBn ? dirsBn[idx] : dirsEn[idx];
}

function getScreenOrientationAngle(): number {
  if (typeof window === 'undefined') return 0;
  if (window.screen?.orientation && typeof window.screen.orientation.angle === 'number') {
    return window.screen.orientation.angle;
  }
  const legacyOrientation = (window as Window & { orientation?: number }).orientation;
  return typeof legacyOrientation === 'number' ? legacyOrientation : 0;
}

function normalizeAngle(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function unwrapAngle(previousContinuous: number, nextTargetDeg: number): number {
  const currentMod = normalizeAngle(previousContinuous);
  let delta = normalizeAngle(nextTargetDeg) - currentMod;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return previousContinuous + delta;
}

export function QiblaCompass({ preferences, onUpdatePreferences }: QiblaCompassProps) {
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
  const cardinalLabel = getCardinalLabel(qiblaBearing, isBn);

  const [heading, setHeading] = useState<number>(0);
  const [continuousHeading, setContinuousHeading] = useState<number>(0);
  const [sensorActive, setSensorActive] = useState(false);
  const [sensorStatus, setSensorStatus] = useState<SensorStatus>('idle');
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  // Circular exponential smoothing refs to stabilize magnetometer readings without 0/360 jump
  const smoothSinRef = useRef<number | null>(null);
  const smoothCosRef = useRef<number | null>(null);
  const hasTrueNorthEventRef = useRef<boolean>(false);
  const wasAlignedRef = useRef<boolean>(false);

  const applyHeadingSample = useCallback((rawDeg: number, smooth = true) => {
    const normalized = normalizeAngle(rawDeg);
    let finalDeg = normalized;

    if (smooth) {
      const rad = (normalized * Math.PI) / 180;
      const alpha = 0.22;
      if (smoothSinRef.current === null || smoothCosRef.current === null) {
        smoothSinRef.current = Math.sin(rad);
        smoothCosRef.current = Math.cos(rad);
      } else {
        smoothSinRef.current = smoothSinRef.current * (1 - alpha) + Math.sin(rad) * alpha;
        smoothCosRef.current = smoothCosRef.current * (1 - alpha) + Math.cos(rad) * alpha;
      }
      finalDeg = normalizeAngle(
        (Math.atan2(smoothSinRef.current, smoothCosRef.current) * 180) / Math.PI
      );
    } else {
      smoothSinRef.current = null;
      smoothCosRef.current = null;
    }

    const rounded = Math.round(finalDeg) % 360;
    setHeading(rounded);
    setContinuousHeading((prev) => unwrapAngle(prev, finalDeg));
  }, []);

  // Auto-start true-north compass on Android browsers (which don't require iOS gesture permission)
  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
    const DeviceOrientationAny = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DeviceOrientationAny?.requestPermission !== 'function') {
      setSensorActive(true);
    }
  }, []);

  useEffect(() => {
    if (!sensorActive) {
      setSensorStatus('idle');
      hasTrueNorthEventRef.current = false;
      return;
    }

    setSensorStatus('listening');
    hasTrueNorthEventRef.current = false;
    smoothSinRef.current = null;
    smoothCosRef.current = null;

    let sawAnyOrientationEvent = false;
    let sawOnlyRelativeEvent = false;

    const handleAbsoluteOrientation = (event: DeviceOrientationEvent) => {
      sawAnyOrientationEvent = true;
      if (typeof event.alpha !== 'number' || Number.isNaN(event.alpha)) return;

      // On Android Chrome, deviceorientationabsolute gives alpha counter-clockwise from magnetic/true North.
      // Compass heading clockwise from North = (360 - alpha + screenOrientationAngle) mod 360.
      const screenAngle = getScreenOrientationAngle();
      const compassHeading = normalizeAngle(360 - event.alpha + screenAngle);
      hasTrueNorthEventRef.current = true;
      setSensorStatus('active_true');
      applyHeadingSample(compassHeading, true);
    };

    const handleStandardOrientation = (event: DeviceOrientationEvent) => {
      sawAnyOrientationEvent = true;
      // If we already receive deviceorientationabsolute events on Android, ignore relative standard events
      if (hasTrueNorthEventRef.current) return;

      const webkitHeading = (
        event as DeviceOrientationEvent & { webkitCompassHeading?: number }
      ).webkitCompassHeading;

      // iOS Safari provides true magnetic north in webkitCompassHeading
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        hasTrueNorthEventRef.current = true;
        setSensorStatus('active_true');
        applyHeadingSample(webkitHeading, true);
        return;
      }

      // Some Android/Chromium builds emit absolute=true on standard deviceorientation
      if (event.absolute === true && typeof event.alpha === 'number' && !Number.isNaN(event.alpha)) {
        const screenAngle = getScreenOrientationAngle();
        const compassHeading = normalizeAngle(360 - event.alpha + screenAngle);
        hasTrueNorthEventRef.current = true;
        setSensorStatus('active_true');
        applyHeadingSample(compassHeading, true);
        return;
      }

      // Relative-only event (alpha=0 is arbitrary start direction, NOT North!) -> do NOT mislead user
      if (typeof event.alpha === 'number' && !Number.isNaN(event.alpha)) {
        sawOnlyRelativeEvent = true;
        setSensorStatus('relative_only');
      }
    };

    window.addEventListener(
      'deviceorientationabsolute' as keyof WindowEventMap,
      handleAbsoluteOrientation as EventListener,
      true
    );
    window.addEventListener('deviceorientation', handleStandardOrientation, true);

    const fallbackTimer = window.setTimeout(() => {
      if (!hasTrueNorthEventRef.current) {
        if (sawOnlyRelativeEvent) {
          setSensorStatus('relative_only');
        } else if (!sawAnyOrientationEvent) {
          setSensorStatus('unavailable');
          setSensorActive(false);
        }
      }
    }, 2500);

    return () => {
      window.clearTimeout(fallbackTimer);
      window.removeEventListener(
        'deviceorientationabsolute' as keyof WindowEventMap,
        handleAbsoluteOrientation as EventListener,
        true
      );
      window.removeEventListener('deviceorientation', handleStandardOrientation, true);
    };
  }, [applyHeadingSample, sensorActive]);

  const handleEnableSensor = async () => {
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
        // Fall through to unavailable state
      }
      setSensorStatus('unavailable');
      return;
    }

    if ('DeviceOrientationEvent' in window) {
      setSensorActive(true);
    } else {
      setSensorStatus('unavailable');
    }
  };

  const handleDetectGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsNotice(
        isBn
          ? 'এই ব্রাউজারে GPS লোকেশন সাপোর্ট করে না।'
          : 'GPS geolocation is not supported on this browser.'
      );
      return;
    }
    setLocatingGps(true);
    setGpsNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const detectedLat = Number(pos.coords.latitude.toFixed(4));
        const detectedLng = Number(pos.coords.longitude.toFixed(4));
        const tzOffsetHours = Number((-new Date().getTimezoneOffset() / 60).toFixed(2));
        onUpdatePreferences?.({
          customLocation: {
            name: isBn
              ? `জিপিএস অবস্থান (${toBengaliDigits(detectedLat.toFixed(2))}°, ${toBengaliDigits(detectedLng.toFixed(2))}°)`
              : `GPS (${detectedLat.toFixed(2)}°, ${detectedLng.toFixed(2)}°)`,
            lat: detectedLat,
            lng: detectedLng,
            utcOffsetHours: tzOffsetHours,
          },
        });
        setLocatingGps(false);
        setGpsNotice(
          isBn
            ? 'আপনার সঠিক GPS লোকেশন অনুযায়ী কিবলা কোণ আপডেট হয়েছে।'
            : 'Qibla bearing updated to your exact GPS coordinates.'
        );
      },
      () => {
        setLocatingGps(false);
        setGpsNotice(
          isBn
            ? 'GPS অনুমতি পাওয়া যায়নি। ফোনের Location চালু করে আবার চেষ্টা করুন।'
            : 'Location permission denied. Enable GPS/Location and try again.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const diff = angularDifferenceDeg(heading, qiblaBearing);
  const isAligned = diff <= 4;

  // Gentle haptic tick when locking onto Qibla with live sensor
  useEffect(() => {
    if (sensorStatus === 'active_true' && isAligned && !wasAlignedRef.current) {
      if (preferences.hapticFeedback && typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(25);
      }
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned, preferences.hapticFeedback, sensorStatus]);

  // Shortest signed turn direction
  const signedDelta = ((qiblaBearing - heading + 540) % 360) - 180;
  const guidanceText = isAligned
    ? t.qibla.aligned
    : signedDelta > 0
      ? t.qibla.turnRight
      : t.qibla.turnLeft;

  const dialRotation = -continuousHeading;
  const qiblaPointerRotation = qiblaBearing - continuousHeading;

  const fmtNum = (val: number | string) => (isBn ? toBengaliDigits(val) : String(val));

  return (
    <div className="space-y-6" data-testid="qibla-compass">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.qibla.title}</h1>
          <p className="mt-1 text-sm text-[var(--d360-text-secondary)]">{t.qibla.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--d360-text-secondary)]">
            <MapPin className="h-3.5 w-3.5 text-[var(--d360-gold)]" />
            <span>{locationName}</span>
          </div>
          {onUpdatePreferences && (
            <button
              type="button"
              onClick={handleDetectGps}
              disabled={locatingGps}
              data-testid="qibla-gps-btn"
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--d360-border)] bg-[var(--d360-surface)] px-3 text-xs font-semibold text-[var(--d360-emerald)] hover:border-[var(--d360-emerald)] transition-colors disabled:opacity-60"
            >
              {locatingGps ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Crosshair className="h-3.5 w-3.5" />
              )}
              <span>{isBn ? 'সঠিক GPS নিন' : 'Use My GPS'}</span>
            </button>
          )}
        </div>
      </div>

      {gpsNotice && (
        <p className="text-xs text-[var(--d360-emerald)] font-medium">{gpsNotice}</p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Precision SVG Compass Card */}
        <div className="lg:col-span-7 d360-card rounded-3xl p-6 sm:p-8 flex flex-col items-center space-y-6">
          {/* Status Readout */}
          <div className="flex flex-col items-center gap-1 text-center">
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
            {sensorStatus === 'active_true' && (
              <p className="text-[11px] font-medium text-[var(--d360-emerald)]">
                {isBn
                  ? 'লাইভ ট্রু-নর্থ কম্পাস সক্রিয় · ফোনটি সমতল রাখুন'
                  : 'Live True-North Compass Active · Hold phone flat'}
              </p>
            )}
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
                  transition: 'transform 120ms linear',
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
                  transition: 'transform 120ms linear',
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

          {/* Calibration / Sensor Notice */}
          {sensorStatus === 'relative_only' && (
            <div className="w-full max-w-sm rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-[var(--d360-text)] flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <p className="leading-relaxed">
                {isBn
                  ? `আপনার ফোনের ম্যাগনেটিক কম্পাস সেন্সর সঠিক উত্তর (True North) দিচ্ছে না। ফোনটি ৮ (∞) আকৃতিতে ঘুরিয়ে ক্যালিব্রেট করুন, অথবা নিচের সঠিক কোণ (${fmtNum(qiblaBearing)}° ${cardinalLabel}) দেখে দিক নির্ণয় করুন।`
                  : `Your device sensor is reporting relative orientation instead of True North. Move your phone in a figure-8 (∞) to calibrate, or use the exact bearing (${qiblaBearing}° ${cardinalLabel}) below.`}
              </p>
            </div>
          )}

          {sensorStatus === 'unavailable' && (
            <p className="text-center text-xs text-[var(--d360-text-muted)] max-w-sm">
              {t.qibla.sensorUnavailable}
            </p>
          )}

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
                  applyHeadingSample(Number(e.target.value), false);
                }}
                className="w-full accent-[var(--d360-emerald)]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSensorActive(false);
                  applyHeadingSample(Math.round(qiblaBearing), false);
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
                <span>
                  {sensorStatus === 'active_true' ? t.qibla.sensorActive : t.qibla.enableSensor}
                </span>
              </button>
            </div>

            <p className="text-center text-[11px] text-[var(--d360-text-muted)]">
              {isBn
                ? 'টিপস: নির্ভুল কিবলার জন্য ফোনটি সমতল ধরে ∞ (৮) আকৃতিতে কয়েকবার ঘোরান এবং চুম্বক বা লোহা থেকে দূরে রাখুন।'
                : 'Tip: Hold your phone flat, move it in a figure-8 (∞) to calibrate, and keep away from metal or magnetic cases.'}
            </p>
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
                {cardinalLabel} ·{' '}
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
