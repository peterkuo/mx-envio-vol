# MX Parcel Vol Weight Calc

Offline-first volumetric weight (`L × W × H ÷ 5000`), prepaid guide tier, and oversize/heavy surcharge checker for Mexico domestic couriers (**Estafeta**, **FedEx MX**, **DHL Express MX**, and **Paquetexpress**). Runs 100% locally in your browser with zero uploads.

## Features

- **Volumetric vs. Scale Weight**: Instant comparison using the IATA / Mexico domestic divisor `5000` with integer millimeter/gram arithmetic (zero floating-point drift).
- **4-Carrier Reference Matrix**: Side-by-side billable weight and dimension/weight threshold flags (`>120/121 cm`, 2nd side `>76 cm` on FedEx MX, `L+2(W+H) >300/330 cm`, `>30/31.5 kg` heavy handling, `>60/68/70 kg` max piece).
- **Prepaid Guide Tier & Surcharge Check**: Check whether your parcel fits inside `1–30 kg` prepaid *guías*, estimate overage kg, and optionally estimate extra-kg cost in MXN (integer centavos).
- **Bilingual (`es` / `en`) & Offline**: Spanish (Mexico) and English UI, A4 print layout, and standalone `offline.html`.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/mx-envio-vol/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML** to save a fixed offline copy.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Public catalog: [TaiOne Web Apps](https://peterkuo.github.io/webApps/)

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
