<template>
  <view v-if="model.visible" class="hint-mask" @tap.self="$emit('close')">
    <view class="hint-dialog">
      <view class="hint-dialog-head"><text class="hint-title">{{ model.title }}</text><text class="hint-close" @tap="$emit('close')">×</text></view>
      <text class="hint-answer">{{ model.answer }}</text>
      <text class="hint-countdown">{{ model.secondsRemaining }} 秒后自动关闭</text>
    </view>
  </view>
</template>

<script setup>
defineProps({ model: { type: Object, required: true } })
defineEmits(['close'])
</script>

<style scoped>
.hint-mask{position:fixed;z-index:1000;inset:0;background:rgba(26,39,58,.42);display:flex;align-items:center;justify-content:center;padding:48rpx}.hint-dialog{width:100%;max-width:620rpx;border-radius:28rpx;padding:34rpx;background:#fff;box-shadow:0 20rpx 70rpx rgba(30,49,76,.2);animation:hint-enter .18s ease-out}.hint-dialog-head{display:flex;align-items:center;justify-content:space-between}.hint-title{font-size:28rpx;font-weight:700;color:#344763}.hint-close{width:52rpx;height:52rpx;line-height:48rpx;text-align:center;border-radius:50%;background:#f1f4f8;color:#718096;font-size:38rpx}.hint-answer{display:block;margin-top:22rpx;font-size:32rpx;line-height:1.65;font-weight:650;color:#397e63;word-break:break-word}.hint-countdown{display:block;margin-top:18rpx;text-align:right;color:#9aa5b4;font-size:20rpx}@keyframes hint-enter{from{opacity:0;transform:translateY(12rpx) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
</style>
