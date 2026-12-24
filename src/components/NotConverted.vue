<template>
    <div class="container-fluid px-3 px-lg-4 py-4">
        <div class="panel">
            <p class="eyebrow mb-1">School Management</p>
            <h1 class="h3 mb-2">{{ pageTitle }}</h1>
            <p class="text-muted mb-0">
                This page has not been converted yet. The page content and Laravel API
                connection will be added in a later step.
            </p>
        </div>
    </div>
</template>

<script>
export default {
    name: 'NotConverted',
    computed: {
        pageTitle() {
            const lastPathPart = this.$route.path.split('/').filter(Boolean).pop()
            return lastPathPart
                ? lastPathPart.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
                : 'Page'
        }
    }
}
</script>
