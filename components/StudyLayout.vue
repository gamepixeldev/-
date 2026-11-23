<template>
  <view class="app-shell" :class="themeClass">
    <view class="status-spacer" :style="statusSpacerStyle"></view>
    <view v-if="!immersive" class="topbar" :style="headerStyle">
      <view v-if="showBack" class="back-hit" @tap="goBack"><text class="back-arrow">‹</text></view>
      <view v-else class="back-hit back-placeholder"><slot name="leading" /></view>
      <view class="top-title">{{ title }}</view>
      <view class="top-action"><slot name="action" /></view>
    </view>
    <view v-else class="practice-head" :style="headerStyle"><view class="back-hit" @tap="goBack"><text class="back-arrow">‹</text></view><text class="practice-heading">{{ title }}</text><text class="step-count">{{ step }}/{{ total }}</text></view>
    <scroll-view id="study-scroll-container" class="page-scroll" scroll-y :scroll-top="scrollTop" :scroll-into-view="scrollIntoView" :show-scrollbar="false" lower-threshold="100" @scrolltolower="$emit('load-more')">
      <slot />
    </scroll-view>
    <slot name="fixed-action" />
    <slot name="overlay" />
  </view>
  <view v-if="toast" class="toast">{{ toast }}</view>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  showBack: { type: Boolean, default: true },
  themeClass: { type: String, default: '' },
  scrollTop: { type: Number, default: 0 },
  scrollIntoView: { type: String, default: '' },
  toast: { type: String, default: '' },
  immersive: { type: Boolean, default: false },
  step: { type: Number, default: 1 },
  total: { type: Number, default: 1 },
  backAction: { type: Function, default: null }
})
defineEmits(['load-more'])

const statusSpacerStyle = ref({})
const headerStyle = ref({})
let lastBackAt = 0

function updateSafeArea() {
  // #ifdef MP-WEIXIN
  try {
    const windowInfo = uni.getWindowInfo()
    const statusHeight = Number(windowInfo.statusBarHeight) || 0
    const capsule = uni.getMenuButtonBoundingClientRect()
    const capsuleGap = capsule?.top >= statusHeight ? capsule.top - statusHeight : 0
    const headerHeight = capsule?.height ? Math.max(54, capsule.height + capsuleGap * 2) : 54
    const rightInset = capsule?.left && windowInfo.windowWidth
      ? Math.max(28, windowInfo.windowWidth - capsule.left + 8)
      : 28
    statusSpacerStyle.value = { height: `${statusHeight}px`, minHeight: `${statusHeight}px` }
    headerStyle.value = { height: `${headerHeight}px`, paddingRight: `${rightInset}px` }
  } catch (_) {
    statusSpacerStyle.value = {}
    headerStyle.value = {}
  }
  // #endif
}

updateSafeArea()

function goBack() {
  const now = Date.now()
  if (now - lastBackAt < 700) return
  lastBackAt = now
  if (props.backAction) { props.backAction(); return }
  uni.navigateBack({ fail: () => uni.switchTab({ url: '/pages/index/index' }) })
}
</script>

<style scoped>
.status-spacer { flex: none; }
.topbar, .practice-head { position: relative; }
.top-title, .practice-heading {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
}
</style>
