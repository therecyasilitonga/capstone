import { createApp } from 'vue'
import '@fontsource-variable/plus-jakarta-sans'
import 'leaflet/dist/leaflet.css'
import './assets/styles/main.css'

import App from './App.vue'
import router from './router'
import pinia from './store'

/*
 * @vue-leaflet membatalkan fungsi debounce internalnya saat peta dilepas dari halaman
 * (misalnya panel detail ditutup). Pembatalan itu berupa penolakan promise tanpa alasan
 * dan tidak berbahaya, tetapi akan muncul sebagai "Uncaught (in promise) undefined" di
 * konsol. Hanya penolakan tanpa alasan yang disaring; galat lain tetap dilaporkan.
 */
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason === undefined) event.preventDefault()
})

const app = createApp(App)

app.use(pinia)
app.use(router)

app.mount('#app')
