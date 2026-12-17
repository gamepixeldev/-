<template>
  <StudyLayout title="文章精读" :theme-class="isExternal ? 'external-theme' : ''" :toast="toastMessage">
    <view class="page article-page">
      <view class="article-heading"><text class="eyebrow">{{ article.level }}　·　{{ article.minutes }} MIN READ</text><text class="large-title">{{ article.title }}</text><text v-if="!isExternal" class="article-translation">{{ article.translation }}</text></view>
      <view class="story-banner" :class="[article.theme, {'has-detail-image': article.detailImageUrl}]"><image v-if="article.detailImageUrl" class="story-cover-image" :src="article.detailImageUrl" mode="aspectFill" /><template v-else><text class="story-emoji">{{ article.icon }}</text><text class="story-banner-title">{{ article.title }}</text></template></view>
      <view v-if="Boolean(apiArticle.narrationUrl) || hasSentenceAudio" class="listen-card">
        <view class="listen-main" @tap="toggleNarration()"><text class="listen-play">{{ narrationPlaying ? 'Ⅱ' : '▶' }}</text><view><text class="listen-title">文章朗读</text><text class="listen-caption">{{ narrationPlaying ? '正在播放' : '听原音 · 随文阅读' }}</text></view></view>
        <view v-if="hasCues" class="follow-entry" @tap="openFollow(0)"><view class="mic-icon"><view class="mic-capsule"></view><view class="mic-cradle"></view><view class="mic-stem"></view></view><text>逐句跟读</text></view>
        <text v-if="availableSpeeds.length > 1" class="speed-pill" @tap="cycleSpeed()">{{ speed }}×</text>
      </view>
      <view class="reading-text"><view v-for="(paragraph,p) in article.paragraphs" :key="p" class="paragraph"><template v-if="showAllTranslations"><view v-for="(sentence,s) in paragraph" :key="s" class="sentence-translation-block"><text class="sentence sentence-tappable" :class="{'sentence-playing':playing && activeSentence === flatIndex(p,s)}" @tap.stop="showSentenceTranslation(p,s)">{{ formatEnglish(sentence) }}</text><text v-if="article.sentenceTranslations?.[p]?.[s]" class="sentence-translation-line">{{ article.sentenceTranslations[p][s] }}</text></view></template><template v-else><text v-for="(sentence,s) in paragraph" :key="s" class="sentence sentence-tappable" :class="{'sentence-playing':playing && activeSentence === flatIndex(p,s)}" @tap.stop="showSentenceTranslation(p,s)">{{ formatEnglish(sentence) }}{{ s < paragraph.length - 1 ? '\u00a0' : '' }}</text></template><text v-if="!showAllTranslations" class="paragraph-translation-toggle" :class="{active:paragraphTranslations[p]}" @tap.stop="toggleParagraphTranslation(p)">译</text><text v-if="paragraphTranslations[p]" class="translation-line paragraph-translation-reveal">{{ article.translations[p] }}</text></view></view>
      <view v-if="copyrightNote" class="copyright-note"><text>{{ copyrightNote }}</text></view>
      <view class="section-head"><text class="section-title">本文配套学习</text></view>
      <view class="learning-links"><view v-if="hasWords" class="learning-link" @tap="openWords"><view class="mini-icon gold">Aa</view><view><text class="card-title">本文重点词汇</text><text class="card-sub">{{ props.apiArticle.wordCount }} 个词条</text></view><text class="chevron">›</text></view><view v-if="props.apiArticle.hasGrammarAnalysis" class="learning-link" @tap="openGrammar"><view class="mini-icon lilac">文</view><view><text class="card-title">本文语法解析</text></view><text class="chevron">›</text></view><view v-if="hasQuestions" class="learning-link" @tap="openQuestions"><view class="mini-icon blue">✓</view><view><text class="card-title">阅读理解</text><text class="card-sub">{{ activePractice ? `已答 ${activePractice.answeredCount}/${activePractice.totalCount} 题` : `${props.apiArticle.questionCount} 道题` }}</text></view><text class="chevron">›</text></view></view>
      <view v-if="latestPractice !== null" class="article-practice-result" @tap="openPracticeReport"><text>上次阅读理解</text><text>答对 {{ latestPractice.correctCount }}/{{ latestPractice.totalCount }} 题　›</text></view>
      <view class="reading-completion"><button class="primary-button" :class="{'reading-done':readingCompleted}" @tap="completeReading">{{ readingCompleted ? '✓ 已完成阅读' : '阅读完成' }}</button></view><FeedbackEntry target-type="reading" :target-id="apiArticle.id" :target-title="article.title" /><view class="bottom-spacer"></view>
    </view>
    <template #overlay><view v-if="readingCompleted && hasSentenceTranslations" class="reading-translation-float" :class="{active:showAllTranslations}" :aria-label="showAllTranslations ? '收起全文译文' : '显示全文译文'" @tap="showAllTranslations=!showAllTranslations"><text>{{ showAllTranslations ? '英' : '译' }}</text></view><view v-if="selectedSentence !== null" class="translation-sheet-mask" :class="{'is-closing':sheetClosing}" @tap="closeSentenceTranslation"><view class="translation-sheet" @tap.stop="ignoreTap"><view class="translation-sheet-grabber"></view><view class="translation-sheet-heading"><text>句子翻译</text><text class="translation-sheet-close" @tap="closeSentenceTranslation">×</text></view><text class="translation-sheet-english">{{ selectedSentence.english }}</text><text class="translation-sheet-chinese">{{ selectedSentence.translation || '这句话的翻译暂未添加' }}</text>
        <view v-if="hasCues" class="sheet-actions"><view class="original-action" :class="{'original-playing':originalPlaying}" @tap="toggleOriginal(selectedSentence.index)"><text class="play-glyph">{{ originalPlaying ? 'Ⅱ' : '▶' }}</text><text>{{ originalPlaying ? '停止原音' : '听原音' }}</text></view><view class="follow-chip" @tap="openFollow(selectedSentence.index)"><view class="mic-icon"><view class="mic-capsule"></view><view class="mic-cradle"></view><view class="mic-stem"></view></view><text>跟读</text></view></view></view></view>
      <view v-if="followIndex !== null" class="translation-sheet-mask" @tap="closeFollow"><view class="translation-sheet follow-sheet" @tap.stop="ignoreTap">
        <view class="translation-sheet-grabber"></view><view class="translation-sheet-heading"><text>逐句跟读 {{ followIndex + 1 }}/{{ flatSentences.length }}</text><text class="translation-sheet-close" @tap="closeFollow">×</text></view>
        <text class="translation-sheet-english">{{ flatSentences[followIndex]?.english }}</text>
        <view class="follow-actions"><view class="original-action" :class="{ 'original-playing': originalPlaying }" @tap="toggleOriginal(followIndex)"><text>{{ originalPlaying ? 'Ⅱ' : '▶' }}</text><text>{{ originalPlaying ? '停止原音' : '听原音' }}</text></view><view class="record-action" @tap="toggleRecording()"><view v-if="!recording" class="mic-icon"><view class="mic-capsule"></view><view class="mic-cradle"></view><view class="mic-stem"></view></view><text>{{ recording ? '■ 停止录音' : '开始跟读' }}</text></view><text v-if="recordedPath" @tap="playRecording()">▷ 回听</text></view>
        <view class="follow-nav"><text @tap="moveFollow(-1)">上一句</text><text @tap="moveFollow(1)">下一句 ›</text></view>
      </view></view></template>
  </StudyLayout>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { onHide } from '@dcloudio/uni-app'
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
const flatSentences = computed(() => article.value.paragraphs.flatMap((paragraph, p) => paragraph.map((english, s) => ({english, p, s}))))
const cues = computed(() => Array.isArray(props.apiArticle.narrationCues) ? props.apiArticle.narrationCues : [])
const sentenceAudio = computed(() => Array.isArray(props.apiArticle.sentenceAudio) ? props.apiArticle.sentenceAudio : [])
const hasSentenceAudio = computed(() => sentenceAudio.value.length === flatSentences.value.length && sentenceAudio.value.length > 0 && sentenceAudio.value.every(item => Boolean(item?.['1'])))
const hasCues = computed(() => hasSentenceAudio.value || (cues.value.length > 0 && cues.value.length === flatSentences.value.length))
const playing = ref(false), narrationPlaying = ref(false), activeSentence = ref(-1), speed = ref(1)
const availableSpeeds = computed(() => [0.75, 1, 1.25].filter(rate => rate === 1 || (hasSentenceAudio.value
  ? sentenceAudio.value.every(item => item?.[String(rate)])
  : props.apiArticle.narrationVariants?.[String(rate)])))
function narrationUrl(rate = 1) { return rate === 1 ? props.apiArticle.narrationUrl : props.apiArticle.narrationVariants?.[String(rate)] }
let fullNarration = false
const followIndex = ref(null), recording = ref(false), recordedPath = ref(''), originalPlaying = ref(false)
let originalRequest = false
let audio = null, recorder = null, recordingActive = false, segmentEnd = null
let segmentTimer = null, startupTimer = null, sequenceIndex = -1, sequenceMode = false
function flatIndex(p,s) { return flatSentences.value.findIndex(item => item.p === p && item.s === s) }
function clearAudioTimers() {
  clearTimeout(segmentTimer); clearTimeout(startupTimer)
  segmentTimer = null; startupTimer = null
}
function stopPlayback() {
  sequenceMode = false; sequenceIndex = -1
  clearAudioTimers()
  if (audio) {
    const old = audio; audio = null
    try { old.stop() } catch (_) {}
    try { old.destroy() } catch (_) {}
  }
  playing.value = false; narrationPlaying.value = false; originalPlaying.value = false; originalRequest = false; activeSentence.value = -1; segmentEnd = null; fullNarration = false
}
function startAudio(url, start = 0, end = null, rate = 1, narration = false) {
  if (!url) return
  stopPlayback()
  const context = uni.createInnerAudioContext()
  audio = context; segmentEnd = end; fullNarration = narration
  let prepared = false, started = false, seeking = false
  const finish = () => { if (audio === context) stopPlayback() }
  const beginSegment = () => {
    if (audio !== context || started) return
    started = true; seeking = false
    clearTimeout(startupTimer)
    if (end !== null) segmentTimer = setTimeout(finish, Math.max(0, (end - start) * 1000))
  }
  const prepare = () => {
    if (audio !== context || prepared) return
    prepared = true
    if (start > 0) {
      seeking = true
      context.pause()
      context.seek(start)
    }
  }
  context.onCanplay(prepare)
  if (typeof context.onSeeked === 'function') context.onSeeked(() => {
    if (audio !== context || !seeking) return
    seeking = false
    context.play()
  })
  context.onPlay(() => {
    if (audio !== context) return
    if (start > 0 && !prepared) { context.pause(); prepare(); return }
    if (seeking) return
    playing.value = true
    originalPlaying.value = originalRequest
    narrationPlaying.value = fullNarration || sequenceMode
    beginSegment()
  })
  context.onTimeUpdate(() => {
    if (audio !== context) return
    const time = Number(context.currentTime) || 0
    if (seeking && time >= start && time < (end ?? Infinity)) {
      seeking = false
      context.play()
    }
    if (started && end !== null && time >= end) { finish(); return }
    if (hasCues.value && narration && !hasSentenceAudio.value) {
      let index = 0
      for (let i = 0; i < cues.value.length; i++) { if (time * rate >= Number(cues.value[i])) index = i; else break }
      activeSentence.value = index
    }
  })
  context.onEnded(() => {
    if (audio !== context) return
    if (sequenceMode && sequenceIndex + 1 < sentenceAudio.value.length) {
      playSequence(sequenceIndex + 1)
    } else finish()
  })
  context.onError(() => {
    if (audio !== context) return
    finish(); uni.showToast({title:'音频暂时无法播放',icon:'none'})
  })
  startupTimer = setTimeout(() => {
    if (audio === context && !started) {
      finish(); uni.showToast({title:'音频定位失败，请重试',icon:'none'})
    }
  }, 12000)
  context.src = url
  // Some WeChat versions emit canplay only after play is requested.
  context.play()
}
function playSequence(index) {
  const url = sentenceAudio.value[index]?.[String(speed.value)] || sentenceAudio.value[index]?.['1']
  if (!url) { stopPlayback(); return }
  startAudio(url, 0, null, speed.value, true)
  sequenceMode = true; sequenceIndex = index; activeSentence.value = index
  if (playing.value) narrationPlaying.value = true
}
function toggleNarration() {
  if (hasSentenceAudio.value) {
    if (narrationPlaying.value && audio) { audio.pause(); playing.value = false; narrationPlaying.value = false; return }
    if (audio && sequenceMode) { audio.play(); return }
    playSequence(0); return
  }
  if (narrationPlaying.value && audio) { audio.pause(); playing.value = false; narrationPlaying.value = false; return }
  if (audio && fullNarration && segmentEnd === null) { audio.play(); return }
  startAudio(narrationUrl(speed.value), 0, null, speed.value, true)
}
function cycleSpeed() {
  if (hasSentenceAudio.value) {
    const rates = [0.75, 1, 1.25].filter(rate => rate === 1 || sentenceAudio.value.every(item => item?.[String(rate)]))
    const next = rates[(rates.indexOf(speed.value) + 1) % rates.length]
    if (next === speed.value) return
    const index = sequenceIndex
    const resume = sequenceMode && narrationPlaying.value
    stopPlayback(); speed.value = next
    if (resume && index >= 0) playSequence(index)
    return
  }
  const rates = availableSpeeds.value
  const previous = speed.value
  const next = rates[(rates.indexOf(previous) + 1) % rates.length]
  if (!next || next === previous) return
  const wasPlaying = narrationPlaying.value && fullNarration
  const originalTime = fullNarration ? (audio?.currentTime || 0) * previous : 0
  speed.value = next
  if (wasPlaying) startAudio(narrationUrl(next), originalTime / next, null, next, true)
  else if (fullNarration) stopPlayback()
}
function playSentence(index) {
  if (hasSentenceAudio.value) {
    const item = sentenceAudio.value[index]
    if (item) startAudio(item[String(speed.value)] || item['1'])
    return
  }
  if (!hasCues.value || index < 0 || index >= cues.value.length) return
  startAudio(props.apiArticle.narrationUrl, Number(cues.value[index]), index+1 < cues.value.length ? Number(cues.value[index+1]) : null)
}
function ignoreTap() {}
function toggleOriginal(index) {
  if (originalPlaying.value || originalRequest) { stopPlayback(); return }
  playSentence(index)
  if (audio) { originalRequest = true; originalPlaying.value = playing.value }
}
function openFollow(index) {
  if (!hasCues.value) return
  selectedSentence.value = null; sheetClosing.value = false
  stopPlayback(); recordedPath.value = ''; followIndex.value = index
}
function stopRecording() { if (recordingActive && recorder) { recordingActive = false; recorder.stop() }; recording.value = false }
function closeFollow() { stopRecording(); stopPlayback(); followIndex.value = null; recordedPath.value = '' }
function moveFollow(delta) {
  if (followIndex.value === null) return
  const next = followIndex.value + delta
  if (next < 0 || next >= flatSentences.value.length) return
  stopRecording(); stopPlayback(); recordedPath.value = ''; followIndex.value = next
}
function toggleRecording() {
  if (recording.value) { stopRecording(); return }
  // #ifdef MP-WEIXIN
  uni.authorize({scope:'scope.record', success:() => {
    if (followIndex.value === null || recordingActive) return
    stopPlayback(); recordedPath.value = ''
    if (!recorder) {
      recorder = uni.getRecorderManager()
      recorder.onStop(result => { recordingActive = false; recording.value = false; if (followIndex.value !== null) recordedPath.value = result.tempFilePath || '' })
      recorder.onError(() => { recordingActive = false; recording.value = false; uni.showToast({title:'录音失败，请检查麦克风权限',icon:'none'}) })
    }
    recordingActive = true; recording.value = true
    recorder.start({duration:60000, format:'mp3'})
  }, fail:() => uni.showModal({title:'需要麦克风权限',content:'请在小程序设置中允许使用麦克风后再跟读。',confirmText:'去设置',success:r=>{if(r.confirm)uni.openSetting()}}) })
  // #endif
  // #ifndef MP-WEIXIN
  uni.showToast({title:'请在微信小程序中使用跟读录音',icon:'none'})
  // #endif
}
function playRecording() { if (recordedPath.value) startAudio(recordedPath.value) }
onHide(() => { stopRecording(); stopPlayback() })
const hasQuestions = computed(() => Number(props.apiArticle.questionCount) > 0)
const hasWords = computed(() => Number(props.apiArticle.wordCount) > 0)
const paragraphTranslations = ref({})
const selectedSentence = ref(null)
const showAllTranslations = ref(false)
const sheetClosing = ref(false)
const hasSentenceTranslations = computed(() => Boolean(article.value?.sentenceTranslations?.some(paragraph => paragraph.some(translation => String(translation || '').trim().length > 0))))
const copyrightNote = computed(() => String(props.apiArticle?.rightsNote || props.apiSeries?.rightsNote || '').trim())
let sheetTimer
watch(() => article.value?.id, () => { stopRecording(); stopPlayback(); followIndex.value = null; recordedPath.value = ''; speed.value = 1; paragraphTranslations.value = {}; selectedSentence.value = null; showAllTranslations.value = false; sheetClosing.value = false; clearTimeout(sheetTimer) })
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
onUnmounted(() => { stopRecording(); stopPlayback(); clearTimeout(toastTimer); clearTimeout(sheetTimer); uni.$off('readEnglishStudyProgressUpdate', syncServerCompletion); uni.$off('readEnglishPracticeUpdate', syncPractice) })
function formatEnglish(text) { return text.replace(/([’'])(?=[a-z])/gi, '$1\u2060') }
function toggleParagraphTranslation(index) { paragraphTranslations.value[index] = !paragraphTranslations.value[index] }
function showSentenceTranslation(paragraphIndex,sentenceIndex) {
  clearTimeout(sheetTimer)
  sheetClosing.value = false
  const english = article.value.paragraphs[paragraphIndex]?.[sentenceIndex] || ''
  const translation = article.value.sentenceTranslations?.[paragraphIndex]?.[sentenceIndex] || ''
  selectedSentence.value = {english,translation,index:flatIndex(paragraphIndex,sentenceIndex)}
}
function closeSentenceTranslation() {
  if (!selectedSentence.value || sheetClosing.value) return
  if (originalRequest) stopPlayback()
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

.listen-card{display:flex;align-items:center;gap:14rpx;padding:18rpx 20rpx;margin:20rpx 0;border-radius:20rpx;background:#eaf0fc;color:#395b90}
.listen-main{display:flex;align-items:center;gap:14rpx;flex:1;min-width:0}
.listen-play{display:flex;align-items:center;justify-content:center;width:58rpx;height:58rpx;border-radius:50%;background:#527ee8;color:white;font-size:23rpx;flex:none}
.listen-title,.listen-caption{display:block}.listen-title{font-size:27rpx;font-weight:650}.listen-caption{font-size:20rpx;color:#7084a1;margin-top:3rpx}
.follow-entry,.speed-pill,.sheet-actions text,.follow-actions text,.follow-nav text{font-size:23rpx;color:#4269b2;white-space:nowrap}
.speed-pill{padding:7rpx 10rpx;border-radius:12rpx;background:#dce6fa}
.sentence-playing{background:#e1ebff;color:#365faa;border-radius:5rpx}
.sheet-actions,.follow-actions,.follow-nav{display:flex;gap:20rpx;align-items:center;margin-top:24rpx;flex-wrap:wrap}
.sheet-actions text,.follow-actions text{padding:12rpx 20rpx;border-radius:16rpx;background:#e8efff}
.follow-actions .record-action{background:#527ee8;color:#fff}
.follow-nav{justify-content:space-between;border-top:1px solid #e3e9f2;padding-top:18rpx}
.external-theme .listen-card{background:#f5e8d0;color:#795337}

.follow-entry,.follow-chip,.record-action{display:flex;align-items:center;justify-content:center;gap:9rpx;flex-shrink:0;min-height:64rpx;padding:0 15rpx;border-radius:16rpx;background:#dce7ff;color:#395fa8;font-size:24rpx;font-weight:650}
.mic-icon{position:relative;display:block;flex:none;width:32rpx;height:38rpx;color:inherit}
.mic-capsule{position:absolute;left:10rpx;top:1rpx;width:12rpx;height:23rpx;border:3rpx solid currentColor;border-radius:9rpx;box-sizing:border-box}
.mic-cradle{position:absolute;left:4rpx;top:12rpx;width:24rpx;height:17rpx;border:3rpx solid currentColor;border-top:0;border-radius:0 0 14rpx 14rpx;box-sizing:border-box}
.mic-stem{position:absolute;left:15rpx;top:28rpx;width:3rpx;height:7rpx;background:currentColor}
.mic-stem::after{content:'';position:absolute;left:-5rpx;bottom:0;width:13rpx;height:3rpx;border-radius:3rpx;background:currentColor}
.follow-chip{background:#e8efff}.record-action{background:#527ee8;color:white}
.external-theme .follow-entry{background:#ead8b6;color:#795337}

.follow-actions .original-action{display:flex;align-items:center;justify-content:center;gap:8rpx;min-height:64rpx;padding:0 20rpx;border-radius:16rpx;background:#e8efff;color:#4269b2}
.follow-actions .original-action text{padding:0;background:transparent;font-size:24rpx}
.follow-actions .original-playing{background:#d5e3ff;color:#315cad}

/* Keep button labels free of the standalone text chip styles. */
.follow-actions .record-action,.follow-actions .original-action{
  display:flex;align-items:center;justify-content:center;gap:8rpx;
  height:64rpx;min-height:64rpx;padding:0 20rpx;box-sizing:border-box;
  border-radius:16rpx;background:#e8efff;color:#4269b2;
  font-size:24rpx;font-weight:400
}
.follow-actions .record-action text,.follow-actions .original-action text,
.sheet-actions .follow-chip text{
  padding:0;background:transparent;border-radius:0;color:inherit;
  font-size:24rpx;font-weight:400;line-height:1.3
}
.follow-actions .record-action .mic-icon,.sheet-actions .follow-chip .mic-icon{
  width:25rpx;height:30rpx
}
.follow-actions .record-action .mic-capsule,.sheet-actions .follow-chip .mic-capsule{
  left:8rpx;top:1rpx;width:10rpx;height:18rpx;border-width:2rpx
}
.follow-actions .record-action .mic-cradle,.sheet-actions .follow-chip .mic-cradle{
  left:3rpx;top:9rpx;width:19rpx;height:14rpx;border-width:2rpx
}
.follow-actions .record-action .mic-stem,.sheet-actions .follow-chip .mic-stem{
  left:12rpx;top:22rpx;width:2rpx;height:6rpx
}
.follow-actions .record-action .mic-stem::after,.sheet-actions .follow-chip .mic-stem::after{
  left:-4rpx;width:10rpx;height:2rpx
}
.sheet-actions .follow-chip{min-height:64rpx;padding:0 20rpx;background:#e8efff;color:#4269b2}
.follow-actions .original-playing{background:#d5e3ff;color:#315cad}

.sheet-actions .follow-chip .mic-icon{width:20rpx;height:25rpx}
.sheet-actions .follow-chip .mic-capsule{left:6rpx;top:1rpx;width:8rpx;height:15rpx;border-width:2rpx}
.sheet-actions .follow-chip .mic-cradle{left:2rpx;top:8rpx;width:16rpx;height:11rpx;border-width:2rpx}
.sheet-actions .follow-chip .mic-stem{left:9rpx;top:18rpx;width:2rpx;height:5rpx}
.sheet-actions .follow-chip .mic-stem::after{left:-3rpx;width:8rpx;height:2rpx}
.sheet-actions .original-action{display:flex;align-items:center;justify-content:center;min-height:64rpx;padding:0 20rpx;border-radius:16rpx;background:#e8efff;color:#4269b2}
.sheet-actions .original-action text{padding:0;background:transparent;color:inherit;font-size:24rpx}
.sheet-actions .original-playing{background:#d5e3ff;color:#315cad}

.sheet-actions .original-action,.sheet-actions .follow-chip{
  display:flex;align-items:center;justify-content:center;gap:8rpx;
  height:64rpx;min-height:64rpx;padding:0 20rpx;box-sizing:border-box
}
.sheet-actions .original-action text,.sheet-actions .follow-chip text{
  font-size:26rpx;font-weight:500;line-height:1.3;
  color:inherit;padding:0;background:transparent
}
.sheet-actions .play-glyph{display:flex;align-items:center;justify-content:center;width:28rpx;height:32rpx}
.sheet-actions .follow-chip .mic-icon{width:28rpx;height:32rpx}
.sheet-actions .follow-chip .mic-capsule{left:9rpx;top:1rpx;width:10rpx;height:19rpx}
.sheet-actions .follow-chip .mic-cradle{left:4rpx;top:10rpx;width:20rpx;height:14rpx}
.sheet-actions .follow-chip .mic-stem{left:13rpx;top:23rpx;height:7rpx}
</style>
