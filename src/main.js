import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { createStore } from 'vuex'
import axios from 'axios'
import VueAxios from 'vue-axios'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'

const store = createStore({
    state() {
        return {
            user: null
        }
    }
})

const app = createApp(App)

app.use(router)
app.use(store)

axios.defaults.baseURL = import.meta.env.VITE_API_BASE_URL || '/api'
app.use(VueAxios, axios)

app.mount('#app')