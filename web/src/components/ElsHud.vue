<template>
  <section
    v-if="vehicle"
    class="fixed w-72 rounded-xl border border-white/10 bg-gray-950/75 p-3 text-white shadow-2xl backdrop-blur-sm"
    :class="positionClasses"
    :style="{ transform: `scale(${nuiState.settings.scale})` }"
    aria-label="Emergency lights"
    data-testid="hud"
  >
    <header class="flex items-center gap-2">
      <span class="text-[11px] font-bold tracking-widest text-white/50"
        >ELS</span
      >

      <!-- the icon components drop title/aria attributes, so a wrapper carries them -->
      <span class="ml-1 flex gap-0.5" role="group" aria-label="Indicators">
        <span
          role="img"
          :aria-label="
            nuiState.indicators.left
              ? 'Left indicator on'
              : 'Left indicator off'
          "
          :class="
            nuiState.indicators.left
              ? 'animate-pulse text-amber-400'
              : 'text-white/20'
          "
        >
          <ChevronLeftIcon class="h-4 w-4" />
        </span>
        <span
          role="img"
          :aria-label="
            nuiState.indicators.right
              ? 'Right indicator on'
              : 'Right indicator off'
          "
          :class="
            nuiState.indicators.right
              ? 'animate-pulse text-amber-400'
              : 'text-white/20'
          "
        >
          <ChevronRightIcon class="h-4 w-4" />
        </span>
      </span>

      <div class="ml-auto flex items-center gap-2">
        <span
          role="img"
          :class="vehicle.highBeam ? 'text-sky-300' : 'text-white/20'"
          :title="highBeamLabel"
          :aria-label="highBeamLabel"
        >
          <LightBulbIcon class="h-4 w-4" />
        </span>
        <span
          v-if="vehicle.horn"
          role="img"
          class="text-amber-300"
          title="Horn"
          aria-label="Horn"
        >
          <MegaphoneIcon class="h-4 w-4" />
        </span>
        <span
          class="rounded-full px-2 py-0.5 text-[11px] font-semibold"
          :class="
            vehicle.siren
              ? 'animate-pulse bg-red-500/90 text-white'
              : 'bg-white/5 text-white/40'
          "
          data-testid="siren"
        >
          {{ vehicle.siren ? `Siren ${vehicle.siren}` : "Siren off" }}
        </span>
      </div>
    </header>

    <ol class="mt-2 space-y-1">
      <li
        v-for="stage in vehicle.stages"
        :key="stage.number"
        class="flex items-center gap-2 rounded-lg px-2 py-1 text-sm transition-colors"
        :class="stageClasses(stage)"
        :data-on="stage.on"
      >
        <KeyBadge :label="stage.key" />
        <span class="truncate">{{ stage.name }}</span>
        <span
          class="ml-auto h-2 w-2 shrink-0 rounded-full"
          :class="
            stage.on
              ? 'bg-current shadow-[0_0_8px_currentColor]'
              : 'bg-white/15'
          "
          :aria-label="stage.on ? 'on' : 'off'"
        />
      </li>
    </ol>

    <p v-if="!vehicle.stages.length" class="mt-2 text-xs text-white/50">
      No light stages yet.
    </p>
  </section>
</template>

<script setup lang="ts">
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  LightBulbIcon,
  MegaphoneIcon,
} from "@heroicons/vue/24/solid";
import { computed } from "vue";
import { nuiState, type StageView } from "../nui";
import KeyBadge from "./KeyBadge.vue";

const vehicle = computed(() => nuiState.vehicle);

const highBeamLabel = computed(() =>
  vehicle.value?.highBeam
    ? "Flashing high beams on"
    : "Flashing high beams off",
);

const positionClasses = computed(
  () =>
    ({
      "bottom-right": "right-6 bottom-6 origin-bottom-right",
      "bottom-left": "bottom-6 left-6 origin-bottom-left",
      "top-right": "top-6 right-6 origin-top-right",
      "top-left": "top-6 left-6 origin-top-left",
    })[nuiState.settings.position],
);

/** emergency stages light up blue, other stages amber */
const stageClasses = (stage: StageView) =>
  !stage.on
    ? "bg-white/5 text-white/55"
    : stage.isEmergency
      ? "bg-blue-500/25 text-blue-200 ring-1 ring-blue-400/50"
      : "bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/50";
</script>
