import { createApp } from "vue";
import App from "./App.vue";
import { client } from "./nui";
import "./style.css";

createApp(App).mount("#app");

// tell Lua the page is ready, so it sends the settings and current vehicle
void client.ready();

// a demo vehicle while developing in a normal browser (npm run dev)
if (
  import.meta.env.DEV &&
  window.parent === window &&
  !window.GetParentResourceName
) {
  void import("./demo").then(({ startDemo }) => startDemo());
}

declare global {
  interface Window {
    /** provided by FiveM inside NUI */
    GetParentResourceName?: () => string;
  }
}
