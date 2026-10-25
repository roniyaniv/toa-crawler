// Global styles first so components' scoped styles (e.g. purple links) override Bulma
import "./styles.scss";
import Vue from "vue";
import Buefy from "buefy";
import App from "./App.vue";

// The original site also registered vue-router, Vuex (with an empty store) and
// vue-analytics; none of them are used by the crawler, so they're left out.
Vue.use(Buefy);
Vue.config.productionTip = false;

new Vue({
  render: (h) => h(App),
}).$mount("#app");
