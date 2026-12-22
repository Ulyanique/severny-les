// @module: таймлайн радио и аудио для киноэкспорта (первую строку build.mjs срезает; исходник — legacy v93)
    // Таймлайн радио и стереомикс музыки — ES-модуль src/modules/movie-audio.mjs (golden: scripts/golden-movie-audio.mjs).
    const radioTimeline = () => movie_audio_module.createRadioTimeline(() => window.pioneer.captureMusic());
    const movieStereo = movie_audio_module.createMovieStereo({
      OfflineAudioContext: typeof OfflineAudioContext !== "undefined" ? OfflineAudioContext : null,
      cabinForMovie: (ac, src) => window.pioneer.cabinForMovie(ac, src),
      rideTickRate: () => rideTickRate
    });
    // MP4-муксер киноэкспорта — ES-модуль src/modules/movie-mux.mjs (golden: scripts/golden-mux.mjs).
    const makeMovieMux = movie_mux_module.makeMovieMux;
