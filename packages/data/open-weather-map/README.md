# @pikku/addon-open-weather-map

Gets current and future weather information.

## Use it

```bash
bun add @pikku/addon-open-weather-map
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'open-weather-map', package: '@pikku/addon-open-weather-map' })
```

## Variables

- `OPEN_WEATHER_MAP_BASE_URL` — The base URL for the OpenWeatherMap API.

## Credentials

Each user connects their own.

- `openWeatherMap` — Gets current and future weather information.

## Functions

- `currentWeather` — Get current weather data.
- `fiveDayForecast` — Get 5 day weather forecast.
