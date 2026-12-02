# Studio Wood Yo — pierwsza propozycja

Motyw: naturalne drewno i elektroniczny instrument w ciepłej, ciemnej pracowni. Espresso #20140f, orzech #2b1d16, krem #f0e2ce, miedź #d3a87e. Bez ozdobnych strzałek, kresek i separatorów pod tytułami.

Fraunces: duże, miękkie nagłówki, kursywa w akcentach. Instrument Sans: spokojna nawigacja i czytelna treść. Fonty lokalne, licencje OFL w public/fonts.

Widoki: start, portfolio z filtrowaniem i powiększeniem zdjęć, o mnie, kontakt, indywidualne zamówienie. Formularz tworzy wiadomość do skopiowania i wysłania na Instagramie; nie wysyła danych do serwera i nie potwierdza zakupu.

GSAP: intro i ujawnianie słów. Lenis wybrany zamiast Locomotive: niewielki zakres integracji i brak potrzeby wirtualnych kontenerów. Jedyny silnik płynnego przewijania. ScrollTrigger zsynchronizowany przez ticker. Własny WebGL shader służy wyłącznie powolnemu przejściu między widokami. Three.js nie jest potrzebny do pojedynczego pełnoekranowego efektu fragmentowego. Shader renderuje tylko podczas przejścia, DPR maksymalnie 1.5. Bez WebGL: przenikanie CSS/GSAP. Reduced motion: natychmiastowa zmiana widoku, brak Lenis, shaderu i odtwarzania filmu.

Źródła:
- hero-source.png / hero.webp: wygenerowana ilustracja koncepcyjna na podstawie zaakceptowanej referencji użytkownika; nie jest fotografią rzeczywistej realizacji.
- hero.mp4: DaVinci, Seedance 2.0 Fast, 4 s, 1280 × 720, 207 kredytów. Źródło zachowane w output/design/studio-wood-yo-davinci-original.mp4. Lokalnie spowolnione 1.5× i połączone z odwróconą kopią w celu płynnego zapętlenia. Bez dźwięku.
- project-stand.webp: zdjęcie pracowni z dostarczonego lokalnego zapisu profilu, 1_files/552961836_17883448080382704_396349470233450133_n.jpg.
- project-parts.webp: 1_files/551274745_17882963967382704_2062207905836287315_n.jpg.
- timber.webp: 1_files/500375287_17867728647382704_7503269841502776404_n.jpg.
- workshop.webp: 1_files/503565775_17871521229382704_8999750977383304399_n.jpg.

Bez wymyślonych opinii, nazwiska właściciela, adresu, e-maila, cen i terminów. Kontakt prowadzi do potwierdzonego profilu Instagram. Propozycja tekstu „O mnie” opiera się wyłącznie na znanym charakterze pracowni i lokalizacji we Włoszech.

## Aktualny zakres po uproszczeniu

Treść i formularz w języku angielskim. Home zawiera wyłącznie hero o wysokości 100dvh, bez przewijania i stopki. Menu: Portfolio, About Me, Place an Order. Portfolio i About Me zawierają wyłącznie nagłówki; poprzednia galeria, opis pracowni i zakładka kontakt zostały usunięte z HTML i obsługi JS. Formularz zachowuje przygotowanie wiadomości do wysłania na Instagramie. Poprzedni opis pełnej zawartości powyżej dokumentuje pierwotną propozycję.

## Przejazd Home / Portfolio

Home: słowa nagłówka od opacity 0 i y=52 px, eyebrow od opacity 0/y=30 px, opis od opacity 0/y=34 px. Animacje About Me, formularza i CTA zachowane. Hero MP4 odtwarzany z playbackRate=0.5, bez zmiany pliku źródłowego.

Portfolio: koncepcyjne tło sąsiedniego magazynku (public/media/workshop-storage.jpg), wygenerowane na podstawie hero przez wbudowane imagegen. Pełny obraz źródłowy w output/design/studio-wood-yo-storage-source.png. Prompt: sąsiednia część magazynowa po prawej stronie tej samej pracowni, ciemny orzech, ciepła lampa, półki, deski, drewniane boki standów i kartony; brak instrumentu, tekstu i interfejsu. Portfolio pozostaje bez realizacji, z samym nagłówkiem.

Przejazd: 3.4 s animacji dwóch płaszczyzn fotograficznych w WebGL z przesunięciem horyzontalnym, łagodnym przenikaniem i niewielką zmianą perspektywy. To efekt kamery 2.5D, nie rekonstrukcja rzeczywistego warsztatu w 3D. Na starcie renderowana jest aktualna zdekodowana klatka MP4. Nawigacja nie ustawia currentTime i nie wywołuje load(). Po powrocie wznowienie z tego samego miejsca. Przy reduced motion natychmiastowa zmiana widoku; bez WebGL spokojne przenikanie fotografii. Shader pracuje wyłącznie w trakcie przejazdu, DPR maksymalnie 1.5, tekstury usuwane po każdym przejściu.
