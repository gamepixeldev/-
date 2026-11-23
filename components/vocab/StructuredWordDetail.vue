<template>
  <view class="structured-word-detail">
    <view v-for="section in visibleSections" :key="section.sectionKey" class="structured-detail-section">
      <view class="structured-section-title"><view class="structured-title-mark"></view><text>{{ section.title }}</text></view>
      <rich-text class="structured-detail-body" :nodes="section.html" />
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ sections: { type: Array, default: () => [] } })
const visibleSections = computed(() => props.sections.filter(section => String(section.html || '').trim()))
</script>

<style scoped>
.structured-word-detail{display:flex;flex-direction:column;gap:27rpx;padding:4rpx 2rpx 24rpx}.structured-detail-section{display:flex;flex-direction:column;gap:12rpx}.structured-section-title{display:flex;align-items:center;gap:12rpx;color:#304766;font-size:30rpx;font-weight:700;line-height:1.5}.structured-title-mark{width:8rpx;height:27rpx;border-radius:8rpx;background:linear-gradient(180deg,#6d9ced,#82cdb1)}.structured-detail-body{display:block;color:#61728a;font-size:26rpx;line-height:1.8}
</style>
