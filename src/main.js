import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import store from './store'
import axios from 'axios'
import VueAxios from 'vue-axios'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'

axios.defaults.baseURL = import.meta.env.VITE_API_BASE_URL || '/api'
axios.defaults.withCredentials = true
axios.defaults.withXSRFToken = true
axios.defaults.headers.common.Accept = 'application/json'

const app = createApp(App)

app.use(router)
app.use(store)

app.use(VueAxios, axios)

app.mount('#app')