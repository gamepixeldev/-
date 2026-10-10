<template>
  <StudyLayout title="反馈详情">
    <view class="page feedback-detail-page">
      <view v-if="item" class="feedback-detail-card">
        <view class="detail-top"><text class="detail-category">{{ categoryNames[item.category] || '意见反馈' }}</text><text class="detail-status" :class="'status-' + item.status">{{ statusNames[item.status] || item.status }}</text></view>
        <view v-if="item.target_title" class="detail-target"><text class="target-label">关联内容</text><text class="target-title">{{ targetNames[item.target_type] || '' }} · {{ item.target_title }}</text></view>
        <view class="detail-message-heading"><view class="detail-message-icon">✎</view><text>我提交的内容</text></view>
        <view class="detail-message-box"><text class="detail-message">{{ item.message }}</text></view>
        <view class="detail-date"><text>提交时间</text><text>{{ formatDate(item.created_at) }}</text></view>
      </view>
      <view v-if="item && replies.length" class="reply-section">
        <text class="reply-section-title">处理进展</text>
        <view v-for="reply in replies" :key="reply.id" class="reply-card" :class="reply.kind === 'resolution' ? 'reply-resolution' : ''">
          <view class="reply-top"><text class="reply-kind">{{ reply.kind === 'resolution' ? '处理结果' : '进度回复' }}</text><text class="reply-date">{{ formatDate(reply.created_at) }}</text></view>
          <text class="reply-message">{{ reply.message }}</text>
        </view>
      </view>
      <view v-else-if="item" class="detail-waiting"><text class="waiting-title">我们已收到反馈</text><text class="waiting-copy">处理进展和结果会更新在这里，有新回复时会提醒你。</text></view>
      <view v-if="loading" class="detail-state">正在加载反馈详情…</view>
      <view v-else-if="error" class="detail-state detail-error" @tap="load">{{ error }}　点击重试</view>
    </view>
  </StudyLayout>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
import { formatBeijingDateTime } from '../../utils/format-date.js'

const item = ref(null)
const replies = ref([])
const loading = ref(false)
const error = ref('')
const feedbackId = ref('')
const categoryNames = { content: '内容问题', suggestion: '功能建议', other: '其他' }
const targetNames = { reading: '精读', word: '单词', grammar: '语法', puzzle: '拼句', general: '通用反馈' }
const statusNames = { pending: '待处理', reviewing: '处理中', resolved: '已处理' }
onLoad(options => { feedbackId.value = options.id || ''; load() })
async function load() {
  if (!feedbackId.value || loading.value) return
  loading.value = true
  error.value = ''
  try {
    const result = await readingApi.feedbackDetail(feedbackId.value)
    item.value = result.item || null
    replies.value = result.replies || []
    uni.$emit('readEnglishFeedbackUpdate', Number(result.unreadCount || 0))
  } catch (failure) { error.value = failure.message || '暂时无法获取反馈详情' }
  finally { loading.value = false }
}
function formatDate(value) { return formatBeijingDateTime(value) }
</script>

<style scoped>
.feedback-detail-page{padding-top:24rpx;padding-bottom:70rpx}.feedback-detail-card{padding:8rpx 4rpx 0;background:transparent;box-shadow:none}.reply-card,.detail-waiting{padding:26rpx;border-radius:26rpx;box-shadow:0 6rpx 20rpx #263a5d08}.detail-top,.reply-top{display:flex;align-items:center;justify-content:space-between;gap:16rpx}.detail-category{color:#354968;font-size:25rpx;font-weight:700}.detail-status{padding:7rpx 15rpx;border-radius:20rpx;background:#f3f5f8;color:#8995a5;font-size:21rpx}.status-pending{background:#fff3df;color:#b7863d}.status-reviewing{background:#eaf2ff;color:#5683c2}.status-resolved{background:#eaf5ef;color:#548d70}.detail-target{display:flex;flex-direction:column;gap:6rpx;margin-top:21rpx;padding:15rpx 18rpx;border-radius:17rpx;background:#f5f7fa}.target-label{color:#929eae;font-size:20rpx}.target-title{color:#63758e;font-size:23rpx;line-height:1.5}.detail-message-heading{display:flex;align-items:center;gap:11rpx;margin-top:27rpx;color:#526987;font-size:24rpx;font-weight:700}.detail-message-icon{width:38rpx;height:38rpx;display:flex;align-items:center;justify-content:center;border-radius:12rpx;background:#eaf2ff;color:#5683c2;font-size:22rpx}.detail-message-box{margin-top:13rpx;padding:21rpx 22rpx;border-left:5rpx solid #a9c2e5;border-radius:5rpx 19rpx 19rpx 5rpx;background:#f5f8fc}.detail-message{display:block;color:#354968;font-size:26rpx;line-height:1.8;white-space:pre-wrap;word-break:break-word}.detail-date{display:flex;align-items:center;justify-content:space-between;gap:15rpx;margin-top:17rpx;color:#929eae;font-size:20rpx}.reply-section{margin-top:28rpx}.reply-section-title{display:block;margin:0 4rpx 16rpx;color:#354968;font-size:27rpx;font-weight:700}.reply-card{margin-bottom:14rpx;background:#eef5f1}.reply-resolution{background:#edf3ff}.reply-kind{color:#548d70;font-size:23rpx;font-weight:700}.reply-resolution .reply-kind{color:#5279b0}.reply-date{color:#929eae;font-size:19rpx}.reply-message{display:block;margin-top:13rpx;color:#435c50;font-size:25rpx;line-height:1.7;white-space:pre-wrap;word-break:break-word}.reply-resolution .reply-message{color:#435674}.detail-waiting{display:flex;flex-direction:column;gap:10rpx;margin-top:20rpx;background:#f7f9fc}.waiting-title{color:#526987;font-size:23rpx;font-weight:700}.waiting-copy{color:#8996a8;font-size:22rpx;line-height:1.6}.detail-state{padding:28rpx;text-align:center;color:#8996a8;font-size:22rpx}.detail-error{color:#bb665d}
</style>
