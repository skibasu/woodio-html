# Kontrola pierwszej propozycji

- Produkcyjny build Vite: poprawny.
- Kontrola składni JavaScript: poprawna.
- Audyt zależności po usunięciu pomocniczego sharp: 0 podatności.
- Chrome 1920 × 962: sprawdzone hero, odtwarzanie lokalnego MP4 1280 × 720, przejścia shaderowe i aktualizacja widoków, przeniesienie fokusu do nagłówka, zatrzymywanie filmu poza startem.
- Portfolio: filtr „Z pracowni” pokazuje 2 pozycje, powiększenie zdjęcia działa, Escape zamyka dialog.
- Zamówienie: wypełniono testowymi danymi i sprawdzono dokładną treść przygotowanej wiadomości. Żadne dane nie zostały przesłane do serwisu zewnętrznego.
- Chrome 390 × 844 i 320 × 740: sprawdzone menu mobilne, start, proporcje fotografii w „O mnie”, kontakt, brak poziomego przepełnienia w sprawdzonych widokach. Przywrócono rozmiar przeglądarki.
- Treści i źródła: brak ozdobnych strzałek, kresek i separatorów tytułów; brak wymyślonych danych kontaktowych, cen, rekomendacji i partnerstw.
- Reduced motion i brak JavaScript: sprawdzono ścieżki w kodzie i semantyczną treść początkowego HTML. Nie zweryfikowano w przeglądarce z rzeczywiście wyłączonym JavaScript lub systemowym ustawieniem reduced motion.
- Widoczny focus i przenoszenie fokusu na nagłówki są obecne; Escape przetestowany. Nie przeprowadzono pełnego audytu czytnika ekranowego, RTL ani powiększenia 200%.

Zakres propozycji: statyczny frontend. Formularz tworzy wiadomość do skopiowania i wysłania ręcznie na Instagramie; nie przyjmuje płatności i nie składa automatycznie zamówienia.

## Kontrola wersji uproszczonej

- Build produkcyjny i kontrola składni JS: poprawne.
- Desktop 1920 × 1018: wysokość dokumentu i hero równa wysokości okna (1018 px), brak stopki, dokładnie jeden element hero w Home.
- Mobile 320 × 568: wysokość dokumentu 568 px, brak poziomego przepełnienia, przycisk hero w całości widoczny.
- Menu: dokładnie Portfolio / About Me / Place an Order. HTML lang=en; treści, etykiety, komunikaty formularza oraz wynik zapytania po angielsku.
- Portfolio i About Me: tylko odpowiedni nagłówek, bez poprzednich treści.
- Formularz sprawdzony danymi testowymi: generuje poprawną wiadomość angielską, bez transmisji danych. Przejście shaderowe do formularza działa.
- Przywrócono rozmiar przeglądarki i otwarto Home.

## Kontrola przejazdu i prędkości

- Chrome desktop: playbackRate 0.5.
- Przy kliknięciu Portfolio odczyt filmu przed przejazdem 3.4346 s; zatrzymany kadr 3.4481 s i ten sam czas po zakończeniu przejazdu. Brak skoku do 0.
- Powrót: film pozostawał na 3.4481 s w trakcie ruchu, następnie kontynuował odtwarzanie. Nakładka kamery po przejściu ukryta, brak pozostawionych klas przejścia.
- Sprawdzone zdjęcie magazynku, końcowy widok Portfolio i wejście/wyjście.
- Mobile 390 × 844: przejazd i końcowy widok poprawne, brak poziomego przepełnienia. Przywrócono rozmiar przeglądarki.
- Brak błędów w konsoli podczas przejazdu. Fallback bez WebGL i systemowy reduced motion sprawdzone w kodzie; nie wymuszano ich w przeglądarce.


## Real Portfolio camera film — 2026-12-01

Integrated the completed DaVinci Kling 4.0 take (1280×720, 24 fps, 3.04 seconds). Reviewed a six-frame contact sheet: the instrument leaves the left edge as the camera moves into the storage bay. Home rewinds to the shared first frame before the second take plays at 0.65 speed. Portfolio uses the exact final frame, with matching crop and shade. Its heading slides and fades in during the shot. Return navigation plays the reversed camera take. About and order flows were left unchanged.

Validation: production build passed; browser checked Home → Portfolio → Home. All film assets decoded without media errors; the overlay hid after transport and Home playback resumed. Browser console contained an existing extension message-channel error, unrelated to media playback.


## Home entrance review — 2026-12-02

Scope: Home entrance only. Portfolio video, transition and title animation unchanged.

| Before | After | Why |
| --- | --- | --- |
| Heading words and content entered on separate vertical timelines | All Home content enters from X −30 to 0 with opacity 0 to 1 | User-specified horizontal choreography; 1.2 s travel, 0.6 s fade, 0.15 s initial delay and stagger |
| Content started before the first video frame | Paused timeline waits for a presented video frame and fonts | Prevents text appearing before the background is ready |
| Button CSS transform transition competed with GSAP | CSS transitions disabled during entrance; inline styles cleared on completion | Removes double interpolation and restores hover behavior |

Approve for this marketing entrance: longer timing follows the explicit brief and the standards allowance for marketing motion. Source audit confirms only transform and opacity are animated. Reduced-motion and data-saving modes reveal content without waiting for video; autoplay rejection or a media error reveals over the still image. Navigation reverts the Home timeline, and async completion checks the active route and timeline before starting.

Live check at localhost:4173/#start: initial state waiting, opacity 0, X −30; completed state opacity 1 with transforms cleared, video playing. No browser console errors. Production build and syntax check passed. The browser read-only evaluator did not expose performance.now; no frame-rate or precise runtime-duration claim is made.


## Film handoff and Home flash fix — 2026-12-02

| Before | After | Why |
| --- | --- | --- |
| Home paused before decoding the rewind; the next take was sought after rewind ended | Home continues during preparation; next take decoded beforehand; hidden Home resets concurrently with rewind | Removes preparation holds at the visible seam |
| Home text became visible when its section was exposed, before revealHome ran | Pending CSS state applied before exposing Home; reveal removes it only after inline initial transforms and opacity exist | Prevents a full-opacity frame before the entrance |
| Route observers could pause video while film transport was preparing | Transport owns video playback during navigation | Prevents competing pause calls |

Browser checks: Home remained playing immediately after Portfolio click; next sample showed camera take playing on Portfolio. Return completed with Home playing, film overlay hidden and content entrance complete. No console errors. Production build and syntax check passed. Existing video generation and Portfolio title choreography retained. Approve the handoff source changes; no frame-time profiling performed.


## Portfolio background flash — 2026-12-02

Found an actual visibility gap: the overlay faded out for 120 ms while .film-arriving still hid the Portfolio background. The underlying brown document became exposed before finally removed the class. Portfolio now retains the exact journey video element, paused on its final decoded frame, inside its scene. Reparenting, exposing the scene and hiding the transport layer happen synchronously; there is no video-to-JPEG handoff. The static image remains only as direct-route/reduced-motion fallback.

Latest navigation instruction applied: click pauses Home immediately and starts the prepared Portfolio take, without the previous Home rewind sequence. Browser checks completed two Home → Portfolio visits and one return. Both visits ended with the same native video at 3.041667 s inside the visible Portfolio scene, overlay hidden, three video elements total, no console errors. Production build passed.


## Continuous rewind-to-camera transition — 2026-12-02

FFmpeg freezedetect measured a stationary opening at 0–0.541667 seconds in the original Portfolio film. At 0.65 playback speed this produced about 0.83 seconds of apparent pause, separate from player handoff latency. Built portfolio-continuous.mp4: Home reverse baked at 3×, followed directly by the camera segment trimmed at 0.5 seconds and baked at 0.65×. Both segments use 24 fps and are joined in one MP4 stream. Generated workshop-film-timing.json records the actual encoded segment durations. Navigation seeks to the matching Home phase in that stream, then plays through the seam without any pause, seek, ended event or second play call. Final video-frame hold on Portfolio is retained.

Verification: freezedetect at −45 dB with minimum duration 0.1 seconds reports no freeze at the internal join; only the intended final hold from 7.25 seconds. Browser confirmed the single continuous source completes at 7.958008 seconds in the Portfolio scene; no console errors. Production build and syntax check passed.


## Portfolio gallery — 2026-12-02

Implemented the selected featured-left / four-companion-tile layout, using four supplied original project photographs and an additional CSS crop of the AKAI walnut grain. No decorative frames or wooden side cheeks. Desktop has three columns with the featured project spanning two rows; mobile has two columns with the featured project spanning both. Project names and captions remain English.

| Before | After | Why |
| --- | --- | --- |
| Single Portfolio heading | Title and description travel Y −30 to 0 over 1.2 s, fade over 0.6 s, delay/stagger 0.15 s | Matches the Home timing and latest entrance direction |
| Empty scene | Cards follow the text at 1.5 s, travelling Y 30 to 0 with staggered fade | Title is introduced before the projects |
| No tile interaction | Image scale 1.055 → 1 on fine-pointer hover, clipped within a stable tile | Restrained zoom out without layout movement |

Approve: movement uses transform/opacity only; hover transform is on a different child from entrance transform, avoiding competing tweens. Motion context reverts on route change. Reduced motion shows the gallery immediately and disables image zoom. The native held video frame remains behind the gallery, and its element is explicitly removed during transport destruction. Film error fallback also reveals Portfolio content.

Verification: direct Portfolio route and Home → Portfolio → Home → Portfolio navigation; initial text-before-cards state and completed states inspected. Browser confirmed all five image instances loaded; hover image scale decreased toward 1. Desktop and 390/320 px layouts had no horizontal overflow. Console errors: none. Build and syntax checks passed. RTL and 200 percent zoom were not verified.
