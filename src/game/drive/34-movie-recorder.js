// @module: запись поездки (видео + звук в MP4) (первую строку build.mjs срезает; исходник — legacy v93)
    const rideVideo = {
      codec: "avc1.64002a",
      width: 1920,
      height: 1080,
      bitrate: 34e6,
      framerate: 30,
      latencyMode: "realtime",
      avc: { format: "avc" }
    };
    const rideAudio = { codec: "mp4a.40.2", sampleRate: 48e3, numberOfChannels: 2, bitrate: 192e3, aac: { format: "aac" } };
    const rideTickRate = 120, rideSoundRate = 60;
    const rideTicksPerFrame = rideTickRate / rideVideo.framerate, rideTicksPerBlock = rideTickRate / rideSoundRate;
    async function canExportRide() {
      if (!window.VideoEncoder || !window.AudioEncoder || !window.VideoFrame || !window.AudioData) return false;
      try {
        const [video, audio] = await Promise.all([VideoEncoder.isConfigSupported(rideVideo), AudioEncoder.isConfigSupported(rideAudio)]);
        return video.supported && audio.supported;
      } catch {
        return false;
      }
    }
    async function encodeRide(canvas, frames, next, progress, signal, ticks, cues = []) {
      const { width, height, framerate: fps } = rideVideo, { sampleRate, numberOfChannels } = rideAudio;
      const music = movieStereo(cues, sampleRate, signal);
      const mux = makeMovieMux(width, height, fps, sampleRate);
      const yieldTask = () => new Promise((resolve) => setTimeout(resolve, 0));
      let fault = null, video, audio, videoPackets = 0, audioPackets = 0;
      const error2 = (e) => {
        fault = e;
      };
      function check() {
        signal.throwIfAborted();
        if (fault) throw fault;
      }
      const blocksPerFrame = rideSoundRate / fps, block = sampleRate / rideSoundRate;
      const activeSamples = ticks * (sampleRate / rideTickRate);
      const sound = makeStraightSix(sampleRate), pcm = new Float32Array(block * numberOfChannels);
      sound.impactFx = createImpactLayer(sampleRate, await getImpactPCM());
      sound.wiperFx = createWiperLayer(sampleRate, await getWiperPCM());
      const left = pcm.subarray(0, block), right = pcm.subarray(block);
      const time = (i) => Math.round(i * 1e6 / fps);
      try {
        video = new VideoEncoder({ error: error2, output: (c, m) => {
          try {
            mux.video(c, m);
            videoPackets++;
          } catch (e) {
            error2(e);
          }
        } });
        audio = new AudioEncoder({ error: error2, output: (c, m) => {
          try {
            mux.audio(c, m);
            audioPackets++;
          } catch (e) {
            error2(e);
          }
        } });
        video.configure(rideVideo);
        audio.configure(rideAudio);
        for (let i = 0; i < frames; i++) {
          if (i % 3 === 0) await yieldTask();
          check();
          while (video.encodeQueueSize >= 4 || audio.encodeQueueSize + blocksPerFrame > 12) {
            await yieldTask();
            check();
          }
          const states = next(i);
          const timestamp = time(i);
          const frame = new VideoFrame(canvas, { timestamp, duration: time(i + 1) - timestamp, alpha: "discard" });
          try {
            video.encode(frame, { keyFrame: i % (2 * fps) === 0 });
          } finally {
            frame.close();
          }
          for (let b = 0; b < blocksPerFrame; b++) {
            const first = (i * blocksPerFrame + b) * block;
            if (first >= activeSamples) pcm.fill(0);
            else {
              const state = states[b];
              if (state.wave && !sound.waveFx) sound.waveFx = createWaveLayer(sampleRate, await getWavePCM());
              sound(left, right, state);
              const volume = state.mix.volume * 0.01;
              for (let j = 0; j < block; j++) {
                const pos = first + j;
                const gain = volume * Math.max(0, Math.min(1, pos / 384, (activeSamples - 1 - pos) / 384));
                left[j] *= gain;
                right[j] *= gain;
              }
            }
            if (music) await music(first, left, right);
            const data = new AudioData({
              format: "f32-planar",
              sampleRate,
              numberOfChannels,
              numberOfFrames: block,
              timestamp: Math.round(first * 1e6 / sampleRate),
              data: pcm
            });
            try {
              audio.encode(data);
            } finally {
              data.close();
            }
          }
          if (i % 3 === 0 || i === frames - 1) progress(i + 1, frames);
        }
        await Promise.all([video.flush(), audio.flush()]);
        check();
        if (videoPackets !== frames || !audioPackets) throw Error("Incomplete output");
        const priming = /Mac/.test(navigator.platform) && /Chrome\//.test(navigator.userAgent) ? 2112 : 0;
        return mux.finish(priming);
      } finally {
        for (const encoder of [video, audio]) if (encoder && encoder.state !== "closed") encoder.close();
      }
    }
    function rideRecorder({ get, click, mode, home, pause, flash, display, settings, checkpoint, replay }) {
      const panel = get("moviePanel"), record = get("movie"), inMenu = get("moviePause");
      const title = get("movieTitle"), detail2 = get("movieDetail"), track = get("movieTrack"), bar = get("movieBar");
      const link = get("movieDownload"), again = get("movieAgain"), last = get("movieLast"), close = get("movieClose");
      const support = canExportRide();
      let writing = false, tape = null, config = null, job = null, wipe = false, url = null, second = -1, ready = null;
      const clock = () => display(tape.ticks.length / rideTickRate).split(".")[0];
      function labels() {
        const waiting = writing && !tape.ticks.length;
        const state = mode() === "pause" ? home() : mode();
        const allowed = state === "ready" || state === "run";
        record.hidden = !allowed;
        inMenu.hidden = !allowed;
        get("movieRetry").hidden = writing || !tape?.ticks.length;
        const label = tr(!writing ? "\u0417\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u0437\u0430\u0435\u0437\u0434" : waiting ? "\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u044C" : "\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u044C");
        record.setAttribute("aria-pressed", String(writing));
        record.setAttribute("aria-label", label);
        record.title = label + " \xB7 V";
        get("movieText").textContent = !writing ? label : waiting ? tr("\u0416\u0434\u0443 \u0441\u0442\u0430\u0440\u0442\u0430") : tr("\u0421\u0442\u043E\u043F") + " \xB7 " + clock();
        get("moviePauseText").textContent = label;
        inMenu.setAttribute("aria-pressed", String(writing));
      }
      function step(input) {
        if (!writing) return;
        if (!tape.ticks.length) tape.start = checkpoint();
        if (!config) config = settings();
        tape.ticks.push({ radio: tape.radio.tick(tape.ticks.length), input, config, wipe, yaw: userYaw, pitch: lookUp, roll: userRoll });
        wipe = false;
        const sec = Math.floor(tape.ticks.length / rideTickRate);
        if (second !== sec) {
          second = sec;
          labels();
        }
      }
      function show() {
        if (!panel.open) panel.showModal();
        track.hidden = again.hidden = link.hidden = true;
        close.disabled = false;
        close.textContent = tr("\u0417\u0430\u043A\u0440\u044B\u0442\u044C");
        close.focus({ preventScroll: true });
      }
      function unsupported() {
        show();
        title.textContent = tr("\u042D\u043A\u0441\u043F\u043E\u0440\u0442 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D");
        detail2.textContent = tr("\u041E\u0442\u043A\u0440\u043E\u0439 \u044D\u0442\u043E\u0442 \u0444\u0430\u0439\u043B \u0432 Chrome \u043D\u0430 \u043A\u043E\u043C\u043F\u044C\u044E\u0442\u0435\u0440\u0435 \u0441 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u043E\u0439 \u043A\u043E\u0434\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F H.264 \u0438 AAC.");
      }
      support.then((ok) => {
        ready = ok;
      });
      function toggle() {
        if (panel.open) return;
        if (writing) {
          stop();
          return;
        }
        const state = mode() === "pause" ? home() : mode();
        if (state !== "ready" && state !== "run") return;
        if (ready === false) {
          if (mode() === "run") pause();
          unsupported();
          return;
        }
        tape = { ticks: [], start: null, radio: radioTimeline() };
        config = null;
        second = -1;
        writing = true;
        wipe = false;
        labels();
        flash(tr(state === "ready" ? "\u0417\u0430\u043F\u0438\u0441\u044C \u043D\u0430\u0447\u043D\u0451\u0442\u0441\u044F \u0441\u043E \u0441\u0442\u0430\u0440\u0442\u043E\u043C \xB7 V \u0434\u043B\u044F \u043E\u0442\u043C\u0435\u043D\u044B" : "\u0417\u0430\u043F\u0438\u0441\u044C \xB7 V \u0434\u043B\u044F \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0438\u044F"));
      }
      function stop() {
        if (!writing) return;
        writing = false;
        labels();
        if (!tape.ticks.length) {
          tape = null;
          flash(tr("\u0417\u0430\u043F\u0438\u0441\u044C \u043E\u0442\u043C\u0435\u043D\u0435\u043D\u0430"));
          return;
        }
        if (mode() === "run") pause();
        exportMovie();
      }
      function dismiss() {
        if (job) {
          job.abort();
          close.disabled = true;
          close.textContent = tr("\u041E\u0442\u043C\u0435\u043D\u044F\u0435\u043C\u2026");
          return;
        }
        panel.close();
        document.activeElement?.blur();
      }
      function finished() {
        show();
        title.textContent = tr("\u0417\u0430\u0435\u0437\u0434 \u0433\u043E\u0442\u043E\u0432");
        detail2.textContent = tr("{0} \xB7 {1} \u041C\u0411 \xB7 \u0421\u0442\u0435\u0440\u0435\u043E \xB7 \u0411\u0435\u0437 \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430", localNumber(link.dataset.duration), localNumber(link.dataset.megabytes));
        link.hidden = false;
        link.focus({ preventScroll: true });
      }
      async function exportMovie() {
        if (job || !tape?.ticks.length) return;
        show();
        title.textContent = tr("\u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0430 \u0432\u0438\u0434\u0435\u043E");
        detail2.textContent = tr("\u0417\u0430\u0435\u0437\u0434 {0} \xB7 \u0411\u0435\u0437 \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430 \u0438 \u043F\u0430\u0443\u0437", clock());
        close.textContent = tr("\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C");
        track.hidden = false;
        bar.style.width = "0%";
        track.setAttribute("aria-valuenow", "0");
        const frames = Math.ceil(tape.ticks.length / rideTicksPerFrame);
        const duration = display(frames / rideVideo.framerate);
        const controller = job = new AbortController();
        try {
          if (!await support) {
            unsupported();
            return;
          }
          await new Promise((resolve) => setTimeout(resolve, 35));
          controller.signal.throwIfAborted();
          const blob = await replay(tape, frames, (n, total) => {
            const percent = Math.floor(n * 100 / total);
            title.textContent = percent === 100 ? tr("\u0421\u0431\u043E\u0440\u043A\u0430 MP4") : tr("\u042D\u043A\u0441\u043F\u043E\u0440\u0442 \xB7 {0}%", percent);
            bar.style.width = percent + "%";
            track.setAttribute("aria-valuenow", percent);
            detail2.textContent = tr("{0} \u0438\u0437 {1} \xB7 \u041E\u0441\u0442\u0430\u0432\u044C \u0432\u043A\u043B\u0430\u0434\u043A\u0443 \u043E\u0442\u043A\u0440\u044B\u0442\u043E\u0439", display(n / rideVideo.framerate).split(".")[0], duration.split(".")[0]);
          }, controller.signal);
          controller.signal.throwIfAborted();
          const source = URL.createObjectURL(blob);
          if (url) URL.revokeObjectURL(url);
          link.href = url = source;
          link.download = "Minus-34-" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace(/[T:]/g, "-") + ".mp4";
          link.dataset.duration = duration;
          link.dataset.megabytes = (blob.size / 1e6).toFixed(1);
          last.hidden = false;
          tape = config = null;
          finished();
        } catch (e) {
          show();
          again.hidden = false;
          title.textContent = controller.signal.aborted ? tr("\u042D\u043A\u0441\u043F\u043E\u0440\u0442 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D") : tr("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0431\u0440\u0430\u0442\u044C \u0432\u0438\u0434\u0435\u043E");
          detail2.textContent = tr("\u0417\u0430\u0435\u0437\u0434 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D \u0434\u043E \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0439 \u0437\u0430\u043F\u0438\u0441\u0438 \u0438\u043B\u0438 \u0437\u0430\u043A\u0440\u044B\u0442\u0438\u044F \u0432\u043A\u043B\u0430\u0434\u043A\u0438. \u041C\u043E\u0436\u043D\u043E \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u044D\u043A\u0441\u043F\u043E\u0440\u0442.");
          if (!controller.signal.aborted) console.error("Export", e);
        } finally {
          job = null;
          close.disabled = false;
          close.textContent = tr("\u0417\u0430\u043A\u0440\u044B\u0442\u044C");
          get("movieRetry").hidden = !tape?.ticks.length;
        }
      }
      click("movie", toggle);
      click("moviePause", toggle);
      click("movieClose", dismiss);
      click("movieAgain", exportMovie);
      click("movieRetry", exportMovie);
      click("movieLast", finished);
      panel.addEventListener("cancel", (e) => {
        e.preventDefault();
        dismiss();
      });
      return {
        step,
        toggle,
        stop,
        dismiss,
        dispose() {
          if (url) URL.revokeObjectURL(url);
        },
        get blocked() {
          return panel.open;
        },
        get active() {
          return writing && tape.ticks.length > 0;
        },
        wiped() {
          if (writing && tape.ticks.length) wipe = true;
        },
        changed() {
          config = null;
        },
        modeChanged() {
          if (writing) tape.radio.cut();
          config = null;
          labels();
          if (writing && (mode() === "done" || mode() === "crash")) queueMicrotask(stop);
        }
      };
    }
