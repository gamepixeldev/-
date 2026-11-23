<template>
  <view class="structured-word-detail">
    <scroll-view v-if="visibleSections.length > 1" class="structured-section-nav" scroll-x :scroll-left="navScrollLeft" :show-scrollbar="false" @scroll="trackNavScroll">
      <view class="structured-section-nav-list">
        <view
          v-for="section in visibleSections"
          :id="'section-tab-' + section.sectionKey"
          :key="section.sectionKey"
          class="structured-section-tab"
          :class="{ active: activeSection === section.sectionKey }"
          @tap="selectSection(section.sectionKey)"
        ><text class="structured-tab-index">{{ sectionNumber(visibleSections.indexOf(section)) }}</text><text>{{ section.title }}</text></view>
      </view>
    </scroll-view>
    <view v-for="(section, index) in visibleSections" :id="'word-section-' + section.sectionKey" :key="section.sectionKey" class="structured-detail-section">
      <view class="structured-section-heading">
        <text class="structured-section-title">{{ chineseSectionNumber(index) }}、{{ section.title }}</text>
      </view>
      <view class="structured-section-rule"></view>
      <rich-text class="word-detail-content structured-detail-body" :nodes="section.html" />
    </view>
  </view>
</template>

<script setup>
import { computed, getCurrentInstance, nextTick, ref, watch } from 'vue'

const props = defineProps({ sections: { type: Array, default: () => [] } })
const emit = defineEmits(['select-section', 'scroll-to-section'])
const instance = getCurrentInstance()
const visibleSections = computed(() => props.sections.filter(section => String(section.html || '').trim()))
const activeSection = ref('')
const navScrollLeft = ref(0)
watch(visibleSections, sections => {
  if (!sections.some(section => section.sectionKey === activeSection.value)) activeSection.value = sections[0]?.sectionKey || ''
}, { immediate: true })
function selectSection(sectionKey) {
  activeSection.value = sectionKey
  emit('select-section', sectionKey)
  nextTick(() => {
    const query = uni.createSelectorQuery().in(instance.proxy)
    query.select('#word-section-' + sectionKey).boundingClientRect()
    query.select('.structured-section-nav').boundingClientRect()
    query.select('.structured-section-nav').scrollOffset()
    query.select('#section-tab-' + sectionKey).boundingClientRect()
    query.exec(([sectionRect, navRect, navOffset, tabRect]) => {
      if (sectionRect && navRect) emit('scroll-to-section', { sectionTop: sectionRect.top, navHeight: navRect.height })
      if (!navRect || !tabRect) return
      const currentLeft = Number(navOffset?.scrollLeft ?? navScrollLeft.value) || 0
      const margin = 12
      let nextLeft = currentLeft
      if (tabRect.left < navRect.left + margin) nextLeft += tabRect.left - navRect.left - margin
      else if (tabRect.right > navRect.right - margin) nextLeft += tabRect.right - navRect.right + margin
      if (Math.abs(nextLeft - currentLeft) > 1) navScrollLeft.value = Math.max(0, nextLeft)
    })
  })
}
function trackNavScroll(event) { navScrollLeft.value = Number(event?.detail?.scrollLeft) || 0 }
function sectionNumber(index) { return String(index + 1).padStart(2, '0') }
function chineseSectionNumber(index) { return ['一', '二', '三', '四', '五', '六'][index] || String(index + 1) }
</script>

<style scoped>
.structured-word-detail{display:flex;flex-direction:column;gap:28rpx;padding:2rpx 0 28rpx}
.structured-section-nav{position:sticky;top:0;z-index:4;margin:0 -30rpx;padding:14rpx 30rpx;background:rgba(248,243,232,.97);white-space:nowrap}
.structured-section-nav-list{display:flex;align-items:center;gap:12rpx;width:max-content}
.structured-section-tab{display:flex;align-items:center;gap:9rpx;flex:none;padding:12rpx 18rpx;border:1rpx solid #e4d4b5;border-radius:18rpx;background:#fffaf0;color:#8c7359;font-size:23rpx;line-height:1.3;white-space:nowrap;box-shadow:0 3rpx 8rpx rgba(91,60,37,.04)}
.structured-tab-index{display:flex;align-items:center;justify-content:center;width:30rpx;height:30rpx;border-radius:50%;background:#f0e4c9;color:#98794f;font-size:17rpx;font-weight:700;letter-spacing:0}
.structured-section-tab.active{border-color:#754126;background:#754126;color:#fff8e9;font-weight:650;box-shadow:0 6rpx 14rpx rgba(117,65,38,.2)}
.structured-section-tab.active .structured-tab-index{background:#c7cf76;color:#56351e}
.structured-detail-section{position:relative;display:flex;flex-direction:column;overflow:hidden;padding:24rpx 23rpx 25rpx;border:2rpx solid #d8b86d;border-radius:25rpx;background:linear-gradient(145deg,#fffdf7 0%,#fffaf0 58%,#f9eed8 100%);box-shadow:0 6rpx 0 #eadbbd,0 11rpx 20rpx rgba(104,67,37,.07)}
.structured-detail-section:before{position:absolute;top:0;left:30rpx;width:66rpx;height:11rpx;border-radius:0 0 9rpx 9rpx;background:#c5cf73;content:''}
.structured-section-heading{display:flex;align-items:center;min-height:62rpx;padding:8rpx 13rpx 7rpx;border-bottom:1rpx solid #eddfc6}
.structured-section-title{color:#673c25;font-size:30rpx;font-weight:750;line-height:1.45}
.structured-section-rule{display:none}
.structured-detail-body{display:block;margin-top:13rpx;padding:0!important;color:#644933;font-size:27rpx;line-height:1.9;overflow-wrap:anywhere}
</style>
