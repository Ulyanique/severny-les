// @module: GLSL фонарей-«волны» на встречной полосе (первую строку build.mjs срезает; исходник — legacy v93)
    const lanternWaveStart = 48300;
    const lanternArc = { value: new Vector4(0, 0, 0, 0) };
    const LANTERN_VERTEX = lastLantern ? (
      /* glsl */
      `__GLSL_14_LANTERN_GLSL_INC__`
    ) : "";
    const lanternPoint = (expr) => lastLantern ? "lanternProject(" + expr + ")" : expr;
    function lanternBend(m) {
      if (!lastLantern || !(m > lanternWaveStart && m < 63300)) return 0;
      const k = smoothEdge(lanternWaveStart, lanternWaveStart + 240, m) * (1 - smoothEdge(59600, 63300, m));
      return k < 5e-4 ? 0 : k;
    }
    function presentLanternArc(st) {
      const k = lanternArc.value;
      const m = st.distance, strength = lanternBend(m);
      if (!strength) {
        k.w = 0;
        return;
      }
      const start = roadStation(m + 36);
      const radius = 15.4;
      k.set(start, roadElevation(start), radius * 1.52, strength / radius);
    }
    function lanternOpticalCentre(v) {
      const k = lanternArc.value, d = -v.z - k.x;
      if (k.w <= 0 || d <= 0) return v;
      const u2 = Math.min(d, k.z), a = u2 * k.w, h2 = v.y - k.y;
      const r = Math.min(h2, 10) + Math.max(0, h2 - 10) * 0.18;
      v.y += 2 * Math.sin(a * 0.5) ** 2 / k.w + (d - u2) * Math.sin(a) + r * (Math.cos(a) - 1);
      v.z += d - Math.sin(a) / k.w - (d - u2) * Math.cos(a) + r * Math.sin(a);
      return v;
    }
