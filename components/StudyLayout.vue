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
    <scroll-view id="study-scroll-container" class="page-scroll" scroll-y :scroll-top="internalScrollTop === null ? scrollTop : internalScrollTop" :scroll-into-view="scrollIntoView" :show-scrollbar="false" lower-threshold="100" @scroll="trackScroll" @scrolltolower="$emit('load-more')">
      <slot />
    </scroll-view>
    <slot name="fixed-action" />
    <slot name="bottom-ad" />
    <slot name="overlay" />
  </view>
  <view v-if="toast" class="toast">{{ toast }}</view>
</template>

<script setup>
import { getCurrentInstance, nextTick, ref } from 'vue'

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
const internalScrollTop = ref(null)
const currentScrollTop = ref(0)
const instance = getCurrentInstance()
let lastBackAt = 0

function trackScroll(event) {
  currentScrollTop.value = Number(event?.detail?.scrollTop) || 0
}

function scrollToViewportTop(position) {
  const query = uni.createSelectorQuery().in(instance.proxy)
  query.select('#study-scroll-container').boundingClientRect()
  query.select('#study-scroll-container').scrollOffset()
  query.exec(([containerRect, scrollOffset]) => {
    const sectionTop = Number(position?.sectionTop)
    const navHeight = Number(position?.navHeight)
    if (!containerRect || !Number.isFinite(sectionTop) || !Number.isFinite(navHeight)) return
    const actualTop = Number(scrollOffset?.scrollTop ?? currentScrollTop.value) || 0
    const nextTop = Math.max(0, actualTop + sectionTop - containerRect.top - navHeight - 12)
    internalScrollTop.value = nextTop + 1
    nextTick(() => { internalScrollTop.value = nextTop })
  })
}

defineExpose({ scrollToViewportTop })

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
