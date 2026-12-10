import { NextResponse } from "next/server";
import { DISTRICT_COORDS, WEATHER_CODES_BN } from "@/lib/bangladesh-coords";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const district = searchParams.get("district");
  let lat = 23.81;
  let lon = 90.41;
  if (district && DISTRICT_COORDS[district]) {
    lat = DISTRICT_COORDS[district].lat;
    lon = DISTRICT_COORDS[district].lon;
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weathercode&current_weather=true&timezone=Asia%2FDhaka&forecast_days=2`;
    const resp = await fetch(url, { next: { revalidate: 1800 } });
    if (!resp.ok) {
      return NextResponse.json({ error: "Weather API failed" }, { status: 502 });
    }
    const data = await resp.json();
    const cur = data.current_weather || {};
    const daily = data.daily || {};

    const todayCode = daily.weathercode?.[0] ?? cur.weathercode ?? 0;
    const tomorrowCode = daily.weathercode?.[1] ?? 0;
    const todayInfo = WEATHER_CODES_BN[todayCode] || {
      bn: "অজানা",
      icon: "🌡️",
    };
    const tomorrowInfo = WEATHER_CODES_BN[tomorrowCode] || {
      bn: "অজানা",
      icon: "🌡️",
    };

    return NextResponse.json({
      today: {
        temp: Math.round(cur.temperature ?? daily.temperature_2m_max?.[0] ?? 0),
        tempMax: Math.round(daily.temperature_2m_max?.[0] ?? cur.temperature ?? 0),
        tempMin: Math.round(daily.temperature_2m_min?.[0] ?? cur.temperature ?? 0),
        rain: daily.precipitation_sum?.[0] ?? 0,
        rainProb: daily.precipitation_probability_max?.[0] ?? 0,
        condition: todayInfo.bn,
        icon: todayInfo.icon,
        windspeed: cur.windspeed ?? 0,
      },
      tomorrow: {
        tempMax: Math.round(daily.temperature_2m_max?.[1] ?? 0),
        tempMin: Math.round(daily.temperature_2m_min?.[1] ?? 0),
        rainProb: daily.precipitation_probability_max?.[1] ?? 0,
        rain: daily.precipitation_sum?.[1] ?? 0,
        condition: tomorrowInfo.bn,
        icon: tomorrowInfo.icon,
      },
    });
  } catch (err) {
    console.error("weather error", err);
    return NextResponse.json(
      {
        today: {
          temp: 30,
          tempMax: 32,
          tempMin: 26,
          rain: 0,
          rainProb: 30,
          condition: "সাময়িকভাবে অনুপলব্ধ",
          icon: "🌤️",
          windspeed: 10,
        },
        tomorrow: {
          tempMax: 31,
          tempMin: 26,
          rainProb: 40,
          rain: 2,
          condition: "সাময়িকভাবে অনুপলব্ধ",
          icon: "🌦️",
        },
      },
      { status: 200 }
    );
  }
}
