<template>
  <StudyLayout title="练习结果" @load-more="loadMore">
    <view class="page practice-result-page">
      <view v-if="loading && !attempt" class="result-state">正在加载练习结果…</view>
      <view v-else-if="error && !attempt" class="result-state" @tap="loadAttempt">{{ error }}　点击重试</view>
      <template v-else-if="attempt">
        <view class="result-hero">
          <text class="result-caption">{{ attempt.kind === 'reading' ? '阅读理解' : '语法练习' }}</text>
          <view class="result-score"><text>{{ attempt.correctCount }}</text><text class="result-divider">/</text><text>{{ attempt.totalCount }}</text></view>
          <text class="result-summary">{{ attempt.correctCount === attempt.totalCount ? '全部答对' : `答对 ${attempt.correctCount} 题，下面可以回看每道题` }}</text>
          <text class="result-time">{{ formatBeijingDateTime(attempt.completedAt) }}</text>
        </view>

        <view class="result-section-title">逐题回看</view>
        <view v-for="(question, index) in attempt.questions" :key="question.id" class="result-question">
          <view class="result-question-head"><text class="result-number">{{ String(index + 1).padStart(2, '0') }}</text><text class="result-mark" :class="question.correct ? 'right' : 'wrong'">{{ question.correct ? '答对' : '答错' }}</text></view>
          <text class="result-prompt">{{ question.prompt }}</text>
          <text v-if="question.promptCn" class="result-prompt-cn">{{ question.promptCn }}</text>
          <view class="result-answer"><text>你的答案</text><text :class="question.correct ? 'right-text' : 'wrong-text'">{{ displayAnswer(question, question.submittedAnswer) }}</text></view>
          <view v-if="!question.correct" class="result-answer"><text>参考答案</text><text class="right-text">{{ displayAnswer(question, question.correctAnswer) }}</text></view>
          <view v-if="question.explanation" class="result-explanation">{{ question.explanation }}</view>
        </view>

        <button class="primary-button result-retry" @tap="retry">再练一次</button>
        <view v-if="history.length > 1" class="result-history">
          <view class="result-section-title">历次练习</view>
          <view v-for="item in history" :key="item.id" class="result-history-row" @tap="showHistory(item.id)">
            <text>{{ formatBeijingDateTime(item.completedAt) }}</text><text>{{ item.correctCount }}/{{ item.totalCount }}　›</text>
          </view>
          <text v-if="historyPage < historyLastPage" class="result-more" @tap="loadMore">{{ loadingHistory ? '正在加载…' : '加载更多' }}</text>
        </view>
      </template>
    </view>
  </StudyLayout>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { practiceAttempt, practiceStatus } from '../../services/study-progress-api.js'
import { formatBeijingDateTime } from '../../utils/format-date.js'

const attemptId = ref(0)
const attempt = ref(null)
const loading = ref(false)
const error = ref('')
const history = ref([])
const historyPage = ref(0)
const historyLastPage = ref(1)
const loadingHistory = ref(false)

onLoad(options => { attemptId.value = Number(options.id); loadAttempt() })

async function loadAttempt() {
  if (!attemptId.value || loading.value) return
  loading.value = true
  error.value = ''
  try {
    const result = await practiceAttempt(attemptId.value)
    attempt.value = result.attempt
    if (attempt.value.status === 'completed') {
      await loadHistory(true)
      uni.$emit('readEnglishPracticeUpdate')
    }
  } catch (failure) { error.value = failure.message || '结果加载失败' }
  finally { loading.value = false }
}

async function loadHistory(reset = false) {
  if (loadingHistory.value || !attempt.value) return
  loadingHistory.value = true
  try {
    const page = reset ? 1 : historyPage.value + 1
    const result = await practiceStatus(attempt.value.kind, attempt.value.contentId, page)
    history.value = reset ? result.history || [] : [...history.value, ...(result.history || [])]
    historyPage.value = result.page || page
    historyLastPage.value = result.lastPage || 1
  } catch (failure) { uni.showToast({ title: failure.message || '加载失败', icon: 'none' }) }
  finally { loadingHistory.value = false }
}

function loadMore() { if (historyPage.value && historyPage.value < historyLastPage.value) loadHistory() }
async function showHistory(id) {
  if (Number(id) === attempt.value?.id) return
  try { attempt.value = (await practiceAttempt(id)).attempt }
  catch (failure) { uni.showToast({ title: failure.message || '加载失败', icon: 'none' }) }
}
function displayAnswer(question, answer) {
  if (answer === null || answer === undefined) return '未作答'
  if (question.kind === 'choice') {
    const index = Number(answer)
    return String.fromCharCode(65 + index) + ' · ' + (question.options?.[index] || '')
  }
  return String(answer)
}
function retry() {
  if (!attempt.value) return
  const url = attempt.value.kind === 'reading'
    ? '/pages/reading/questions?readingId=' + attempt.value.contentId + '&retry=1'
    : '/pages/grammar/quiz?id=' + attempt.value.contentId + '&retry=1'
  uni.redirectTo({ url })
}
</script>

<style scoped>
.practice-result-page{padding-top:24rpx;padding-bottom:80rpx}.result-state{padding:80rpx 24rpx;text-align:center;color:#8190a6;font-size:25rpx}.result-hero{display:flex;flex-direction:column;align-items:center;padding:42rpx 24rpx 38rpx;border-radius:30rpx;background:linear-gradient(150deg,#e9f2ff,#f8fbff);color:#344a6a}.result-caption{font-size:24rpx;color:#6484ad}.result-score{display:flex;align-items:baseline;margin-top:16rpx;font-size:72rpx;font-weight:750;line-height:1.15}.result-divider{margin:0 8rpx;color:#9ab0ca;font-size:42rpx;font-weight:400}.result-summary{margin-top:12rpx;font-size:24rpx;text-align:center}.result-time{margin-top:14rpx;color:#8b9ab0;font-size:21rpx}.result-section-title{margin:36rpx 4rpx 18rpx;color:#354968;font-size:28rpx;font-weight:700}.result-question{margin-bottom:18rpx;padding:28rpx;border-radius:25rpx;background:#fff;box-shadow:0 6rpx 20rpx #263a5d08}.result-question-head{display:flex;align-items:center;justify-content:space-between}.result-number{color:#8ca3c0;font-size:23rpx;font-weight:700}.result-mark{padding:6rpx 14rpx;border-radius:16rpx;font-size:21rpx}.result-mark.right{background:#e8f4ee;color:#548d70}.result-mark.wrong{background:#fff0ed;color:#ce6b60}.result-prompt{display:block;margin-top:17rpx;color:#354968;font-size:26rpx;line-height:1.6;font-weight:650}.result-prompt-cn{display:block;margin-top:8rpx;color:#8a98aa;font-size:22rpx;line-height:1.5}.result-answer{display:flex;justify-content:space-between;gap:20rpx;margin-top:20rpx;font-size:23rpx;line-height:1.55;color:#8897aa}.result-answer text:last-child{max-width:72%;text-align:right;color:#40536f}.result-answer .right-text{color:#548d70!important}.result-answer .wrong-text{color:#ce6b60!important}.result-explanation{margin-top:21rpx;padding:18rpx 20rpx;border-radius:17rpx;background:#f4f7fb;color:#60738d;font-size:23rpx;line-height:1.65}.result-retry{margin-top:30rpx}.result-history{margin-top:14rpx}.result-history-row{display:flex;justify-content:space-between;padding:24rpx 8rpx;border-bottom:1rpx solid #e5ebf3;color:#60738d;font-size:23rpx}.result-more{display:block;padding:26rpx;text-align:center;color:#3978ef;font-size:23rpx}
</style>
