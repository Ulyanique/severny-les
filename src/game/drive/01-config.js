// @module: mountDrive: конфиг устройства и качества графики (первую строку build.mjs срезает; исходник — legacy v93)
  function mountDrive(launch = null) {
    const phoneLayout = document.documentElement.classList.contains("handheld");
    const graphicsVariant = new URLSearchParams(location.search).get("detail");
    const lightPhone = phoneLayout && graphicsVariant !== "full";
    const balancedRoad = graphicsVariant !== "full";
    const originalDetail = Object.freeze({ road: false, fog: false, mirror: false, crop: false, trees: false, compactShadows: false, mobileDrive: false });
    let detail = { road: balancedRoad, fog: balancedRoad, mirror: lightPhone, crop: phoneLayout, trees: lightPhone, compactShadows: lightPhone, mobileDrive: lightPhone, rearGrid: lightPhone, weakShadow: lightPhone };
