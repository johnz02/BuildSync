<script setup>
defineProps(["i"]);
const colors = [
  "#b2c9df",
  "#d9cabb",
  "#abbfca",
  "#b9cfca",
  "#b8c2d4",
  "#c5ceda",
  "#d6c8ba",
];
</script>
<template>
  <svg
    viewBox="0 0 64 56"
    class="building"
    :style="{ background: colors[i % 7] }"
  >
    <path fill="#fff" opacity=".3" d="M0 24L64 8V56H0" />
    <g :transform="i % 2 ? 'translate(64 0) scale(-1 1)' : ''">
      <path fill="#566679" d="M-1 56V32L18 24L60 32V56" />
      <path fill="#e9e5df" d="M9 56V19L36 8L36 56" />
      <path fill="#7d8995" d="M36 8L58 20V56H36" />
      <g
        v-for="j in (i % 3) + 2"
        :transform="'translate(0 ' + (j - 1) * (i % 3 == 2 ? 10 : 14) + ')'"
      >
        <path fill="#344b5c" d="M11 21L35 12V20L11 28M38 13L56 22V29L38 21" />
        <path stroke="#c4cbd1" d="M16 19v8m7-11v9m7-12v9m13-7v10m7-6v9" />
        <path fill="#fff" d="M6 27L36 17V21L6 31" />
        <path fill="#adb5ba" d="M36 17L60 28V32L36 21" />
      </g>
      <path v-if="i % 3 == 1" fill="#e6ded3" d="M0 56V35L22 22L45 35V56" />
      <path
        v-if="i % 3 == 1"
        fill="#425466"
        d="M0 33L22 19L48 34L47 37L22 24L0 38M7 56V37H35V56"
      />
      <path
        fill="#465e53"
        d="M0 56V36Q10 29 8 45Q16 40 18 56M64 26Q55 25 57 41Q48 39 49 56H64"
      />
      <path fill="#788872" d="M64 40Q53 43 55 56H64M0 44Q9 43 10 56H0" />
    </g>
  </svg>
</template>
