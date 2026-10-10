<template>
  <StudyLayout title="反馈记录" @load-more="loadMore">
    <view class="page feedback-history-page">
      <view v-if="items.length" class="feedback-history-list">
        <view v-for="item in items" :key="item.id" class="feedback-history-card" @tap="openDetail(item)">
          <view class="feedback-history-top"><view class="feedback-kind-wrap"><view v-if="item.is_unread" class="feedback-unread-dot"></view><text class="feedback-kind">{{ categoryNames[item.category] || '意见反馈' }}</text></view><text class="feedback-status" :class="'status-' + item.status">{{ statusNames[item.status] || item.status }}</text></view>
          <text v-if="item.target_title" class="feedback-history-target">{{ targetNames[item.target_type] || '' }} · {{ item.target_title }}</text>
          <text class="feedback-history-message">{{ item.message }}</text>
          <view class="feedback-history-bottom"><text class="feedback-history-date">{{ formatDate(item.created_at) }}</text><text v-if="item.is_unread" class="feedback-new-reply">有新提醒</text><text class="feedback-open-detail">查看详情 ›</text></view>
        </view>
        <text v-if="loading" class="feedback-load-more">正在加载…</text>
        <text v-else-if="page >= lastPage" class="feedback-load-more">已显示全部反馈</text>
      </view>
      <view v-else-if="!loading" class="feedback-history-empty"><text class="feedback-empty-icon">✎</text><text class="feedback-empty-title">还没有反馈记录</text><text class="feedback-empty-copy">提交的意见和处理回复会显示在这里。</text><button class="primary-button feedback-empty-button" @tap="openFeedback">去反馈</button></view>
      <view v-if="error" class="feedback-history-error" @tap="load(true)">{{ error }}　重试</view>
    </view>
  </StudyLayout>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
import { formatBeijingDateTime } from '../../utils/format-date.js'

const items = ref([])
const page = ref(0)
const lastPage = ref(1)
const loading = ref(false)
const error = ref('')
let hasLoaded = false
const categoryNames = { content: '内容问题', suggestion: '功能建议', other: '其他' }
const targetNames = { reading: '精读', word: '单词', grammar: '语法', puzzle: '拼句', general: '通用反馈' }
const statusNames = { pending: '待处理', reviewing: '处理中', resolved: '已处理' }
onLoad(() => load(true))
onShow(() => { if (hasLoaded) refreshCurrentPage() })
async function load(reset = false) {
  if (loading.value) return
  loading.value = true
  error.value = ''
  const requestedPage = reset ? 1 : page.value + 1
  try {
    const result = await readingApi.feedbackHistory(requestedPage, false)
    items.value = reset ? (result.items || []) : [...items.value, ...(result.items || [])]
    page.value = Number(result.page || requestedPage)
    lastPage.value = Number(result.lastPage || 1)
    hasLoaded = true
    uni.$emit('readEnglishFeedbackUpdate', Number(result.unreadCount || 0))
  } catch (failure) { error.value = failure.message || '暂时无法获取反馈记录' }
  finally { loading.value = false }
}
async function refreshCurrentPage() {
  if (loading.value || !page.value) return
  loading.value = true
  try {
    const currentPage = page.value
    const result = await readingApi.feedbackHistory(currentPage, false)
    const start = (currentPage - 1) * 20
    items.value = [...items.value.slice(0, start), ...(result.items || [])]
    lastPage.value = Number(result.lastPage || lastPage.value)
    uni.$emit('readEnglishFeedbackUpdate', Number(result.unreadCount || 0))
  } catch (failure) { error.value = failure.message || '暂时无法更新反馈记录' }
  finally { loading.value = false }
}
function loadMore() { if (!loading.value && page.value < lastPage.value) load() }
function formatDate(value) { return formatBeijingDateTime(value) }
function openFeedback() { uni.navigateTo({ url: '/pages/feedback/index' }) }
function openDetail(item) {
  uni.navigateTo({ url: '/pages/feedback/detail?id=' + encodeURIComponent(item.id) })
}
</script>

<style scoped>
.feedback-history-page{padding-top:24rpx;padding-bottom:70rpx}.feedback-history-list{display:flex;flex-direction:column;gap:18rpx}.feedback-history-card{padding:25rpx;border-radius:26rpx;background:#fff;box-shadow:0 6rpx 20rpx #263a5d08}.feedback-history-top{display:flex;align-items:center;justify-content:space-between}.feedback-kind-wrap{display:flex;align-items:center;gap:10rpx}.feedback-unread-dot{width:14rpx;height:14rpx;flex:none;border-radius:50%;background:#e65d5d}.feedback-kind{color:#354968;font-size:24rpx;font-weight:700}.feedback-status{padding:7rpx 14rpx;border-radius:18rpx;background:#f3f5f8;color:#8995a5;font-size:20rpx}.status-pending{background:#fff3df;color:#b7863d}.status-reviewing{background:#eaf2ff;color:#5683c2}.status-resolved{background:#eaf5ef;color:#548d70}.feedback-history-target{display:block;margin-top:16rpx;color:#78879d;font-size:22rpx;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.feedback-history-message{display:-webkit-box;margin-top:14rpx;color:#3b4e6d;font-size:24rpx;line-height:1.6;white-space:nowrap;word-break:break-all;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden;text-overflow:ellipsis}.feedback-history-bottom{display:flex;align-items:center;gap:18rpx;margin-top:14rpx}.feedback-history-date{margin-right:auto;color:#929eae;font-size:20rpx}.feedback-new-reply{color:#d25b55;font-size:21rpx;font-weight:650}.feedback-open-detail{color:#7186a4;font-size:21rpx}.feedback-load-more{display:block;padding:25rpx;text-align:center;color:#7186a4;font-size:22rpx}.feedback-history-empty{min-height:650rpx;padding:55rpx 30rpx;border-radius:32rpx;background:linear-gradient(155deg,#fff,#f7faff);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;box-shadow:0 10rpx 28rpx #263a5d0a}.feedback-empty-icon{width:104rpx;height:104rpx;border-radius:30rpx;background:#eaf2ff;color:#5683c2;display:flex;align-items:center;justify-content:center;font-size:48rpx}.feedback-empty-title{margin-top:26rpx;color:#354968;font-size:27rpx;font-weight:700}.feedback-empty-copy{margin-top:12rpx;color:#8996a8;font-size:22rpx;line-height:1.6}.feedback-empty-button{width:280rpx;margin-top:30rpx}.feedback-history-error{padding:22rpx;text-align:center;color:#bb665d;font-size:22rpx}
</style>
