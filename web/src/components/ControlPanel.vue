<template>
  <section
    v-if="vehicle"
    role="dialog"
    aria-modal="true"
    aria-labelledby="panel-title"
    class="fixed bottom-24 left-1/2 w-[28rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-white/10 bg-gray-950/90 p-5 text-white shadow-2xl backdrop-blur"
    data-testid="panel"
  >
    <header class="flex items-center gap-3">
      <h2 id="panel-title" class="text-base font-semibold">Emergency lights</h2>
      <span v-if="!vehicle.detailed" class="text-xs text-white/40">
        basic mode
      </span>
      <button
        type="button"
        class="ml-auto rounded-md p-1 text-white/60 hover:bg-white/10 hover:text-white"
        title="Close (Esc)"
        @click="closePanel"
      >
        <XMarkIcon class="h-5 w-5" />
        <span class="sr-only">Close</span>
      </button>
    </header>

    <p
      v-if="!nuiState.canControl"
      class="mt-3 rounded-lg bg-amber-400/15 px-3 py-2 text-sm text-amber-200"
      role="status"
    >
      Only the driver can control the lights.
    </p>

    <!-- stages -->
    <h3
      class="mt-4 text-xs font-semibold tracking-wide text-white/50 uppercase"
    >
      Light stages
    </h3>
    <div class="mt-2 grid grid-cols-2 gap-2">
      <button
        v-for="stage in vehicle.stages"
        :key="stage.number"
        type="button"
        class="flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        :class="
          stage.on
            ? stage.isEmergency
              ? 'border-blue-400/60 bg-blue-500/25 text-blue-100'
              : 'border-amber-300/60 bg-amber-400/20 text-amber-100'
            : 'border-white/10 bg-white/5 text-white/80 enabled:hover:border-white/30'
        "
        :aria-pressed="stage.on"
        :disabled="!nuiState.canControl"
        @click="sendAction({ type: 'stage', number: stage.number })"
      >
        <KeyBadge :label="stage.key" />
        <span class="truncate">{{ stage.name }}</span>
        <span class="ml-auto text-[11px] font-semibold uppercase">
          {{ stage.on ? "on" : "off" }}
        </span>
      </button>
    </div>
    <p v-if="!vehicle.stages.length" class="mt-2 text-sm text-white/50">
      This vehicle has no light stages yet.
    </p>

    <!-- siren -->
    <h3
      class="mt-5 text-xs font-semibold tracking-wide text-white/50 uppercase"
    >
      Siren
    </h3>
    <div class="mt-2 flex gap-2" role="group" aria-label="Siren tone">
      <button
        v-for="tone in [0, ...vehicle.sirens]"
        :key="tone"
        type="button"
        class="flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        :class="
          vehicle.siren === tone
            ? tone === 0
              ? 'border-white/40 bg-white/15'
              : 'border-red-400/70 bg-red-500/30 text-red-100'
            : 'border-white/10 bg-white/5 text-white/80 enabled:hover:border-white/30'
        "
        :aria-pressed="vehicle.siren === tone"
        :disabled="!nuiState.canControl"
        @click="sendAction({ type: 'siren', tone })"
      >
        {{ tone === 0 ? "Off" : tone }}
      </button>
    </div>
    <p v-if="sirenBlocked" class="mt-2 text-xs text-white/50">
      Turn on stage 1 to use the siren.
    </p>

    <!-- high beams and horn -->
    <div class="mt-5 flex gap-2">
      <button
        type="button"
        role="switch"
        class="flex flex-1 items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        :class="
          vehicle.highBeam
            ? 'border-sky-300/60 bg-sky-400/20 text-sky-100'
            : 'border-white/10 bg-white/5 text-white/80 enabled:hover:border-white/30'
        "
        :aria-checked="vehicle.highBeam"
        :disabled="!nuiState.canControl"
        @click="sendAction({ type: 'highBeam' })"
      >
        <LightBulbIcon class="h-4 w-4" />
        Flashing high beams
      </button>

      <button
        v-if="vehicle.hornAllowed"
        type="button"
        class="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors select-none disabled:cursor-not-allowed disabled:opacity-50"
        :class="
          hornHeld || vehicle.horn
            ? 'border-amber-300/60 bg-amber-400/25 text-amber-100'
            : 'border-white/10 bg-white/5 text-white/80 enabled:hover:border-white/30'
        "
        :aria-pressed="hornHeld"
        :disabled="!nuiState.canControl"
        title="Hold to sound the horn"
        @pointerdown="hornPress(true)"
        @pointerup="hornPress(false)"
        @pointerleave="hornPress(false)"
        @pointercancel="hornPress(false)"
        @keydown.space.prevent="hornPress(true)"
        @keyup.space.prevent="hornPress(false)"
        @keydown.enter.prevent="hornPress(true)"
        @keyup.enter.prevent="hornPress(false)"
      >
        <MegaphoneIcon class="h-4 w-4" />
        Horn
      </button>
    </div>

    <p class="mt-4 text-[11px] text-white/35">
      Press Esc to close. Every change goes through MISS-ELS, with the same
      rules as its keys.
    </p>
  </section>
</template>

<script setup lang="ts">
import {
  LightBulbIcon,
  MegaphoneIcon,
  XMarkIcon,
} from "@heroicons/vue/24/solid";
import { computed, onBeforeUnmount, ref } from "vue";
import { closePanel, nuiState, sendAction } from "../nui";
import KeyBadge from "./KeyBadge.vue";

const vehicle = computed(() => nuiState.vehicle);

const sirenBlocked = computed(
  () =>
    !!vehicle.value?.sirenNeedsStage &&
    vehicle.value.stages.length > 0 &&
    !vehicle.value.stages[0]?.on,
);

// the horn sounds while the button is held
const hornHeld = ref(false);
const hornPress = (down: boolean) => {
  if (hornHeld.value === down || !nuiState.canControl) return;
  hornHeld.value = down;
  void sendAction({ type: "horn", down });
};

onBeforeUnmount(() => hornPress(false));
</script>
