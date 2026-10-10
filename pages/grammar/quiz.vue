<template>
  <StudyLayout v-if="ready" title="语法练习" immersive :step="questions.length ? questionIndex + 1 : 0" :total="questions.length" :toast="toastMessage">
    <view class="page question-page">
      <view v-if="questions.length" class="progress-row">
        <view class="progress-track"><view class="progress-fill" :style="{width: `${((questionIndex + 1) / questions.length) * 100}%`}"></view></view>
        <text class="muted">{{ questionIndex + 1 }}/{{ questions.length }}</text>
      </view>
      <view v-if="questions.length">
        <text class="question-type">{{ question.kind === 'fill' ? '填空题' : '选择题' }}</text>
        <text class="question-title">{{ question.prompt }}</text>
        <view v-if="question.kind === 'choice'" class="option-list">
          <view v-for="(option,i) in question.options || []" :key="i" class="option-card" :class="optionState(i)" @tap="choose(i)">
            <text class="option-letter">{{ String.fromCharCode(65+i) }}</text><text>{{ option }}</text><text v-if="answered && i === correctAnswer" class="option-check">✓</text>
          </view>
        </view>
        <view v-else class="fill-wrap"><input v-model="fillAnswer" class="fill-input" :disabled="answered" placeholder="输入你的答案" /></view>
        <view v-if="answered" class="explanation"><text class="explanation-title">{{ correct ? '回答正确' : '看看解析' }}</text><text class="explanation-text">{{ explanation || (correct ? '答案正确。' : `参考答案：${correctAnswer}`) }}</text></view>
        <view class="bottom-action"><button class="primary-button" :disabled="submitting" @tap="checkOrNext">{{ submitting ? '正在提交…' : answered ? (questionIndex < questions.length - 1 ? '下一题' : '查看练习结果') : '确认答案' }}</button></view>
      </view>
      <view v-else class="card word-empty"><text class="card-title">{{ error || '暂无练习题' }}</text><text v-if="error" class="inline-link" @tap="loadQuestions">重试　›</text></view>
    </view>
  </StudyLayout>
  <StudyLayout v-else title="语法练习"><view class="page"><view class="state-skeleton"><view class="skeleton-line short"></view><view class="skeleton-line"></view><view class="skeleton-line medium"></view></view></view></StudyLayout>
</template>
<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
import { getAuthSession } from '../../services/auth.js'
import { practiceStatus, startPractice, submitPracticeAnswer, requireStudyLogin } from '../../services/study-progress-api.js'
defineOptions({ inheritAttrs: false })
const ready = ref(false), lessonId = ref(0), questions = ref([]), questionIndex = ref(0)
const attempt = ref(null)
const restart = ref(false)
const question = computed(() => questions.value[questionIndex.value] || {})
const selected = ref(-1), fillAnswer = ref(''), answered = ref(false), correct = ref(false)
const correctAnswer = ref(null), explanation = ref(''), submitting = ref(false), error = ref(''), toastMessage = ref('')
let toastTimer
onLoad(options => { lessonId.value = Number(options.id); restart.value = options.retry === '1'; loadQuestions() })
onUnmounted(() => clearTimeout(toastTimer))
async function loadQuestions() {
  error.value = ''
  try {
    const result = await readingApi.grammarQuestions(lessonId.value)
    questions.value = result.items || []
    if (getAuthSession()) {
      const saved = restart.value ? await startPractice('grammar', lessonId.value, true) : await practiceStatus('grammar', lessonId.value)
      const current = saved.attempt || saved.active || (questions.value.length ? (await startPractice('grammar', lessonId.value)).attempt : null)
      if (current) restoreAttempt(current)
    }
    ready.value = true
  }
  catch (failure) { error.value = failure.message || '练习加载失败'; ready.value = true }
}
function restoreAttempt(saved) {
  attempt.value = saved
  questions.value = saved.questions || []
  questionIndex.value = Math.min(saved.answeredCount || 0, Math.max(0, questions.value.length - 1))
  resetAnswer()
  uni.$emit('readEnglishPracticeUpdate')
}
function toast(message) { toastMessage.value = message; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastMessage.value = '' }, 2000) }
function choose(index) { if (!answered.value) selected.value = index }
function optionState(index) {
  if (!answered.value) return selected.value === index ? 'chosen-option' : ''
  if (index === Number(correctAnswer.value)) return 'correct-option'
  return index === selected.value ? 'wrong-option' : ''
}
function resetAnswer() { selected.value = -1; fillAnswer.value = ''; answered.value = false; correct.value = false; correctAnswer.value = null; explanation.value = '' }
async function checkOrNext() {
  if (submitting.value) return
  if (answered.value) {
    if (questionIndex.value < questions.value.length - 1) { questionIndex.value++; resetAnswer(); return }
    if (attempt.value?.status === 'completed') {
      uni.redirectTo({ url: '/pages/practice/result?id=' + encodeURIComponent(attempt.value.id) })
    }
    return
  }
  if (question.value.kind === 'choice' ? selected.value < 0 : !fillAnswer.value.trim()) { toast(question.value.kind === 'choice' ? '先选择一个答案' : '先填写答案'); return }
  if (!requireStudyLogin(checkOrNext)) return
  submitting.value = true
  try {
    const questionId = question.value.id
    const answer = question.value.kind === 'choice' ? selected.value : fillAnswer.value.trim()
    if (!attempt.value) {
      const started = await startPractice('grammar', lessonId.value, restart.value)
      restoreAttempt(started.attempt)
      if (questionId !== question.value.id) { toast('题目已更新，请重新作答'); return }
    }
    const result = await submitPracticeAnswer(attempt.value.id, question.value.id, answer)
    attempt.value = result.attempt
    const checked = result.attempt.questions[questionIndex.value]
    correct.value = checked.correct; correctAnswer.value = checked.correctAnswer
    explanation.value = checked.explanation || ''; answered.value = true
    uni.$emit('readEnglishPracticeUpdate')
  } catch (failure) { toast(failure.message || '提交失败，请重试') }
  finally { submitting.value = false }
}
</script>
