<template>
  <view v-if="visible" class="guide-mask" :class="{ 'has-target': targetStyle }" @touchmove.stop.prevent>
    <view v-if="targetStyle" class="guide-highlight" :style="targetStyle"></view>
    <view v-if="ready" class="guide-bubble" :class="{ 'bubble-above': placement === 'above', 'bubble-below': placement === 'below', 'bubble-fallback': !targetStyle }" :style="bubbleStyle">
      <view v-if="targetStyle" class="guide-arrow" :style="arrowStyle"></view>
      <view class="guide-heading"><text class="guide-title">{{ current.title }}</text><text class="guide-skip" @tap="finish">跳过</text></view>
      <text class="guide-description">{{ current.description }}</text>
      <view class="guide-actions"><text class="guide-count">{{ step + 1 }} / {{ steps.length }}</text><view class="guide-controls"><text v-if="step > 0" class="guide-previous" @tap="step--">上一步</text><button class="guide-next" @tap="advance">{{ step === steps.length - 1 ? '知道了' : '下一步' }}</button></view></view>
    </view>
  </view>
</template>
<script setup>
import { computed, ref, watch } from 'vue'
const emit = defineEmits(['close', 'step-change'])
const visible = ref(false)
const ready = ref(false)
const step = ref(0)
const targetStyle = ref(null)
const bubbleStyle = ref(null)
const arrowStyle = ref(null)
const placement = ref('below')
const steps = [
  { title: '语法学习', description: '从句子成分和语法规则入手，理解英文句子的结构。' },
  { title: '文章精读', description: '逐句阅读、查看译文，并通过阅读理解检验学习效果。' },
  { title: '单词学习', description: '学习词性、释义和用法，再通过拼写巩固记忆。' },
  { title: '拼句练习', description: '通过拼句运用词汇和语法，练习组织英文表达。' }
]
const current = computed(() => steps[step.value])
watch(step, () => { ready.value = false; targetStyle.value = null; if (visible.value) emit('step-change', step.value) })
function open() { step.value = 0; ready.value = false; visible.value = true; emit('step-change', 0) }
function setTarget(rect, windowSize) {
  if (!visible.value) return
  const width = Number(windowSize?.windowWidth) || 375
  const height = Number(windowSize?.windowHeight) || 667
  if (!rect || rect.width <= 0 || rect.bottom <= 0 || rect.top >= height) {
    targetStyle.value = null
    bubbleStyle.value = { left: '16px', top: '120px', width: `${Math.min(300, width - 32)}px` }
    ready.value = true
    return
  }
  const bubbleWidth = Math.min(300, width - 32)
  const left = Math.max(16, Math.min(width - bubbleWidth - 16, rect.left + rect.width / 2 - bubbleWidth / 2))
  const targetCenter = rect.left + rect.width / 2
  placement.value = height - rect.bottom >= 180 || rect.top < 180 ? 'below' : 'above'
  targetStyle.value = { left: `${rect.left - 4}px`, top: `${rect.top - 4}px`, width: `${rect.width + 8}px`, height: `${rect.height + 8}px` }
  bubbleStyle.value = { left: `${left}px`, width: `${bubbleWidth}px`, top: `${placement.value === 'below' ? rect.bottom + 14 : rect.top - 14}px` }
  arrowStyle.value = { left: `${Math.max(16, Math.min(bubbleWidth - 28, targetCenter - left - 6))}px` }
  ready.value = true
}
function finish() { visible.value = false; emit('close') }
function advance() { if (step.value < steps.length - 1) step.value++; else finish() }
defineExpose({ open, setTarget })
</script>
<style scoped>
.guide-mask{position:fixed;top:0;right:0;bottom:0;left:0;z-index:1000;background:rgba(31,45,66,.5)}.guide-mask.has-target{background:transparent}.guide-highlight{position:fixed;border-radius:20rpx;box-shadow:0 0 0 200vmax rgba(31,45,66,.5);pointer-events:none}.guide-bubble{position:fixed;z-index:1;box-sizing:border-box;padding:24rpx 26rpx 20rpx;border-radius:22rpx;background:#fff;box-shadow:0 12rpx 42rpx rgba(27,45,70,.2)}.bubble-above{transform:translateY(-100%)}.guide-arrow{position:absolute;width:0;height:0;border-left:12rpx solid transparent;border-right:12rpx solid transparent}.bubble-below .guide-arrow{top:-11rpx;border-bottom:12rpx solid #fff}.bubble-above .guide-arrow{bottom:-11rpx;border-top:12rpx solid #fff}.guide-heading{display:flex;align-items:center;justify-content:space-between;gap:16rpx}.guide-title{font-size:28rpx;font-weight:700;color:#304766}.guide-skip{padding:4rpx;color:#91a0b2;font-size:23rpx}.guide-description{display:block;margin-top:10rpx;color:#73859a;font-size:24rpx;line-height:1.55}.guide-actions{display:flex;align-items:center;justify-content:space-between;margin-top:20rpx}.guide-count{color:#a3afbf;font-size:22rpx}.guide-controls{display:flex;align-items:center;gap:20rpx}.guide-previous{padding:8rpx;color:#8495ab;font-size:23rpx}.guide-next{margin:0;padding:0 24rpx;min-width:104rpx;height:56rpx;line-height:56rpx;border:0;border-radius:14rpx;background:#3978ef;color:#fff;font-size:23rpx;font-weight:600}.guide-next::after{border:0}
</style>
