<template>
  <view class="feedback-entry" @tap="open"><text class="feedback-entry-icon">✎</text><text>{{ label }}</text><text class="feedback-entry-arrow">›</text></view>
</template>

<script setup>
const props = defineProps({
  targetType: { type: String, default: 'general' },
  targetId: { type: [String, Number], default: '' },
  targetTitle: { type: String, default: '' },
  label: { type: String, default: '反馈内容问题' }
})
function open() {
  const query = [
    'targetType=' + encodeURIComponent(props.targetType),
    'title=' + encodeURIComponent(props.targetTitle || '')
  ]
  if (props.targetId) query.push('targetId=' + encodeURIComponent(String(props.targetId)))
  uni.navigateTo({ url: '/pages/feedback/index?' + query.join('&') })
}
</script>

<style scoped>
.feedback-entry{display:flex;align-items:center;justify-content:center;gap:9rpx;min-height:76rpx;margin:20rpx 0 8rpx;color:#8290a4;font-size:21rpx}.feedback-entry-icon{font-size:24rpx}.feedback-entry-arrow{font-size:29rpx;color:#aab5c4}
</style>
