<template>
  <StudyLayout v-if="ready" title="拼写练习" theme-class="word-paper-theme" immersive :step="apiWordPosition+1" :total="apiWordIds.length" :toast="toastMessage" :back-action="exitSpelling">
    <view class="page spell-page"><view class="progress-row"><view class="progress-track"><view class="progress-fill" :style="{width:progressPercent + '%'}"></view></view></view><view class="spell-prompt"><text class="eyebrow">根据中文释义拼出单词</text><view v-if="currentWord.senses?.length" class="spell-senses"><text v-for="(sense,index) in currentWord.senses" :key="index">{{ sense.partOfSpeech }}　{{ sense.meaning }}</text></view><text v-else class="spell-meaning">{{ currentWord.pos }}　{{ currentWord.meaning }}</text><text class="hint-link" @tap="requestAnswerHint">需要提示？</text></view><view class="card spelling-card"><view class="letter-slots"><template v-for="(token,i) in answerTokens" :key="token.id"><view v-if="token.type === 'letter'" class="letter-slot" :class="{'answer-correct':checked && positions[i],'answer-wrong':checked && !positions[i]}" @tap="removeLetter(i)">{{ slotLabel(i) }}</view><view v-else class="fixed-separator" :class="{'space-separator':token.type === 'space','ellipsis-separator':token.type === 'ellipsis','punctuation-separator':token.type === 'punctuation'}">{{ token.type === 'space' ? '空格' : token.value }}</view></template></view><view class="letter-bank"><button v-for="token in letterBank" :key="token.id" class="letter-key" :disabled="usedLetters.includes(token.id) || answered" @tap="addLetter(token.id)">{{ token.value }}</button></view><view v-if="checked" class="explanation" :class="{'feedback-wrong':!correct}"><text class="explanation-title">{{ correct ? (from === 'worddetail' ? '拼写正确，本词已学完！' : '拼写正确！') : '标红的字母位置不对，调整后再试' }}</text><text v-if="correct" class="explanation-text">{{ currentWord.word }}　{{ currentWord.meaning }}</text></view></view><view class="spell-action"><button class="primary-button" @tap="checkOrNext">{{ actionLabel }}</button></view></view>
    <RewardedHintAnswer :model="answerModal" @close="closeAnswerModal" />
  </StudyLayout>
  <StudyLayout v-else title="拼写练习"><view class="page"><view class="card word-empty"><text class="card-title">{{ loadError || '正在加载单词…' }}</text></view></view></StudyLayout>
</template>
<style scoped>
.spell-page{background:linear-gradient(180deg,#f6efdf 0%,#f9f4e8 45%,#f8f3e8 100%)}
.spell-page .progress-track{height:13rpx;background:#e6dcc7}
.spell-page .progress-fill{background:#b9c66f}
.spell-page .eyebrow{color:#947452}
.spell-page .spell-prompt{padding:26rpx 8rpx 30rpx}
.spell-page .spell-meaning,.spell-page .spell-senses{color:#68452e}
.spell-page .hint-link{align-self:center;padding:9rpx 18rpx;border-radius:18rpx;background:#edf0d4;color:#70502e;font-size:22rpx}
.spell-page .spelling-card{flex:none;min-height:300rpx;margin-top:0;padding:34rpx 24rpx;border:2rpx solid #d8b86d;border-radius:26rpx;background:linear-gradient(145deg,#fffdf7,#f9efda);box-shadow:0 6rpx 0 #eadbbd,0 12rpx 22rpx rgba(104,67,37,.07)}
.spell-page .letter-slots{gap:12rpx;margin-bottom:40rpx}
.spell-page .letter-slot{display:flex;align-items:center;justify-content:center;width:68rpx;min-width:68rpx;height:68rpx;border:2rpx solid #dfc99f;border-radius:17rpx;background:#fffaf0;color:#673e26;font-size:32rpx;line-height:1;font-weight:750;box-shadow:0 3rpx 0 #eee1c9}
.spell-page .letter-slot.answer-correct{border-color:#8eaa65;background:#eef2dc;color:#536b3c;box-shadow:0 3rpx 0 #dfe7c8}
.spell-page .letter-slot.answer-wrong{border-color:#d68072;background:#fbece5;color:#a64f45;box-shadow:0 3rpx 0 #f0d8ce}
.spell-page .letter-bank{gap:15rpx}
.spell-page .letter-key{min-width:74rpx;height:78rpx;border:2rpx solid #d9bd83;border-radius:19rpx;background:#fffaf0;color:#68452e;font-size:31rpx;line-height:72rpx;box-shadow:0 6rpx 0 #e7d5b2}
.spell-page .letter-key[disabled]{border-color:#e8dfcd;background:#f2eee4;color:#b6a994;box-shadow:0 4rpx 0 #e9e1d2;opacity:.58}
.spell-page .fixed-separator{display:flex;flex:none;align-items:center;justify-content:center;height:68rpx;color:#98744f;font-size:30rpx;font-weight:700}
.spell-page .space-separator{min-width:70rpx;padding:0 8rpx;border:1rpx dashed #d9bd83;border-radius:12rpx;background:#f5edda;font-size:17rpx;font-weight:600;letter-spacing:1rpx}
.spell-page .ellipsis-separator{min-width:58rpx;letter-spacing:-3rpx}
.spell-page .punctuation-separator{min-width:30rpx}
.spell-page .explanation{border:1rpx solid #d1d9ae;background:#eff2df;color:#617044}
.spell-page .explanation.feedback-wrong{border-color:#e2c2a4;background:#fbefe2}
.spell-action{margin:30rpx 0 18rpx}
.spell-action .primary-button{background:#c4ce75;color:#653b24;box-shadow:0 7rpx 16rpx rgba(137,148,65,.22)}
.spell-action .primary-button:active{background:#b4c05f}
.spell-senses{display:flex;flex-direction:column;gap:7rpx;font-size:27rpx;line-height:1.45;color:#68452e}
:global(.word-paper-theme){background:#f6efdf!important}
:global(.word-paper-theme .status-spacer),:global(.word-paper-theme .topbar),:global(.word-paper-theme .practice-head){background:#f6efdf!important}
:global(.word-paper-theme .topbar){border-bottom-color:#e5d6b8!important}
:global(.word-paper-theme .top-title),:global(.word-paper-theme .practice-heading),:global(.word-paper-theme .back-arrow){color:#663b24!important}
:global(.word-paper-theme .page-scroll){background:#f8f3e8!important}
</style>
<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { finishWordStudyStep } from '../../features/vocab/word-navigation.js'
import { consumePendingWord, parseWordIds, setPendingWord } from '../../features/vocab/word-route.js'
import { useRewardedHint } from '../../composables/useRewardedHint.js'
import RewardedHintAnswer from '../../components/RewardedHintAnswer.vue'
import { readingApi } from '../../services/reading-api.js'
import { cachedVocabularyBook } from '../../services/vocabulary-book.js'
import { completeWordOnServer, requireStudyLogin } from '../../services/study-progress-api.js'
defineOptions({ inheritAttrs: false })
const ready = ref(false)
const loadError = ref('')
const from = ref('')
const readingId = ref('')
const apiWordId = ref('')
const apiWordIds = ref([])
const apiWordPosition = ref(0)
const apiWord = ref(null)
const dailyStudy = ref(false)
const studyDate = ref('')
const planId = ref('')
const questionRequestId = ref('')
const questionSessionId = ref('')
const currentWord = computed(() => ({word:apiWord.value?.headword || '',ipa:apiWord.value?.ipa || '',pos:apiWord.value?.partOfSpeech || '',meaning:apiWord.value?.meaning || '',senses:apiWord.value?.senses || []}))
const slots = ref([])
const answerTokens = ref([])
const letterBank = ref([])
const usedLetters = ref([])
const answered = ref(false)
const checked = ref(false)
const correct = ref(false)
const positions = ref([])
const toastMessage = ref('')
const savingWord = ref(false)
const attemptId = ref('')
const progressPercent = computed(() => (apiWordPosition.value + (answered.value && correct.value ? 1 : 0)) / Math.max(apiWordIds.value.length,1) * 100)
const actionLabel = computed(() => {
  if (!answered.value) return '检查拼写'
  if (from.value === 'worddetail') {
    if (apiWordPosition.value < apiWordIds.value.length - 1) return '下一个单词'
    if (dailyStudy.value) return '完成今日学习'
    if (readingId.value) return '完成本文词汇'
    return '完成学习'
  }
  return apiWordPosition.value < apiWordIds.value.length - 1 ? '下一个单词' : '完成今日拼写'
})
const { request, prepare: prepareHintConfig, answerModal, closeAnswer: closeAnswerModal } = useRewardedHint()
let toastTimer
onLoad(options => {
  prepareHintConfig().catch(() => {})
  if (!['today','worddetail'].includes(options.from)) { uni.switchTab({url:'/pages/vocab/index'}); return }
  from.value = options.from
  dailyStudy.value = options.study === 'daily'
  studyDate.value = options.day || ''
  planId.value = options.planId || ''
  questionRequestId.value = options.questionRequestId || ''
  questionSessionId.value = options.questionSessionId || ''
  readingId.value = options.readingId || ''
  apiWordId.value = options.apiWordId || ''
  apiWordIds.value = parseWordIds(options.apiWordIds)
  apiWordPosition.value = Math.max(0, Number(options.apiWordPosition || 0))
  if (!apiWordId.value) { uni.switchTab({url:'/pages/vocab/index'}); return }
  readingApi.word(apiWordId.value).then(word=>{apiWord.value=word;setupSpell();ready.value=true}).catch(error=>{loadError.value=error.message||'单词加载失败'})
})
onUnmounted(() => clearTimeout(toastTimer))
function toast(message) { toastMessage.value = message; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastMessage.value = '' },1800) }
function tokenizeAnswer(value) {
  const source = String(value || '').toLowerCase()
  const tokens = []
  for (let index = 0; index < source.length;) {
    const rest = source.slice(index)
    if (rest.startsWith('...') || source[index] === '…') {
      tokens.push({ value: '...', type: 'ellipsis' })
      index += source[index] === '…' ? 1 : 3
    } else if (/\s/.test(source[index])) {
      while (index < source.length && /\s/.test(source[index])) index++
      tokens.push({ value: ' ', type: 'space' })
    } else {
      const value = Array.from(source.slice(index))[0]
      tokens.push({ value, type: /^[a-z0-9]$/.test(value) ? 'letter' : 'punctuation' })
      index += value.length
    }
  }
  return tokens.map((token, id) => ({ ...token, id }))
}
function setupSpell() {
  answerTokens.value = tokenizeAnswer(apiWord.value?.headword || '')
  slots.value = answerTokens.value.map(token => token.type === 'letter' ? null : token.id)
  letterBank.value = answerTokens.value.filter(token => token.type === 'letter').sort(() => Math.random() - .5)
  usedLetters.value = []; answered.value = false; correct.value = false; checked.value = false; positions.value = []
  attemptId.value = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
}
function slotLabel(index) {
  const tokenId = slots.value[index]
  return tokenId === null ? '' : answerTokens.value[tokenId]?.value || ''
}
function addLetter(tokenId) {
  if (usedLetters.value.includes(tokenId) || answered.value) return
  const empty = slots.value.indexOf(null)
  if (empty < 0) return
  slots.value[empty] = tokenId
  usedLetters.value.push(tokenId)
  checked.value = false
}
function removeLetter(index) {
  if (answered.value || slots.value[index] === null) return
  const tokenId = slots.value[index]
  usedLetters.value = usedLetters.value.filter(id => id !== tokenId)
  slots.value[index] = null
  checked.value = false
}
async function checkOrNext() {
  if (savingWord.value) return
  if (!answered.value) {
    if (slots.value.includes(null)) { toast('请先填完所有字母'); return }
    try {
      const tokensById = new Map(answerTokens.value.map(token => [token.id, token]))
      const typed = slots.value.map(tokenId => tokensById.get(tokenId))
      correct.value = typed.every((token, index) => token?.value === answerTokens.value[index]?.value)
      positions.value = typed.map((token, index) => token?.value === answerTokens.value[index]?.value)
    } catch (error) { toast(error.message || '检查失败，请重试'); return }
    checked.value = true
    if (correct.value && from.value === 'worddetail') {
      if (!requireStudyLogin(checkOrNext)) return
      savingWord.value = true
      try {
        await completeWordOnServer({wordId:Number(apiWord.value.id),sourceKind:readingId.value?'reading':dailyStudy.value?'daily':'independent',readingItemId:readingId.value?Number(readingId.value):null,planDate:dailyStudy.value?studyDate.value:null,planId:dailyStudy.value && planId.value?Number(planId.value):null,questionRequestId:questionRequestId.value || null,questionSessionId:questionSessionId.value || null,requestId:attemptId.value})
        answered.value = true
      } catch (error) { toast(error.message || '进度保存失败，请重试') }
      finally { savingWord.value = false }
    } else {
      answered.value = correct.value
    }
    return
  }
  if (from.value === 'worddetail') {
    const nextPosition = apiWordPosition.value + 1
    if (apiWordIds.value[nextPosition]) {
      savingWord.value = true
      try {
        const word = await readingApi.word(apiWordIds.value[nextPosition], {planId: planId.value, bookId: cachedVocabularyBook(), readingId: readingId.value})
        setPendingWord({ word, position: nextPosition })
        const query = 'readingId=' + encodeURIComponent(readingId.value) + '&apiWordId=' + encodeURIComponent(apiWordIds.value[nextPosition]) + '&apiWordIds=' + encodeURIComponent(apiWordIds.value.join(',')) + '&apiWordPosition=' + nextPosition + (dailyStudy.value ? '&study=daily&day=' + encodeURIComponent(studyDate.value) + '&planId=' + encodeURIComponent(planId.value) : '')
        uni.redirectTo({ url: '/pages/vocab/detail?' + query, fail: () => { consumePendingWord(); savingWord.value = false; toast('页面切换失败，请重试') } })
      } catch (error) { savingWord.value = false; toast(error.message || '下一个单词加载失败') }
    } else finishWordStudyStep()
    return
  }
  if (from.value === 'today') {
    const nextPosition = apiWordPosition.value + 1
    if (nextPosition < apiWordIds.value.length) {
      try { apiWordId.value = apiWordIds.value[nextPosition]; apiWord.value = await readingApi.word(apiWordId.value); apiWordPosition.value = nextPosition; setupSpell() }
      catch (error) { toast(error.message || '下一个单词加载失败') }
    } else { toast('拼写练习完成'); uni.navigateBack({fail:() => uni.switchTab({url:'/pages/vocab/index'})}) }
    return
  }
}
function exitSpelling() { if (from.value === 'worddetail') finishWordStudyStep(); else uni.navigateBack({fail:() => uni.switchTab({url:'/pages/vocab/index'})}) }
function requestAnswerHint() { request({kind:'spell',answer:currentWord.value.word,isCurrent:() => Boolean(apiWord.value)}) }
</script>
