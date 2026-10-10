<template>
  <StudyLayout title="意见反馈">
    <view class="page feedback-page">
      <view class="feedback-intro"><text class="feedback-title">告诉我们哪里可以做得更好</text><text class="feedback-subtitle">内容问题或使用建议，我们都会认真查看。</text></view>
      <view class="feedback-context" @tap="chooseCategory"><text class="context-label">反馈类型</text><text class="context-value">{{ categoryLabel }}</text><view class="feedback-chevron"></view></view>
      <view v-if="targetType !== 'general'" class="feedback-target"><text class="feedback-target-label">反馈内容</text><text class="feedback-target-title">{{ targetTitle || targetLabels[targetType] || '当前内容' }}</text></view>
      <view class="feedback-input-card"><textarea v-model="message" class="feedback-textarea" maxlength="3000" placeholder="请描述你遇到的问题或建议…" :auto-height="true" /><text class="feedback-counter">{{ message.length }}/3000</text></view>
      <button class="primary-button feedback-submit" :disabled="busy || message.trim().length < 5" @tap="submit">{{ busy ? '正在提交…' : '提交反馈' }}</button>
      <view v-if="submitted" class="feedback-success"><text class="success-mark">✓</text><text class="success-title">已收到你的反馈</text><text class="success-copy">处理进度和回复可在反馈记录中查看。</text><text class="feedback-history-link" @tap="openHistory">查看反馈记录　›</text></view>
    </view>
  </StudyLayout>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'

const categories = [{ value: 'content', label: '内容问题' }, { value: 'suggestion', label: '功能建议' }, { value: 'other', label: '其他' }]
const targetLabels = { reading: '精读文章', word: '单词详解', grammar: '语法课程', puzzle: '拼句练习' }
const targetType = ref('general')
const targetId = ref('')
const targetTitle = ref('')
const category = ref('content')
const message = ref('')
const busy = ref(false)
const submitted = ref(false)
const categoryLabel = computed(() => categories.find(item => item.value === category.value)?.label || '内容问题')
function decodeRouteValue(value) {
  if (typeof value !== 'string') return value || ''
  try { return decodeURIComponent(value) } catch { return value }
}
onLoad(options => {
  if (['reading', 'word', 'grammar', 'puzzle'].includes(options.targetType)) targetType.value = options.targetType
  targetId.value = options.targetId || ''
  targetTitle.value = decodeRouteValue(options.title)
  category.value = targetType.value === 'general' ? 'suggestion' : 'content'
})
function chooseCategory() {
  uni.showActionSheet({ itemList: categories.map(item => item.label), success(result) { category.value = categories[result.tapIndex]?.value || category.value } })
}
function openHistory() { uni.navigateTo({ url: '/pages/feedback/history' }) }
async function submit() {
  const text = message.value.trim()
  if (text.length < 5) { uni.showToast({ title: '请再详细描述一下', icon: 'none' }); return }
  busy.value = true
  try {
    await readingApi.submitFeedback({ category: category.value, targetType: targetType.value, targetId: targetId.value ? Number(targetId.value) : null, targetTitle: targetTitle.value, message: text })
    submitted.value = true
    message.value = ''
  } catch (error) { uni.showToast({ title: error.message || '提交失败，请稍后重试', icon: 'none' }) }
  finally { busy.value = false }
}
</script>

<style scoped>
.feedback-page{padding-top:28rpx;padding-bottom:70rpx}.feedback-intro{display:flex;flex-direction:column;gap:10rpx;margin:0 4rpx 30rpx}.feedback-title{font-size:32rpx;font-weight:750;color:#354968}.feedback-subtitle{font-size:24rpx;line-height:1.55;color:#8a97a8}.feedback-context,.feedback-target,.feedback-input-card{border-radius:24rpx;background:#fff;box-shadow:0 6rpx 20rpx #263a5d08}.feedback-context{min-height:100rpx;padding:0 26rpx;display:flex;align-items:center;gap:14rpx;margin-bottom:18rpx}.context-label,.feedback-target-label{color:#8290a4;font-size:24rpx}.context-value{margin-left:auto;color:#3a4e6e;font-size:25rpx}.feedback-chevron{flex:none;width:14rpx;height:14rpx;margin:0 4rpx 7rpx 8rpx;border-right:3rpx solid #aab5c4;border-bottom:3rpx solid #aab5c4;transform:rotate(45deg)}.feedback-target{padding:22rpx 26rpx;display:flex;flex-direction:column;gap:10rpx;margin-bottom:18rpx}.feedback-target-title{color:#354968;font-size:25rpx;line-height:1.5}.feedback-input-card{position:relative;padding:26rpx;margin-bottom:18rpx}.feedback-textarea{width:100%;min-height:300rpx;color:#3a4e6e;font-size:26rpx;line-height:1.7}.feedback-textarea::placeholder{color:#a0aaba;font-size:24rpx}.feedback-counter{display:block;text-align:right;color:#929eae;font-size:21rpx}.feedback-submit{margin-top:30rpx}.feedback-submit[disabled]{opacity:.5}.feedback-success{display:flex;flex-direction:column;align-items:center;gap:14rpx;margin-top:36rpx;padding:32rpx;border-radius:24rpx;background:#eaf5ef;color:#50896e}.success-mark{width:52rpx;height:52rpx;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#d7eddf;font-size:30rpx}.success-title{font-size:26rpx;font-weight:700}.success-copy{font-size:23rpx;line-height:1.5}.feedback-history-link{margin-top:8rpx;padding:14rpx 18rpx;color:#3978ef;font-size:24rpx}
</style>
