# @pikku/addon-nasa

Retrieve data from the NASA API.

## Use it

```bash
bun add @pikku/addon-nasa
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'nasa', package: '@pikku/addon-nasa' })
```

## Variables

- `NASA_BASE_URL` — The base URL for the NASA API.

## Credentials

Each user connects their own.

- `nasa` — Retrieve data from the NASA API.

## Functions

- `asteroidNeoBrowseGetAll` — Browse the overall asteroid dataset.
- `asteroidNeoFeedGet` — Retrieve asteroids by closest approach date.
- `asteroidNeoLookupGet` — Look up an asteroid by SPK-ID.
- `astronomyPictureOfTheDayGet` — Get the Astronomy Picture of the Day.
- `donkiCoronalMassEjectionGet` — Retrieve DONKI coronal mass ejection data.
- `donkiHighSpeedStreamGet` — Retrieve DONKI high speed stream data.
- `donkiInterplanetaryShockGet` — Retrieve DONKI interplanetary shock data.
- `donkiMagnetopauseCrossingGet` — Retrieve DONKI magnetopause crossing data.
- `donkiNotificationsGet` — Retrieve DONKI notifications data.
- `donkiRadiationBeltEnhancementGet` — Retrieve DONKI radiation belt enhancement data.
- `donkiSolarEnergeticParticleGet` — Retrieve DONKI solar energetic particle data.
- `donkiSolarFlareGet` — Retrieve DONKI solar flare data.
- `donkiWsaEnlilSimulationGet` — Retrieve DONKI WSA+Enlil simulation data.
- `earthAssetsGet` — Retrieve Earth assets.
- `earthImageryGet` — Retrieve Earth imagery.
