<template>
  <StudyLayout v-if="ready" title="语法练习" immersive :toast="toastMessage">
    <view class="page question-page"><view class="progress-row"><view class="progress-track"><view class="progress-fill" :style="{width: answered ? '100%' : '35%'}"></view></view><text class="muted">练习</text></view><text class="question-type">语法小练习</text><text class="question-title">{{ question.prompt }}</text><view class="option-list"><view v-for="(option,i) in question.options" :key="i" class="option-card" :class="optionState(i)" @tap="choose(i)"><text class="option-letter">{{ String.fromCharCode(65+i) }}</text><text>{{ option }}</text><text v-if="answered && i === correctAnswer" class="option-check">✓</text></view></view><view v-if="answered" class="explanation"><text class="explanation-title">{{ correct ? '回答正确' : '看看解析' }}</text><text class="explanation-text">{{ explanation }}</text></view><view class="bottom-action"><button class="primary-button" @tap="checkOrReturn">{{ answered ? '返回语法解析' : '确认答案' }}</button></view></view>
  </StudyLayout>
</template>
<script setup>
import { onUnmounted, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
import { recordGrammarOnServer, requireStudyLogin } from '../../services/study-progress-api.js'
defineOptions({ inheritAttrs: false })
const ready = ref(false)
const lessonId = ref(0)
const question = ref({prompt:'',options:[]})
const selected = ref(-1)
const answered = ref(false)
const correct = ref(false)
const correctAnswer = ref(-1)
const explanation = ref('')
const toastMessage = ref('')
let toastTimer
onLoad(async options => {
  lessonId.value = Number(options.id)
  try { const result = await readingApi.grammarQuestions(lessonId.value); question.value = result.items?.[0] || {prompt:'暂无练习',options:[]}; ready.value = true }
  catch (error) { uni.showToast({title:error.message || '练习加载失败',icon:'none'}); uni.navigateBack() }
})
onUnmounted(() => clearTimeout(toastTimer))
function choose(index) { if (!answered.value) selected.value = index }
function optionState(index) {
  if (!answered.value) return selected.value === index ? 'chosen-option' : ''
  if (index === correctAnswer.value) return 'correct-option'
  return index === selected.value ? 'wrong-option' : ''
}
async function checkOrReturn() {
  if (answered.value) { uni.navigateBack({fail:() => uni.redirectTo({url:'/pages/grammar/detail?id=' + lessonId.value})}); return }
  if (selected.value < 0) { toastMessage.value = '先选择一个答案'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastMessage.value = '' }, 1800); return }
  if (!requireStudyLogin(checkOrReturn)) return
  try {
    const result = await readingApi.checkGrammarQuestion(question.value.id, selected.value)
    await recordGrammarOnServer(lessonId.value)
    correct.value = result.correct; correctAnswer.value = result.correctAnswer; explanation.value = result.explanation; answered.value = true
  } catch (error) { toastMessage.value = error.message || '提交失败，请重试'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastMessage.value = '' }, 2200) }
}
</script>
