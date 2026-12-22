// @module: снапшот исходного DOM до монтирования игры (первую строку build.mjs срезает; исходник — legacy v93)
  var initialDOM = Array.from(document.body.children).filter((el) => el.localName !== "script").map((el) => el.cloneNode(true));
