// External API integration: Open-Meteo Weather & Air Quality Proxy + Venue Geolocation / OSM Nominatim
// - Completely free, requires NO API keys
// - Server-side TTL caching + AbortController timeout + Graceful Degradation (never crashes core match APIs)

export const VENUE_PRESETS = [
  {
    keywords: ['전북대 대운동장', '대운동장 인조잔디', '전북대학교 대운동장'],
    name: '전북대 대운동장 인조잔디 A구장',
    address: '전북특별자치도 전주시 덕진구 백제대로 567 전북대학교 대운동장',
    lat: 35.8468,
    lng: 127.1294,
    indoor: false,
  },
  {
    keywords: ['덕진 풋살파크', '덕진공원 실내 풋살'],
    name: '덕진 풋살파크 실내 구장',
    address: '전북특별자치도 전주시 덕진구 권삼득로 덕진 풋살파크',
    lat: 35.8492,
    lng: 127.1205,
    indoor: true,
  },
  {
    keywords: ['전북대 체육관', '야외 농구코트'],
    name: '전북대 체육관 야외 농구코트',
    address: '전북특별자치도 전주시 덕진구 백제대로 567 전북대학교 체육관',
    lat: 35.8453,
    lng: 127.1277,
    indoor: false,
  },
  {
    keywords: ['덕진 실내 배드민턴', '배드민턴장'],
    name: '덕진 실내 배드민턴장',
    address: '전북특별자치도 전주시 덕진구 덕진동1가 실내 배드민턴장',
    lat: 35.8485,
    lng: 127.1218,
    indoor: true,
  },
  {
    keywords: ['혁신도시 풋살아레나', '혁신도시 풋살'],
    name: '전주 혁신도시 풋살아레나',
    address: '전북특별자치도 전주시 덕진구 장동 혁신도시 풋살아레나',
    lat: 35.8384,
    lng: 127.0642,
    indoor: false,
  },
  {
    keywords: ['전주 월드컵경기장', '월드컵 보조경기장'],
    name: '전주 월드컵경기장 보조구장',
    address: '전북특별자치도 전주시 덕진구 기린대로 1055 전주월드컵경기장',
    lat: 35.8682,
    lng: 127.0645,
    indoor: false,
  },
  {
    keywords: ['전북대', '덕진', '전주'],
    name: '전주시 덕진구 (전북대 인근)',
    address: '전북특별자치도 전주시 덕진구 백제대로 567',
    lat: 35.8468,
    lng: 127.1294,
    indoor: false,
  },
  {
    keywords: ['서울', '강남', '잠실', '마포', '용산'],
    name: '서울특별시',
    address: '서울특별시 중심 구장 권역',
    lat: 37.5172,
    lng: 127.0473,
    indoor: false,
  },
  {
    keywords: ['수원'],
    name: '수원시',
    address: '경기도 수원시',
    lat: 37.2636,
    lng: 127.0286,
    indoor: false,
  },
  {
    keywords: ['대전'],
    name: '대전광역시',
    address: '대전광역시',
    lat: 36.3504,
    lng: 127.3845,
    indoor: false,
  },
  {
    keywords: ['광주'],
    name: '광주광역시',
    address: '광주광역시',
    lat: 35.1595,
    lng: 126.8526,
    indoor: false,
  },
  {
    keywords: ['부산'],
    name: '부산광역시',
    address: '부산광역시',
    lat: 35.1796,
    lng: 129.0756,
    indoor: false,
  },
  {
    keywords: ['대구'],
    name: '대구광역시',
    address: '대구광역시',
    lat: 35.8714,
    lng: 128.6014,
    indoor: false,
  },
  {
    keywords: ['인천'],
    name: '인천광역시',
    address: '인천광역시',
    lat: 37.4563,
    lng: 126.7052,
    indoor: false,
  },
];

export function detectIndoorVenue(locationText, presetIndoor = false) {
  const text = String(locationText || '');
  if (/실내/.test(text)) return true;
  if (/야외|인조잔디|대운동장|노천/.test(text)) return false;
  if (/배드민턴장|실내체육관|돔/.test(text)) return true;
  return Boolean(presetIndoor);
}

export function resolveVenueLocation(locationText) {
  const raw = String(locationText || '').trim();
  const normalized = raw.toLowerCase();

  let matched = null;
  for (const preset of VENUE_PRESETS) {
    if (preset.keywords.some((kw) => normalized.includes(kw.toLowerCase()))) {
      matched = preset;
      break;
    }
  }

  const lat = matched ? matched.lat : 35.8468;
  const lng = matched ? matched.lng : 127.1294;
  const indoor = detectIndoorVenue(raw, matched ? matched.indoor : false);
  const address = matched ? matched.address : '전북특별자치도 전주시 덕진구 (기본 구장 좌표)';
  const label = raw || (matched ? matched.name : '구장 위치');

  return {
    name: label,
    lat,
    lng,
    indoor,
    address,
    matchedPreset: Boolean(matched),
    kakaoMapUrl: `https://map.kakao.com/link/map/${encodeURIComponent(label)},${lat},${lng}`,
    naverMapUrl: `https://map.naver.com/p/search/${encodeURIComponent(label)}`,
    osmUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
  };
}

export function describeWmoCode(code) {
  const c = Number(code);
  if (c === 0) return { label: '맑음', icon: '☀️', rainy: false };
  if (c === 1) return { label: '대체로 맑음', icon: '🌤️', rainy: false };
  if (c === 2) return { label: '구름 조금', icon: '⛅', rainy: false };
  if (c === 3) return { label: '흐림', icon: '☁️', rainy: false };
  if (c === 45 || c === 48) return { label: '안개', icon: '🌫️', rainy: false };
  if (c >= 51 && c <= 57) return { label: '이슬비', icon: '🌦️', rainy: true };
  if (c >= 61 && c <= 67) return { label: '비', icon: '🌧️', rainy: true };
  if (c >= 71 && c <= 77) return { label: '눈', icon: '❄️', rainy: true };
  if (c >= 80 && c <= 82) return { label: '소나기', icon: '🌦️', rainy: true };
  if (c === 85 || c === 86) return { label: '눈소나기', icon: '🌨️', rainy: true };
  if (c >= 95) return { label: '천둥번개', icon: '⛈️', rainy: true };
  return { label: '기상 정보', icon: '🌤️', rainy: false };
}

export function classifyPm25(pm25) {
  if (pm25 == null || !Number.isFinite(Number(pm25))) return null;
  const v = Number(pm25);
  if (v <= 15) return { grade: '좋음', level: 'good', value: Math.round(v) };
  if (v <= 35) return { grade: '보통', level: 'normal', value: Math.round(v) };
  if (v <= 75) return { grade: '나쁨', level: 'warn', value: Math.round(v) };
  return { grade: '매우 나쁨', level: 'danger', value: Math.round(v) };
}

export function buildPlayAdvisory({ indoor, tempC, rainProb, rainyCode, pm25 }) {
  if (indoor) {
    return {
      level: 'safe',
      badge: '실내 구장 · 우천 무관',
      message: '실내 구장에서 진행되어 비·눈·바람에 관계없이 정상 진행됩니다.',
    };
  }
  if (rainyCode || (rainProb != null && rainProb >= 60)) {
    return {
      level: 'warn',
      badge: '우천 주의',
      message: '강수 가능성이 높습니다. 미끄럼 방지 풋살화와 호스트 공지를 미리 확인하세요.',
    };
  }
  if (pm25 != null && pm25 > 35) {
    return {
      level: 'warn',
      badge: '초미세먼지 주의',
      message: '야외 초미세먼지 농도가 다소 높습니다. 무리한 스프린트 시 컨디션에 유의하세요.',
    };
  }
  if (tempC != null && tempC <= 2) {
    return {
      level: 'caution',
      badge: '저온 · 방한 권장',
      message: '경기 시간대 기온이 낮습니다. 충분한 스트레칭과 보온용 겉옷을 챙기세요.',
    };
  }
  if (tempC != null && tempC >= 30) {
    return {
      level: 'caution',
      badge: '더위 주의 · 수분 보충',
      message: '높은 기온이 예상됩니다. 충분한 식수와 휴식 시간을 확보하세요.',
    };
  }
  return {
    level: 'good',
    badge: '경기하기 좋은 날씨',
    message: '야외 경기를 즐기기 무난한 기상 조건입니다.',
  };
}

async function fetchJsonWithTimeout(fetchImpl, url, timeoutMs, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', ...headers },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function createExternalApiClient(options = {}) {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const cacheTtlMs = options.cacheTtlMs ?? 30 * 60 * 1000; // 30 minutes
  const geoCacheTtlMs = options.geoCacheTtlMs ?? 60 * 60 * 1000; // 1 hour
  const timeoutMs = options.timeoutMs ?? 3500;
  const nowFn = options.nowFn ?? (() => new Date());

  const weatherCache = new Map();
  const forecastCache = new Map();
  const geoCache = new Map();

  return {
    resolveVenueLocation,

    clearCache() {
      weatherCache.clear();
      forecastCache.clear();
      geoCache.clear();
    },

    async getMatchWeather(match) {
      const venue = resolveVenueLocation(match.location);
      const startTimeStr = String(match.startTime || '');
      const dateMatch = startTimeStr.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/);
      if (!dateMatch) {
        return {
          source: 'fallback',
          cached: false,
          provider: 'Open-Meteo',
          venue,
          forecast: null,
          advisory: venue.indoor
            ? buildPlayAdvisory({ indoor: true })
            : {
                level: 'neutral',
                badge: '일시 정보 확인 필요',
                message: '경기 시작 시각 형식을 확인할 수 없어 날씨 예보를 생략했습니다.',
              },
        };
      }

      const [, dateStr, hourStr] = dateMatch;
      const targetIsoHour = `${dateStr}T${hourStr}:00`;
      const cacheKey = `${venue.lat.toFixed(3)},${venue.lng.toFixed(3)}|${targetIsoHour}|${venue.indoor ? '1' : '0'}`;

      const nowMs = nowFn().getTime();
      const cached = weatherCache.get(cacheKey);
      if (cached && cached.expiresAt > nowMs) {
        return { ...cached.data, cached: true };
      }

      // Check Open-Meteo 16-day forecast window (allow -2 days to +15 days from today)
      const targetDateMs = Date.parse(`${dateStr}T00:00:00Z`);
      const todayUtcStr = nowFn().toISOString().slice(0, 10);
      const todayDateMs = Date.parse(`${todayUtcStr}T00:00:00Z`);
      const diffDays = Math.round((targetDateMs - todayDateMs) / (24 * 60 * 60 * 1000));

      if (diffDays < -2 || diffDays > 15) {
        const result = {
          source: 'out_of_range',
          cached: false,
          provider: 'Open-Meteo',
          fetchedAt: new Date(nowMs).toISOString(),
          venue,
          forecast: null,
          advisory: venue.indoor
            ? buildPlayAdvisory({ indoor: true })
            : {
                level: 'neutral',
                badge: diffDays > 15 ? '예보 제공 전 (D-15 이내 제공)' : '지난 경기',
                message:
                  diffDays > 15
                    ? 'Open-Meteo 단기·중기 예보는 경기 15일 전부터 시간대별로 자동 표시됩니다.'
                    : '이미 종료된 일자의 경기입니다.',
              },
        };
        return result;
      }

      const weatherUrl =
        `https://api.open-meteo.com/v1/forecast` +
        `?latitude=${venue.lat}&longitude=${venue.lng}` +
        `&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m` +
        `&timezone=Asia%2FSeoul&start_date=${dateStr}&end_date=${dateStr}`;

      const airUrl =
        `https://air-quality-api.open-meteo.com/v1/air-quality` +
        `?latitude=${venue.lat}&longitude=${venue.lng}` +
        `&hourly=pm2_5&timezone=Asia%2FSeoul&start_date=${dateStr}&end_date=${dateStr}`;

      try {
        if (typeof fetchImpl !== 'function') {
          throw new Error('fetch is not available');
        }
        const [weatherRes, airRes] = await Promise.allSettled([
          fetchJsonWithTimeout(fetchImpl, weatherUrl, timeoutMs),
          diffDays <= 4 ? fetchJsonWithTimeout(fetchImpl, airUrl, timeoutMs) : Promise.resolve(null),
        ]);

        if (weatherRes.status !== 'fulfilled' || !weatherRes.value?.hourly?.time?.length) {
          throw weatherRes.reason || new Error('Invalid weather payload');
        }

        const hourly = weatherRes.value.hourly;
        let idx = hourly.time.indexOf(targetIsoHour);
        if (idx === -1) {
          const targetHourNum = Number(hourStr);
          idx = Math.min(Math.max(targetHourNum, 0), hourly.time.length - 1);
        }

        const tempC = hourly.temperature_2m?.[idx] != null ? Math.round(Number(hourly.temperature_2m[idx]) * 10) / 10 : null;
        const apparentTempC =
          hourly.apparent_temperature?.[idx] != null ? Math.round(Number(hourly.apparent_temperature[idx]) * 10) / 10 : null;
        const rainProb =
          hourly.precipitation_probability?.[idx] != null ? Math.round(Number(hourly.precipitation_probability[idx])) : null;
        const precipitationMm =
          hourly.precipitation?.[idx] != null ? Math.round(Number(hourly.precipitation[idx]) * 10) / 10 : 0;
        const windKmh =
          hourly.wind_speed_10m?.[idx] != null ? Math.round(Number(hourly.wind_speed_10m[idx]) * 10) / 10 : null;
        const weatherCode = hourly.weather_code?.[idx] != null ? Number(hourly.weather_code[idx]) : 0;
        const wmo = describeWmoCode(weatherCode);

        let pm25 = null;
        if (airRes.status === 'fulfilled' && airRes.value?.hourly?.time?.length) {
          const aIdx = airRes.value.hourly.time.indexOf(targetIsoHour);
          const rawPm = aIdx >= 0 ? airRes.value.hourly.pm2_5?.[aIdx] : null;
          if (rawPm != null && Number.isFinite(Number(rawPm))) {
            pm25 = Math.round(Number(rawPm));
          }
        }
        const dust = classifyPm25(pm25);

        const advisory = buildPlayAdvisory({
          indoor: venue.indoor,
          tempC,
          rainProb,
          rainyCode: wmo.rainy,
          pm25,
        });

        const result = {
          source: 'open-meteo',
          cached: false,
          provider: 'Open-Meteo',
          fetchedAt: new Date(nowMs).toISOString(),
          venue,
          forecast: {
            targetTime: targetIsoHour,
            tempC,
            apparentTempC,
            rainProb,
            precipitationMm,
            windKmh,
            weatherCode,
            condition: wmo.label,
            icon: wmo.icon,
            pm25,
            dust,
          },
          advisory,
        };

        weatherCache.set(cacheKey, { data: result, expiresAt: nowMs + cacheTtlMs });
        return result;
      } catch (err) {
        return {
          source: 'fallback',
          cached: false,
          provider: 'Open-Meteo (Fallback)',
          fetchedAt: new Date(nowMs).toISOString(),
          venue,
          forecast: null,
          advisory: venue.indoor
            ? buildPlayAdvisory({ indoor: true })
            : {
                level: 'neutral',
                badge: '실시간 기상 일시 지연',
                message: '외부 기상 API 응답이 지연되고 있습니다. 경기 진행과 신청 기능은 정상 이용 가능합니다.',
              },
          errorReason: err?.name === 'AbortError' ? 'TIMEOUT' : String(err?.message || 'NETWORK_ERROR'),
        };
      }
    },

    async searchVenues(query) {
      const q = String(query || '').trim();
      const localMatches = VENUE_PRESETS.filter((p) => {
        if (!q) return p.keywords[0].includes('전북대') || p.keywords[0].includes('덕진') || p.keywords[0].includes('혁신도시') || p.keywords[0].includes('전주 월드컵');
        const lq = q.toLowerCase();
        return (
          p.name.toLowerCase().includes(lq) ||
          p.address.toLowerCase().includes(lq) ||
          p.keywords.some((k) => k.toLowerCase().includes(lq))
        );
      })
        .slice(0, 6)
        .map((p) => ({
          name: p.name,
          address: p.address,
          lat: p.lat,
          lng: p.lng,
          indoor: p.indoor,
          source: 'preset',
        }));

      if (q.length < 2 || localMatches.length >= 4 || typeof fetchImpl !== 'function') {
        return { source: 'preset', results: localMatches };
      }

      const nowMs = nowFn().getTime();
      const cached = geoCache.get(q.toLowerCase());
      if (cached && cached.expiresAt > nowMs) {
        return { ...cached.data, cached: true };
      }

      try {
        const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=kr&limit=5&q=${encodeURIComponent(q)}`;
        const rows = await fetchJsonWithTimeout(fetchImpl, nomUrl, timeoutMs, {
          'User-Agent': 'MatchU-CampusSports/2.4 (WebServiceDesign)',
          'Accept-Language': 'ko,en',
        });

        const remoteResults = Array.isArray(rows)
          ? rows.map((r) => ({
              name: r.name || String(r.display_name || '').split(',')[0].trim(),
              address: r.display_name || '',
              lat: Math.round(Number(r.lat) * 10000) / 10000,
              lng: Math.round(Number(r.lon) * 10000) / 10000,
              indoor: detectIndoorVenue(r.display_name || r.name || ''),
              source: 'nominatim',
            }))
          : [];

        const merged = [...localMatches];
        for (const item of remoteResults) {
          if (!merged.some((m) => m.name === item.name)) {
            merged.push(item);
          }
        }
        const data = { source: remoteResults.length > 0 ? 'nominatim' : 'preset', results: merged.slice(0, 6) };
        geoCache.set(q.toLowerCase(), { data, expiresAt: nowMs + geoCacheTtlMs });
        return { ...data, cached: false };
      } catch {
        return { source: 'preset-fallback', results: localMatches };
      }
    },

    async getRegionalForecast({ lat = 35.8468, lng = 127.1294, region = '전주 · 전북대' } = {}) {
      const cacheKey = `${Number(lat).toFixed(3)},${Number(lng).toFixed(3)}`;
      const nowMs = nowFn().getTime();
      const cached = forecastCache.get(cacheKey);
      if (cached && cached.expiresAt > nowMs) {
        return { ...cached.data, cached: true };
      }

      const forecastUrl =
        `https://api.open-meteo.com/v1/forecast` +
        `?latitude=${lat}&longitude=${lng}` +
        `&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
        `&forecast_days=16&timezone=Asia%2FSeoul`;

      const airUrl =
        `https://air-quality-api.open-meteo.com/v1/air-quality` +
        `?latitude=${lat}&longitude=${lng}` +
        `&current=pm2_5&timezone=Asia%2FSeoul`;

      try {
        if (typeof fetchImpl !== 'function') {
          throw new Error('fetch is not available');
        }
        const [fcRes, airRes] = await Promise.allSettled([
          fetchJsonWithTimeout(fetchImpl, forecastUrl, timeoutMs),
          fetchJsonWithTimeout(fetchImpl, airUrl, timeoutMs),
        ]);

        if (fcRes.status !== 'fulfilled' || !fcRes.value?.daily?.time?.length) {
          throw fcRes.reason || new Error('Invalid forecast payload');
        }

        const rawCurrent = fcRes.value.current || {};
        const curCode = rawCurrent.weather_code != null ? Number(rawCurrent.weather_code) : 0;
        const curWmo = describeWmoCode(curCode);
        const curTemp = rawCurrent.temperature_2m != null ? Math.round(Number(rawCurrent.temperature_2m) * 10) / 10 : null;
        const curApparent =
          rawCurrent.apparent_temperature != null ? Math.round(Number(rawCurrent.apparent_temperature) * 10) / 10 : null;
        const curWind = rawCurrent.wind_speed_10m != null ? Math.round(Number(rawCurrent.wind_speed_10m) * 10) / 10 : null;

        let curPm25 = null;
        if (airRes.status === 'fulfilled' && airRes.value?.current?.pm2_5 != null) {
          const val = Number(airRes.value.current.pm2_5);
          if (Number.isFinite(val)) curPm25 = Math.round(val);
        }
        const curDust = classifyPm25(curPm25);

        const d = fcRes.value.daily;
        const daily = {};
        const dailyList = [];
        for (let i = 0; i < d.time.length; i += 1) {
          const date = d.time[i];
          const code = d.weather_code?.[i] != null ? Number(d.weather_code[i]) : 0;
          const wmo = describeWmoCode(code);
          const maxC = d.temperature_2m_max?.[i] != null ? Math.round(Number(d.temperature_2m_max[i])) : null;
          const minC = d.temperature_2m_min?.[i] != null ? Math.round(Number(d.temperature_2m_min[i])) : null;
          const rainProb =
            d.precipitation_probability_max?.[i] != null ? Math.round(Number(d.precipitation_probability_max[i])) : 0;
          const entry = {
            date,
            weatherCode: code,
            condition: wmo.label,
            icon: wmo.icon,
            rainy: wmo.rainy || rainProb >= 60,
            minC,
            maxC,
            rainProb,
          };
          daily[date] = entry;
          dailyList.push(entry);
        }

        const todayEntry = dailyList[0] || null;
        const currentAdvisory = buildPlayAdvisory({
          indoor: false,
          tempC: curTemp,
          rainProb: todayEntry?.rainProb ?? 0,
          rainyCode: curWmo.rainy,
          pm25: curPm25,
        });

        const result = {
          source: 'open-meteo',
          cached: false,
          provider: 'Open-Meteo',
          fetchedAt: new Date(nowMs).toISOString(),
          region,
          current: {
            tempC: curTemp,
            apparentTempC: curApparent,
            windKmh: curWind,
            weatherCode: curCode,
            condition: curWmo.label,
            icon: curWmo.icon,
            rainProb: todayEntry?.rainProb ?? 0,
            pm25: curPm25,
            dust: curDust,
            advisory: currentAdvisory,
          },
          daily,
          dailyList,
        };

        forecastCache.set(cacheKey, { data: result, expiresAt: nowMs + cacheTtlMs });
        return result;
      } catch (err) {
        return {
          source: 'fallback',
          cached: false,
          provider: 'Open-Meteo (Fallback)',
          fetchedAt: new Date(nowMs).toISOString(),
          region,
          current: null,
          daily: {},
          dailyList: [],
          errorReason: err?.name === 'AbortError' ? 'TIMEOUT' : String(err?.message || 'NETWORK_ERROR'),
        };
      }
    },
  };
}
