<template>
  <StudyLayout v-if="ready" title="语法详解">
    <view class="page"><view class="grammar-hero"><text class="eyebrow">GRAMMAR NOTE</text><text class="large-title">{{ currentGrammar.title }}</text><text class="muted">{{ currentGrammar.summary }}</text></view><view v-if="content.type === 'officialAccount'" class="card source-card"><text class="detail-label">公众号文章</text><text class="card-title">{{ content.title || '查看关联的公众号文章' }}</text><text class="card-sub">{{ content.summary || '语法详解内容来自关联的公众号文章。' }}</text><button class="source-button" @tap="openOfficialSource">阅读公众号原文</button></view><rich-text v-else class="word-detail-content" :nodes="content.html" /><view v-if="latestPractice" class="grammar-practice-result" @tap="openPracticeReport"><text>上次练习 · 答对 {{ latestPractice.correctCount }}/{{ latestPractice.totalCount }} 题</text><text>查看结果 ›</text></view><view class="detail-feedback"><FeedbackEntry target-type="grammar" :target-id="currentGrammar.id" :target-title="currentGrammar.title" /></view></view>
    <template v-if="Number(currentGrammar.questionCount) > 0" #fixed-action><view class="grammar-fixed-actions"><button class="primary-button" @tap="startQuiz">{{ activePractice ? `继续练习（${activePractice.answeredCount}/${activePractice.totalCount}）` : '做几道练习' }}</button></view></template>
  </StudyLayout>
  <StudyLayout v-else title="语法详解"><view class="page"><view v-if="!loadError" class="state-skeleton"><view class="skeleton-line short"></view><view class="skeleton-line"></view><view class="skeleton-line medium"></view></view><view v-else class="study-empty-state"><text class="study-empty-title">内容暂时没加载出来</text><text class="study-empty-copy">{{ loadError }}</text><text class="study-empty-action" @tap="loadGrammar">重新加载　›</text></view></view></StudyLayout>
</template>
<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import FeedbackEntry from '../../components/FeedbackEntry.vue'
import { readingApi } from '../../services/reading-api.js'
import { openOfficialArticle } from '../../utils/open-official-article.js'
import { getAuthSession } from '../../services/auth.js'
import { practiceStatus, recordGrammarOnServer } from '../../services/study-progress-api.js'
defineOptions({ inheritAttrs: false })
const ready = ref(false)
const lessonId = ref(0)
const loadError = ref('')
const currentGrammar = ref({title:'',summary:''})
const latestPractice = ref(null)
const activePractice = ref(null)
const content = computed(() => currentGrammar.value.contentSource || {type:'richtext',html:''})
onLoad(options => {
  lessonId.value = Number(options.id)
  loadGrammar()
  uni.$on('readEnglishPracticeUpdate', refreshPractice)
  uni.$on('readEnglishStudyProgressUpdate', refreshPractice)
})
async function loadGrammar() {
  loadError.value = ''
  try {
    currentGrammar.value = await readingApi.grammarLesson(lessonId.value)
    ready.value = true
    refreshPractice()
    if (getAuthSession()) recordGrammarOnServer(lessonId.value).catch(() => {})
  }
  catch (error) { loadError.value = error.message || '请检查网络后重试' }
}
onUnmounted(() => { uni.$off('readEnglishPracticeUpdate', refreshPractice); uni.$off('readEnglishStudyProgressUpdate', refreshPractice) })
async function refreshPractice() {
  if (!getAuthSession()) { latestPractice.value = null; activePractice.value = null; return }
  const userId = getAuthSession().user?.id
  const lessonId = currentGrammar.value.id
  try {
    const status = await practiceStatus('grammar', lessonId)
    if (getAuthSession()?.user?.id !== userId || currentGrammar.value.id !== lessonId) return
    latestPractice.value = status.latest
    activePractice.value = status.active
  } catch (_) {}
}
function startQuiz() { uni.navigateTo({url:'/pages/grammar/quiz?id=' + currentGrammar.value.id}) }
function openPracticeReport() { if (latestPractice.value) uni.navigateTo({ url: '/pages/practice/result?id=' + latestPractice.value.id }) }
function openOfficialSource() { openOfficialArticle(content.value) }
</script>

<style scoped>
.grammar-practice-result{display:flex;justify-content:space-between;align-items:center;gap:14rpx;margin-top:22rpx;padding:22rpx 24rpx;border-radius:20rpx;background:#eef5ff;color:#577394;font-size:23rpx}.grammar-practice-result text:last-child{color:#3978ef;font-weight:650}
</style>
