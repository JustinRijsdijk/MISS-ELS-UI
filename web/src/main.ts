import { createApp } from "vue";
import App from "./App.vue";
import { handleMessage, post } from "./nui";
import "./style.css";

window.addEventListener("message", (event: MessageEvent) =>
  handleMessage(event.data),
);

createApp(App).mount("#app");

// tell Lua the page is ready, so it sends the settings and current vehicle
void post("ready");

// a demo vehicle while developing in a normal browser (npm run dev)
if (import.meta.env.DEV && !window.GetParentResourceName) {
  void import("./demo").then(({ startDemo }) => startDemo());
}
