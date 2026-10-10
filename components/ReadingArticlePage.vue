<template>
  <StudyLayout title="文章精读" :theme-class="isExternal ? 'external-theme' : ''" :toast="toastMessage">
    <view class="page article-page">
      <view class="article-heading"><text class="eyebrow">{{ article.level }}　·　{{ article.minutes }} MIN READ</text><text class="large-title">{{ article.title }}</text><text v-if="!isExternal" class="article-translation">{{ article.translation }}</text></view>
      <view class="story-banner" :class="[article.theme, {'has-detail-image': article.detailImageUrl}]"><image v-if="article.detailImageUrl" class="story-cover-image" :src="article.detailImageUrl" mode="aspectFill" /><template v-else><text class="story-emoji">{{ article.icon }}</text><text class="story-banner-title">{{ article.title }}</text></template></view>
      <view class="reading-text"><view v-for="(paragraph,p) in article.paragraphs" :key="p" class="paragraph"><template v-if="showAllTranslations"><view v-for="(sentence,s) in paragraph" :key="s" class="sentence-translation-block"><text class="sentence sentence-tappable" @tap.stop="showSentenceTranslation(p,s)">{{ formatEnglish(sentence) }}</text><text v-if="article.sentenceTranslations?.[p]?.[s]" class="sentence-translation-line">{{ article.sentenceTranslations[p][s] }}</text></view></template><template v-else><text v-for="(sentence,s) in paragraph" :key="s" class="sentence sentence-tappable" @tap.stop="showSentenceTranslation(p,s)">{{ formatEnglish(sentence) }}{{ s < paragraph.length - 1 ? '\u00a0' : '' }}</text></template><text v-if="!showAllTranslations" class="paragraph-translation-toggle" :class="{active:paragraphTranslations[p]}" @tap.stop="toggleParagraphTranslation(p)">译</text><text v-if="paragraphTranslations[p]" class="translation-line paragraph-translation-reveal">{{ article.translations[p] }}</text></view></view>
      <view v-if="copyrightNote" class="copyright-note"><text>{{ copyrightNote }}</text></view>
      <view class="section-head"><text class="section-title">本文配套学习</text></view>
      <view class="learning-links"><view v-if="hasWords" class="learning-link" @tap="openWords"><view class="mini-icon gold">Aa</view><view><text class="card-title">本文重点词汇</text><text class="card-sub">{{ props.apiArticle.wordCount }} 个词条</text></view><text class="chevron">›</text></view><view v-if="props.apiArticle.hasGrammarAnalysis" class="learning-link" @tap="openGrammar"><view class="mini-icon lilac">文</view><view><text class="card-title">本文语法解析</text></view><text class="chevron">›</text></view><view v-if="hasQuestions" class="learning-link" @tap="openQuestions"><view class="mini-icon blue">✓</view><view><text class="card-title">阅读理解</text><text class="card-sub">{{ activePractice ? `已答 ${activePractice.answeredCount}/${activePractice.totalCount} 题` : `${props.apiArticle.questionCount} 道题` }}</text></view><text class="chevron">›</text></view></view>
      <view v-if="latestPractice" class="article-practice-result" @tap="openPracticeReport"><text>上次阅读理解</text><text>答对 {{ latestPractice.correctCount }}/{{ latestPractice.totalCount }} 题　›</text></view>
      <view class="reading-completion"><button class="primary-button" :class="{'reading-done':readingCompleted}" @tap="completeReading">{{ readingCompleted ? '✓ 已完成阅读' : '阅读完成' }}</button></view><FeedbackEntry v-if="apiArticle" target-type="reading" :target-id="apiArticle.id" :target-title="article.title" /><view class="bottom-spacer"></view>
    </view>
    <template #overlay><view v-if="readingCompleted && hasSentenceTranslations" class="reading-translation-float" :class="{active:showAllTranslations}" :aria-label="showAllTranslations ? '收起全文译文' : '显示全文译文'" @tap="showAllTranslations=!showAllTranslations"><text>{{ showAllTranslations ? '英' : '译' }}</text></view><view v-if="selectedSentence" class="translation-sheet-mask" :class="{'is-closing':sheetClosing}" @tap="closeSentenceTranslation"><view class="translation-sheet" @tap.stop><view class="translation-sheet-grabber"></view><view class="translation-sheet-heading"><text>句子翻译</text><text class="translation-sheet-close" @tap="closeSentenceTranslation">×</text></view><text class="translation-sheet-english">{{ selectedSentence.english }}</text><text class="translation-sheet-chinese">{{ selectedSentence.translation || '这句话的翻译暂未添加' }}</text></view></view></template>
  </StudyLayout>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import StudyLayout from './StudyLayout.vue'
import FeedbackEntry from './FeedbackEntry.vue'
import { readingVisual } from '../features/reading/reading-visual.js'
import { completeReadingOnServer, currentStudyProgress, refreshStudyProgress, requireStudyLogin } from '../services/study-progress-api.js'
import { practiceStatus } from '../services/study-progress-api.js'
import { getAuthSession } from '../services/auth.js'

const props = defineProps({source:{type:String,default:'article'},apiArticle:{type:Object,required:true},apiSeries:{type:Object,default:null}})
const isExternal = computed(() => props.source === 'external')
const article = computed(() => ({
  ...props.apiArticle,
  ...readingVisual(props.apiArticle),
  paragraphs:(props.apiArticle.body || []).map(paragraph => paragraph.sentences || []),
  translations:(props.apiArticle.body || []).map(paragraph => paragraph.translation || ''),
  sentenceTranslations:(props.apiArticle.body || []).map(paragraph => paragraph.sentenceTranslations || [])
}))
const hasQuestions = computed(() => Number(props.apiArticle.questionCount) > 0)
const hasWords = computed(() => Number(props.apiArticle.wordCount) > 0)
const paragraphTranslations = ref({})
const selectedSentence = ref(null)
const showAllTranslations = ref(false)
const sheetClosing = ref(false)
const hasSentenceTranslations = computed(() => Boolean(article.value?.sentenceTranslations?.some(paragraph => paragraph.some(translation => String(translation || '').trim().length > 0))))
const copyrightNote = computed(() => String(props.apiArticle?.rightsNote || props.apiSeries?.rightsNote || '').trim())
let sheetTimer
watch(() => article.value?.id, () => { paragraphTranslations.value = {}; selectedSentence.value = null; showAllTranslations.value = false; sheetClosing.value = false; clearTimeout(sheetTimer) })
const serverCompletion = ref(currentStudyProgress())
const savingCompletion = ref(false)
const readingCompleted = computed(() => Boolean(serverCompletion.value?.readingIds?.includes(Number(props.apiArticle.id))))
const toastMessage = ref('')
const latestPractice = ref(null)
const activePractice = ref(null)
let toastTimer
function syncServerCompletion() { serverCompletion.value = currentStudyProgress(); syncPractice() }
async function syncPractice() {
  if (!props.apiArticle || !getAuthSession()) { latestPractice.value = null; activePractice.value = null; return }
  const userId = getAuthSession().user?.id
  const readingId = props.apiArticle.id
  try {
    const status = await practiceStatus('reading', readingId)
    if (getAuthSession()?.user?.id !== userId || props.apiArticle?.id !== readingId) return
    latestPractice.value = status.latest
    activePractice.value = status.active
  } catch (_) {}
}
onMounted(() => {
  uni.$on('readEnglishStudyProgressUpdate', syncServerCompletion)
  uni.$on('readEnglishPracticeUpdate', syncPractice)
  refreshStudyProgress().then(syncServerCompletion).catch(() => {})
  syncPractice()
})
onUnmounted(() => { clearTimeout(toastTimer); clearTimeout(sheetTimer); uni.$off('readEnglishStudyProgressUpdate', syncServerCompletion); uni.$off('readEnglishPracticeUpdate', syncPractice) })
function formatEnglish(text) { return text.replace(/([’'])(?=[a-z])/gi, '$1\u2060') }
function toggleParagraphTranslation(index) { paragraphTranslations.value[index] = !paragraphTranslations.value[index] }
function showSentenceTranslation(paragraphIndex,sentenceIndex) {
  clearTimeout(sheetTimer)
  sheetClosing.value = false
  const english = article.value.paragraphs[paragraphIndex]?.[sentenceIndex] || ''
  const translation = article.value.sentenceTranslations?.[paragraphIndex]?.[sentenceIndex] || ''
  selectedSentence.value = {english,translation}
}
function closeSentenceTranslation() {
  if (!selectedSentence.value || sheetClosing.value) return
  sheetClosing.value = true
  sheetTimer = setTimeout(() => { selectedSentence.value = null; sheetClosing.value = false }, 220)
}
function openWords() { uni.navigateTo({url:'/pages/vocab/list?readingId=' + encodeURIComponent(article.value.id)}) }
function openGrammar() { uni.navigateTo({url:'/pages/reading/grammar?readingId=' + encodeURIComponent(article.value.id)}) }
function openQuestions() { uni.navigateTo({url:'/pages/reading/questions?readingId=' + encodeURIComponent(article.value.id)}) }
function openPracticeReport() { if (latestPractice.value) uni.navigateTo({ url: '/pages/practice/result?id=' + latestPractice.value.id }) }
async function completeReading() {
  if (readingCompleted.value || savingCompletion.value) return
  if (!requireStudyLogin(completeReading)) return
  savingCompletion.value = true
  try {
    await completeReadingOnServer(props.apiArticle.id)
    syncServerCompletion()
    toastMessage.value = '阅读完成，已加入最近学习'
  } catch (error) { toastMessage.value = error.message || '保存失败，请重试' }
  finally { savingCompletion.value = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastMessage.value = '' }, 2200) }
}
</script>

<style scoped>
.article-practice-result{display:flex;justify-content:space-between;align-items:center;gap:16rpx;margin-top:18rpx;padding:22rpx 25rpx;border-radius:20rpx;background:#eef5ff;color:#577394;font-size:23rpx}.article-practice-result text:last-child{color:#3978ef;font-weight:650}
</style>
