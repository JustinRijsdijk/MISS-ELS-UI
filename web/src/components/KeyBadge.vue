<template>
  <kbd
    class="inline-flex h-5 min-w-5 items-center justify-center rounded border px-1 font-mono text-[10px] font-semibold"
    :class="
      label
        ? 'border-white/25 bg-white/10 text-white/90'
        : 'border-dashed border-white/20 text-white/40'
    "
    :title="
      label
        ? `Key ${label}`
        : 'No key bound: set one in Settings > Key Bindings > FiveM'
    "
  >
    {{ label ?? "–" }}
  </kbd>
</template>

<script setup lang="ts">
defineProps<{ label: string | null }>();
</script>
