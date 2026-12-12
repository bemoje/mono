import 'vuetify/styles'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import App from './App.vue'
import { aliases } from 'vuetify/iconsets/mdi-svg'
import { createApp } from 'vue'
import { createVuetify } from 'vuetify'
import { mdi } from 'vuetify/iconsets/mdi-svg'

/** The nonce of the run that a style element needs (the server's Content-Security-Policy), as Vite put it in the page. */
const cspNonce = document.querySelector<HTMLMetaElement>('meta[property=csp-nonce]')?.nonce

// Icons are drawn from the SVG paths of Vuetify's own aliases: nothing is loaded for them. The theme follows the system.
const vuetify = createVuetify({
  components,
  directives,
  icons: { defaultSet: 'mdi', aliases, sets: { mdi } },
  theme: { defaultTheme: 'system', ...(cspNonce ? { cspNonce } : {}) },
})

createApp(App).use(vuetify).mount('#app')
