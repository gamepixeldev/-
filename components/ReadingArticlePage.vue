<template>
  <StudyLayout title="文章精读" :theme-class="isExternal ? 'external-theme' : ''" :toast="toastMessage">
    <view class="page article-page">
      <view class="article-heading"><text class="eyebrow">{{ article.level }}　·　{{ article.minutes }} MIN READ</text><text class="large-title">{{ article.title }}</text><text v-if="!isExternal" class="article-translation">{{ article.translation }}</text></view>
      <view class="story-banner" :class="[article.theme, {'has-detail-image': article.detailImageUrl}]"><image v-if="article.detailImageUrl" class="story-cover-image" :src="article.detailImageUrl" mode="aspectFill" /><template v-else><text class="story-emoji">{{ article.icon }}</text><text class="story-banner-title">{{ article.title }}</text></template></view>
      <view class="reading-text"><view v-for="(paragraph,p) in article.paragraphs" :key="p" class="paragraph"><template v-if="showAllTranslations"><view v-for="(sentence,s) in paragraph" :key="s" class="sentence-translation-block"><text class="sentence sentence-tappable" @tap.stop="showSentenceTranslation(p,s)">{{ formatEnglish(sentence) }}</text><text v-if="article.sentenceTranslations?.[p]?.[s]" class="sentence-translation-line">{{ article.sentenceTranslations[p][s] }}</text></view></template><template v-else><text v-for="(sentence,s) in paragraph" :key="s" class="sentence sentence-tappable" @tap.stop="showSentenceTranslation(p,s)">{{ formatEnglish(sentence) }}{{ s < paragraph.length - 1 ? '\u00a0' : '' }}</text></template><text v-if="!showAllTranslations" class="paragraph-translation-toggle" :class="{active:paragraphTranslations[p]}" @tap.stop="toggleParagraphTranslation(p)">译</text><text v-if="paragraphTranslations[p]" class="translation-line paragraph-translation-reveal">{{ article.translations[p] }}</text></view></view>
      <view v-if="copyrightNote" class="copyright-note"><text>{{ copyrightNote }}</text></view>
      <view class="section-head"><text class="section-title">本文配套学习</text></view>
      <view class="learning-links"><view class="learning-link" @tap="openWords"><view class="mini-icon gold">Aa</view><view><text class="card-title">本文重点词汇</text><text class="card-sub">{{ props.apiArticle ? props.apiArticle.wordCount : article.words.length }} 个词条</text></view><text class="chevron">›</text></view><view v-if="!props.apiArticle || props.apiArticle.hasGrammarAnalysis" class="learning-link" @tap="openGrammar"><view class="mini-icon lilac">文</view><view><text class="card-title">本文语法解析</text></view><text class="chevron">›</text></view><view class="learning-link" @tap="openQuestions"><view class="mini-icon blue">✓</view><view><text class="card-title">阅读理解</text><text class="card-sub">{{ props.apiArticle ? props.apiArticle.questionCount : article.questions.length }} 道题</text></view><text class="chevron">›</text></view></view>
      <view class="reading-completion"><button class="primary-button" :class="{'reading-done':readingCompleted}" @tap="completeReading">{{ readingCompleted ? '✓ 已完成阅读' : '阅读完成' }}</button></view><view class="bottom-spacer"></view>
    </view>
    <template #overlay><view v-if="readingCompleted && hasSentenceTranslations" class="reading-translation-float" :class="{active:showAllTranslations}" :aria-label="showAllTranslations ? '收起全文译文' : '显示全文译文'" @tap="showAllTranslations=!showAllTranslations"><text>{{ showAllTranslations ? '英' : '译' }}</text></view><view v-if="selectedSentence" class="translation-sheet-mask" :class="{'is-closing':sheetClosing}" @tap="closeSentenceTranslation"><view class="translation-sheet" @tap.stop><view class="translation-sheet-grabber"></view><view class="translation-sheet-heading"><text>句子翻译</text><text class="translation-sheet-close" @tap="closeSentenceTranslation">×</text></view><text class="translation-sheet-english">{{ selectedSentence.english }}</text><text class="translation-sheet-chinese">{{ selectedSentence.translation || '这句话的翻译暂未添加' }}</text></view></view></template>
  </StudyLayout>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import StudyLayout from './StudyLayout.vue'
import { resolveReadingContext } from '../features/reading/reading-context.js'
import { readingVisual } from '../features/reading/reading-visual.js'
import { loadReadingCompletion, loadRecentItems, saveReadingCompletion, saveRecentItem } from '../services/study-records.js'
import { completeReadingOnServer, currentStudyProgress, refreshStudyProgress, requireStudyLogin } from '../services/study-progress-api.js'

const props = defineProps({source:{type:String,default:'article'},item:{type:Number,default:0},chapter:{type:Number,default:0},apiArticle:{type:Object,default:null},apiSeries:{type:Object,default:null}})
const context = computed(() => resolveReadingContext(props.source, props.item, props.chapter))
const isExternal = computed(() => context.value.isExternal)
const seriesIndex = computed(() => context.value.seriesIndex)
const series = computed(() => props.apiSeries || context.value.series)
const chapterIndex = computed(() => props.apiArticle?.chapterNo ? Number(props.apiArticle.chapterNo) - 1 : context.value.chapterIndex)
const articleIndex = computed(() => context.value.articleIndex)
const article = computed(() => props.apiArticle ? {
  ...props.apiArticle,
  ...readingVisual(props.apiArticle),
  paragraphs:(props.apiArticle.body || []).map(paragraph => paragraph.sentences || []),
  translations:(props.apiArticle.body || []).map(paragraph => paragraph.translation || ''),
  sentenceTranslations:(props.apiArticle.body || []).map(paragraph => paragraph.sentenceTranslations || [])
} : context.value.article)
const paragraphTranslations = ref({})
const selectedSentence = ref(null)
const showAllTranslations = ref(false)
const sheetClosing = ref(false)
const hasSentenceTranslations = computed(() => Boolean(article.value?.sentenceTranslations?.some(paragraph => paragraph.some(translation => String(translation || '').trim().length > 0))))
const copyrightNote = computed(() => String(props.apiArticle?.rightsNote || props.apiSeries?.rightsNote || '').trim())
let sheetTimer
watch(() => article.value?.id, () => { paragraphTranslations.value = {}; selectedSentence.value = null; showAllTranslations.value = false; sheetClosing.value = false; clearTimeout(sheetTimer) })
const completion = ref(loadReadingCompletion())
const serverCompletion = ref(currentStudyProgress())
const savingCompletion = ref(false)
const completionKey = computed(() => isExternal.value ? (props.apiArticle ? 'external:' + props.apiArticle.seriesId + ':' + props.apiArticle.id : 'external:' + series.value.id + ':' + chapterIndex.value) : 'article:' + article.value.id)
const readingCompleted = computed(() => props.apiArticle ? Boolean(serverCompletion.value?.readingIds?.includes(Number(props.apiArticle.id))) : Boolean(completion.value[completionKey.value]))
const toastMessage = ref('')
let toastTimer
function syncServerCompletion() { serverCompletion.value = currentStudyProgress() }
onMounted(() => {
  uni.$on('readEnglishStudyProgressUpdate', syncServerCompletion)
  refreshStudyProgress().then(syncServerCompletion).catch(() => {})
})
onUnmounted(() => { clearTimeout(toastTimer); clearTimeout(sheetTimer); uni.$off('readEnglishStudyProgressUpdate', syncServerCompletion) })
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
function contextQuery() { return props.apiArticle ? '?readingId=' + encodeURIComponent(article.value.id) : isExternal.value ? '?item=' + seriesIndex.value + '&source=external&series=' + seriesIndex.value + '&chapter=' + chapterIndex.value : '?item=' + articleIndex.value }
function openWords() { uni.navigateTo({url:props.apiArticle ? '/pages/vocab/list?readingId=' + encodeURIComponent(article.value.id) : isExternal.value ? '/pages/vocab/list?source=external&series=' + seriesIndex.value + '&chapter=' + chapterIndex.value : '/pages/vocab/list?article=' + articleIndex.value}) }
function openGrammar() { uni.navigateTo({url:'/pages/reading/grammar' + contextQuery()}) }
function openQuestions() { uni.navigateTo({url:'/pages/reading/questions' + contextQuery()}) }
async function completeReading() {
  if (readingCompleted.value || savingCompletion.value) return
  if (props.apiArticle) {
    if (!requireStudyLogin(completeReading)) return
    savingCompletion.value = true
    try {
      await completeReadingOnServer(props.apiArticle.id)
      syncServerCompletion()
      toastMessage.value = '阅读完成，已加入最近学习'
    } catch (error) { toastMessage.value = error.message || '保存失败，请重试' }
    finally { savingCompletion.value = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastMessage.value = '' }, 2200) }
    return
  }
  completion.value = saveReadingCompletion(completion.value, completionKey.value)
  if (isExternal.value) saveRecentItem(loadRecentItems(), 'externalArticle', chapterIndex.value, article.value.title, (series.value.translation || series.value.title) + ' · 外刊阅读', props.apiArticle ? {seriesIndex:seriesIndex.value,chapterIndex:chapterIndex.value,seriesId:props.apiArticle.seriesId,chapterId:props.apiArticle.id} : {seriesIndex:seriesIndex.value,chapterIndex:chapterIndex.value})
  else if (props.apiArticle) saveRecentItem(loadRecentItems(), 'apiArticle', article.value.id, article.value.title, article.value.translation + ' · 精读文章', {articleId:article.value.id})
  else saveRecentItem(loadRecentItems(), 'article', articleIndex.value, article.value.title, article.value.translation + ' · 精读文章')
  toastMessage.value = '阅读完成，已加入最近学习'
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toastMessage.value = '' }, 1800)
}
</script>
