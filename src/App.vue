<template>
    <RouterView v-if="route.meta.guestOnly" />
    <MainLayout v-else />
</template>

<script setup>
import { RouterView, useRoute } from 'vue-router'
import MainLayout from './layouts/MainLayout.vue'

const route = useRoute()
</script>
