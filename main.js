import { createApp } from "vue";
import App from "./App.vue";
import Gyprock from "./Gyprock.vue";
import "./style.css";
createApp(
  new URLSearchParams(location.search).has("classic") ? App : Gyprock,
).mount("#app");
