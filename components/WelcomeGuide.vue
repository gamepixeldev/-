<template>
  <view v-if="visible" class="guide-mask" :class="{ 'has-target': targetStyle }">
    <view v-if="targetStyle" class="guide-highlight" :style="targetStyle"></view>
    <view class="guide-card" :class="{ 'guide-card-floating': targetStyle }" :style="cardStyle">
      <view class="guide-top"><text class="guide-count">{{ step + 1 }} / {{ steps.length }}</text><text class="guide-skip" @tap="finish">跳过</text></view>
      <view class="guide-icon" :class="current.tone">{{ current.icon }}</view>
      <text class="guide-title">{{ current.title }}</text>
      <text class="guide-description">{{ current.description }}</text>
      <view class="guide-dots"><view v-for="(_, i) in steps" :key="i" :class="{ active: i === step }"></view></view>
      <button class="guide-next" @tap="advance">{{ step === steps.length - 1 ? '开始学习' : '下一步' }}</button>
      <text v-if="step < steps.length - 1" class="guide-start" @tap="startCurrent">去{{ current.shortTitle }}　›</text>
      <text v-if="step > 0" class="guide-previous" @tap="step--">上一步</text>
    </view>
  </view>
</template>
<script setup>
import { computed, ref, watch } from 'vue'
const emit = defineEmits(['close', 'navigate', 'step-change'])
const visible = ref(false)
const step = ref(0)
const targetStyle = ref(null)
const cardStyle = ref(null)
const steps = [
  { icon: '文', tone: 'green', title: '先理解语法规则', shortTitle: '语法', url: '/pages/grammar/index', description: '从句子成分和语法规则入手，弄清英文句子是怎样组成的。' },
  { icon: '▤', tone: 'blue', title: '在文章中深入阅读', shortTitle: '精读', url: '/pages/reading/index', description: '逐句阅读、查看译文，再用阅读理解题检验自己的理解。' },
  { icon: 'Aa', tone: 'gold', title: '学习并积累单词', shortTitle: '单词', url: '/pages/vocab/index', description: '了解词性、释义和用法，通过拼写巩固所学词汇。' },
  { icon: '拼', tone: 'purple', title: '练习组织英文句子', shortTitle: '拼句', url: '/pages/puzzle/index', description: '通过拼句运用词汇和语法，也可以选择感兴趣的模块开始学习。' }
]
const current = computed(() => steps[step.value])
watch(step, () => { targetStyle.value = null; cardStyle.value = null; if (visible.value) emit('step-change', step.value) })
function open() { step.value = 0; visible.value = true; emit('step-change', 0) }
function setTarget(rect, windowHeight) {
  if (!visible.value || !rect || rect.top < 0 || rect.bottom > windowHeight || rect.width <= 0) return
  targetStyle.value = { left: `${rect.left - 4}px`, top: `${rect.top - 4}px`, width: `${rect.width + 8}px`, height: `${rect.height + 8}px` }
  // Leave enough room for the guide on smaller devices; fall back to the centred card if needed.
  const estimatedHeight = 310
  const below = windowHeight - rect.bottom
  if (below >= estimatedHeight + 16) cardStyle.value = { top: `${rect.bottom + 12}px` }
  else if (rect.top >= estimatedHeight + 16) cardStyle.value = { top: `${rect.top - estimatedHeight - 12}px` }
  else { targetStyle.value = null; cardStyle.value = null }
}
function finish() { visible.value = false; emit('close') }
function advance() { if (step.value < steps.length - 1) step.value++; else finish() }
function startCurrent() { const url = current.value.url; finish(); emit('navigate', url) }
defineExpose({ open, setTarget })
</script>
<style scoped>
.guide-mask{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:48rpx;background:rgba(31,45,66,.48)}.guide-card{width:100%;max-width:600rpx;padding:30rpx 38rpx 34rpx;border-radius:36rpx;background:#fff;box-shadow:0 20rpx 70rpx rgba(25,45,80,.18);display:flex;align-items:center;flex-direction:column}.guide-top{width:100%;display:flex;align-items:center;justify-content:space-between;color:#94a2b5;font-size:23rpx}.guide-skip{padding:10rpx;color:#8294ab}.guide-icon{display:flex;align-items:center;justify-content:center;width:112rpx;height:112rpx;margin:32rpx 0 24rpx;border-radius:32rpx;font-size:43rpx;font-weight:700}.guide-icon.green{background:#e5f5ed;color:#54a883}.guide-icon.blue{background:#e1edff;color:#3978ef}.guide-icon.gold{background:#fff0d7;color:#bc8c43}.guide-icon.purple{background:#eeeaff;color:#8072cb}.guide-title{font-size:34rpx;font-weight:700;color:#304766}.guide-description{margin-top:16rpx;text-align:center;line-height:1.7;font-size:25rpx;color:#7a8ca2}.guide-dots{display:flex;gap:10rpx;margin:32rpx 0}.guide-dots view{width:10rpx;height:10rpx;border-radius:10rpx;background:#d8e1ee}.guide-dots view.active{width:28rpx;background:#3978ef}.guide-next{width:100%;height:84rpx;line-height:84rpx;border:0;border-radius:22rpx;background:#3978ef;color:#fff;font-size:27rpx;font-weight:700}.guide-next::after{border:0}.guide-previous{padding:20rpx 30rpx 0;color:#8191a6;font-size:23rpx}
.guide-start{padding:22rpx 30rpx 0;color:#3978ef;font-size:24rpx}
.guide-mask.has-target{background:transparent;display:block;padding:0}.guide-highlight{position:fixed;z-index:0;border-radius:22rpx;box-shadow:0 0 0 200vmax rgba(31,45,66,.55);pointer-events:none}.guide-card-floating{position:fixed;z-index:1;left:50%;transform:translateX(-50%);width:calc(100% - 80rpx);box-sizing:border-box}
</style>
