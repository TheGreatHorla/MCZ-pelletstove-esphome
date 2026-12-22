# MCZ-pelletstove-esphome
Get your old MCZ pelletstove in Home Assistant with ESPHome

## Disclaimer
The code for this project is fully developed with AI (ChatGPT). This is an experimental community project, not an official MCZ integration. Reception and package contents have been examined based on a single installation. Other MCZ models, remote controls, or LilyGO revisions are not automatically compatible.
The configuration has been verified at the software level; the full physical operation
of all transmission commands and temperature control must be tested for each individual installation.

## Why?
I have a lot of things in Home Assistant but my pelletstove is to old (around 13 years) to have wifi. The remote has fallen multiple times from the couch and half the screen is not readable. This project was to get the stove in Home Assistant and operate it from there so I can use some extra features (for example to start it when I leave from work so it's hot in the living room when I arrive). It works with my MCZ Ego AIR 2.0 which uses a remote on the 434.5Mhz band.

## Functions
- Explicit on/off; power levels 1–5.
- Fan 1: 1–5/Auto. Fan 2: 0–5/Auto, where 0 means off.
- Receives signals from the original remote control and updates settings in HA accordingly.
- Retains settings and target temperature.
- Automatic control using an existing HA temperature sensor; functions even when the dashboard is closed.
- Auto rules (thresholds, power and Fan 1) can be edited from the card and are stored on the ESP32.
- Card displaying target temperature (+/−), measured temperature, modes, fan settings, and the most recent command.
- OLED display showing device name/IP address, set to 30% contrast, with the text position shifting every five minutes to avoid burn-in on the screen.

### Auto mode
In Auto, ESPHome uses a Home Assistant temperature sensor (I have a cheap Xiaomi LYWSD03MMC) to select the power and Fan 1 settings. These are the default rules:

| Room temperature | Power | Fan 1 |
| --- | ---: | ---: |
| At least 2 °C below the target | 5 | 5 |
| More than 1 °C and less than 2 °C below the target | 3 | 3 |
| At most 1 °C below the target, at the target, or above it | 1 | 1 |

Open **Auto-instellingen** in the card header to edit the thresholds and both settings inline. You can save up to ten threshold rules plus an **Anders** fallback. The highest matching threshold takes effect. Use `≥` to include its boundary or `>` to exclude it. ESPHome stores the rules across restarts. Choosing a Fan 1 setting directly while in Auto switches the card to Manual. Fan 2 has its own setting.

Good to know:
- **Auto never turns the stove off.** With the default rules it keeps running at power 1, so the room can get warmer than the target. Turn it off yourself or with an automation.
- Auto cannot be started without a valid temperature. If the temperature or the connection to Home Assistant is lost while Auto is running, power and Fan 1 drop to 1 until it is back.
- There is no hysteresis: if the temperature hovers around a threshold, the stove can switch between two levels. Choose your thresholds accordingly.

<img width="48%" align="top" alt="Pellet stove card" src="Pelletstove_card.png" /> <img width="48%" align="top" alt="Pellet stove card with the Auto rules opened" src="Pelletstove_card_auto_rules.png" />

*Left: the card. Right: the same card with **Auto-instellingen** opened, showing the default thermostat rules.*

You can still use the original remote. The card updates the settings when changed through the remote but please be advised that the AUTO mode on this package is different from the AUTO mode from the original remote. I have no idea which AUTO settings the pelletstove would use... **I would advise to only use the existing remote with this software if you use the MANUAL setting**.

## Hardware
I use a Lilygo T3 v1.6.1 with a SX1278 and screen integrated. I suppose it would work on the more modern T3-S3 but they were sold out and had only the T3 in stock.
I 3d printed a minimalistic case from [Thingiverse](https://www.thingiverse.com/thing:6096729). In the remix tab you find the case for the T3-S3 version.

## Software
Home Assistant with ESPHome addon (I'm on 2026.10.0). I'm from Belgium so it's in Dutch but it should be trivial to translate it.

## Installation
1. create in ESPHome a new device and use pelletkachel.example.yaml to build the firmware. Use your own secrets for the wifi, etc. ;-)
2. place mcz-bediening.yaml in /homeassistant/esphome/packages/
3. Set `mcz_living_sensor` to your own temperature sensor. Leave `mcz_remote_id: "0x000000"` for now. Validate and install through USB. Use wifi for later updates.
4. Find your own remote ID:
   1. With an ID of `0x000000`, the ESP is in **listening mode**. Transmission is blocked in this state.
   2. Open the ESPHome logs and place the remote control near the LilyGO device.
   3. Change a fan setting and confirm by pressing **Enter**.
   4. Look for a line containing `[mcz_discovery]`, `CRC OK`, and, for example, `ID=123456`.
   5. Repeat this a few times using your remote control to confirm the ID.
   6. Enter those six hex characters into the firmware ESPHome file, prefixed with `0x`
   7. Reinstall the firmware. Now, only packets with this ID will be processed as valid commands, and the card will be able to transmit.
5. Put pelletkachel-card.js in /homeassistant/www/ (if www didn't exist, restart HA)
6. In Home Assistant, open Settings → Dashboards → ⋮ → Resources and add or update the JavaScript resource to `/local/pelletkachel-card.js?v=1.3.4`.
7. Use `kaart.example.yaml` to configure the card. After the firmware update, the card can find **Auto regels** automatically when its entity ID shares the prefix of the target temperature entity. To specify a different ID, set `entities.auto_rules` to the actual `text` entity ID.

## Updating from card version 1.2.1
1. Replace `mcz-bediening.yaml` and reinstall the firmware over wifi. Keep your own `mcz_remote_id` and `mcz_living_sensor`.
2. Replace `pelletkachel-card.js` and change the resource URL to `?v=1.3.4`, so the browser does not keep using the old version.
3. Check the Auto rules: the defaults differ from the old fixed thresholds. Between 0.5 and 1 °C below the target the stove now runs at 1 instead of 3, and between 1 and 2 °C it runs at 3 instead of keeping the previous level.
