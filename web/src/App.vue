<template>
  <ElsHud v-if="nuiState.vehicle && nuiState.settings.showHud" />
  <ControlPanel v-if="nuiState.vehicle && nuiState.panelOpen" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from "vue";
import ControlPanel from "./components/ControlPanel.vue";
import ElsHud from "./components/ElsHud.vue";
import { closePanel, nuiState } from "./nui";

// Esc closes the panel (the game's pause menu is blocked while it is open)
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape" && nuiState.panelOpen) void closePanel();
};

onMounted(() => window.addEventListener("keydown", onKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown));
</script>
