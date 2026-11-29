// MISS-ELS-UI host page.
//
// Loads the selected theme (a themes/<name>/ folder, or a theme resource) in
// an iframe and relays
// messages between Lua and the theme, so themes don't need FiveM specifics:
//
//   Lua   -> host  -> theme   every NUI message, except host:* messages
//   theme -> host  -> Lua     { source: "miss-els-ui", id, event, data }, answered with
//                             { source: "miss-els-ui", id, response }
//
// See docs/themes.md for the protocol themes implement.
(function () {
  "use strict";

  var frame = document.getElementById("theme");
  var current = null;
  var resource =
    typeof window.GetParentResourceName === "function"
      ? window.GetParentResourceName()
      : "miss-els-ui";

  // the NUI callbacks a theme may use; Lua checks every request anyway
  var THEME_EVENTS = { ready: true, action: true, close: true };

  // the only pages a theme can be: a folder in this resource's themes/, or an
  // .html page in a theme resource (NUI serves resources at https://cfx-nui-<name>/)
  var FOLDER_THEME = /^\.\.\/themes\/[a-z0-9][a-z0-9_-]*\/index\.html$/;
  var RESOURCE_THEME =
    /^https:\/\/cfx-nui-[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9_\/.-]+\.html$/;

  function isThemeUrl(url) {
    if (
      typeof url !== "string" ||
      url.indexOf("..", url.charAt(0) === "." ? 2 : 0) !== -1
    ) {
      return false;
    }
    return FOLDER_THEME.test(url) || RESOURCE_THEME.test(url);
  }

  function callLua(event, data) {
    return fetch("https://" + resource + "/" + event, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify(data === undefined ? {} : data),
    })
      .then(function (response) {
        return response.json();
      })
      .catch(function () {
        return null;
      });
  }

  function loadTheme(name, url) {
    // older Lua versions only send the name of a folder theme
    if (url === undefined && typeof name === "string") {
      url = "../themes/" + name + "/index.html";
    }

    if (url === current) return;
    current = url;

    if (!isThemeUrl(url)) {
      frame.removeAttribute("src");
      return;
    }

    frame.src = url;
  }

  // Lua -> host / theme
  window.addEventListener("message", function (event) {
    var data = event.data;

    // a theme talking to Lua
    if (event.source === frame.contentWindow) {
      if (!data || data.source !== "miss-els-ui" || !THEME_EVENTS[data.event])
        return;

      callLua(data.event, data.data).then(function (response) {
        if (frame.contentWindow && data.id !== undefined) {
          frame.contentWindow.postMessage(
            { source: "miss-els-ui", id: data.id, response: response },
            "*",
          );
        }
      });
      return;
    }

    if (!data || typeof data.type !== "string") return;

    if (data.type === "host:theme") {
      loadTheme(data.name, data.url);
      return;
    }

    // everything else is for the theme
    if (frame.contentWindow) frame.contentWindow.postMessage(data, "*");
  });

  // ask Lua which theme to show
  callLua("hostReady");
})();
