<template>
  <view class="structured-word-detail">
    <scroll-view v-if="visibleSections.length > 1" class="structured-section-nav" scroll-x :scroll-into-view="activeTabId" :show-scrollbar="false">
      <view class="structured-section-nav-list">
        <view
          v-for="section in visibleSections"
          :id="'section-tab-' + section.sectionKey"
          :key="section.sectionKey"
          class="structured-section-tab"
          :class="{ active: activeSection === section.sectionKey }"
          @tap="selectSection(section.sectionKey)"
        >{{ section.title }}</view>
      </view>
    </scroll-view>
    <view v-for="(section, index) in visibleSections" :id="'word-section-' + section.sectionKey" :key="section.sectionKey" class="structured-detail-section">
      <view class="structured-section-heading">
        <text class="structured-section-number">{{ sectionNumber(index) }}</text>
        <text class="structured-section-title">{{ section.title }}</text>
      </view>
      <view class="structured-section-rule"></view>
      <rich-text class="word-detail-content structured-detail-body" :nodes="section.html" />
    </view>
  </view>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({ sections: { type: Array, default: () => [] } })
const emit = defineEmits(['select-section'])
const visibleSections = computed(() => props.sections.filter(section => String(section.html || '').trim()))
const activeSection = ref('')
const activeTabId = computed(() => activeSection.value ? 'section-tab-' + activeSection.value : '')
watch(visibleSections, sections => {
  if (!sections.some(section => section.sectionKey === activeSection.value)) activeSection.value = sections[0]?.sectionKey || ''
}, { immediate: true })
function selectSection(sectionKey) {
  activeSection.value = sectionKey
  emit('select-section', sectionKey)
}
function sectionNumber(index) { return String(index + 1).padStart(2, '0') }
</script>

<style scoped>
.structured-word-detail{display:flex;flex-direction:column;gap:18rpx;padding:2rpx 0 24rpx}
.structured-section-nav{position:sticky;top:0;z-index:4;margin:0 -30rpx;padding:12rpx 30rpx;background:rgba(246,248,252,.96);white-space:nowrap}
.structured-section-nav-list{display:flex;align-items:center;gap:12rpx;width:max-content}
.structured-section-tab{flex:none;padding:13rpx 19rpx;border:1rpx solid #dce5f0;border-radius:28rpx;background:#fff;color:#73839a;font-size:22rpx;line-height:1.25;white-space:nowrap}
.structured-section-tab.active{border-color:#3978ef;background:#3978ef;color:#fff;font-weight:650;box-shadow:0 5rpx 12rpx rgba(57,120,239,.18)}
.structured-detail-section{display:flex;flex-direction:column;padding:23rpx 23rpx 20rpx;border:1rpx solid #e4ebf4;border-radius:24rpx;background:#fff;box-shadow:0 5rpx 18rpx rgba(39,66,105,.045)}
.structured-section-heading{display:flex;align-items:center;gap:14rpx;min-height:44rpx}
.structured-section-number{display:flex;align-items:center;justify-content:center;width:42rpx;height:38rpx;flex:none;border-radius:12rpx;background:#eaf2ff;color:#3978ef;font-size:20rpx;font-weight:750;letter-spacing:1rpx}
.structured-section-title{color:#304766;font-size:29rpx;font-weight:700;line-height:1.45}
.structured-section-rule{height:1rpx;margin:15rpx 0 13rpx;background:linear-gradient(90deg,#dce8f7,#edf1f6 70%,transparent)}
.structured-detail-body{display:block;padding:0!important;color:#52647d;font-size:27rpx;line-height:1.85;overflow-wrap:anywhere}
</style>
