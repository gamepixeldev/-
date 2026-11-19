<template>
  <StudyLayout v-if="ready" title="拼写练习" immersive :step="apiWordPosition+1" :total="apiWordIds.length" :toast="toastMessage" :back-action="exitSpelling">
    <view class="page spell-page"><view class="progress-row"><view class="progress-track"><view class="progress-fill" :style="{width:progressPercent + '%'}"></view></view></view><view class="spell-prompt"><text class="eyebrow">根据中文释义拼出单词</text><view v-if="currentWord.senses?.length" class="spell-senses"><text v-for="(sense,index) in currentWord.senses" :key="index">{{ sense.partOfSpeech }}　{{ sense.meaning }}</text></view><text v-else class="spell-meaning">{{ currentWord.pos }}　{{ currentWord.meaning }}</text><text class="hint-link" @tap="requestAnswerHint">需要提示？</text></view><view class="card spelling-card"><view class="letter-slots"><view v-for="(letter,i) in slots" :key="i" class="letter-slot" :class="{'answer-correct':checked && positions[i],'answer-wrong':checked && !positions[i]}" @tap="removeLetter(i)">{{ letter || '' }}</view></view><view class="letter-bank"><button v-for="(letter,i) in letterBank" :key="i" class="letter-key" :disabled="usedLetters.includes(i) || answered" @tap="addLetter(i)">{{ letter }}</button></view><view v-if="checked" class="explanation" :class="{'feedback-wrong':!correct}"><text class="explanation-title">{{ correct ? (from === 'worddetail' ? '拼写正确，本词已学完！' : '拼写正确！') : '标红的字母位置不对，调整后再试' }}</text><text v-if="correct" class="explanation-text">{{ currentWord.word }}　{{ currentWord.meaning }}</text></view></view><view class="bottom-action"><button class="primary-button" @tap="checkOrNext">{{ actionLabel }}</button></view></view>
    <RewardedHintAnswer :model="answerModal" @close="closeAnswerModal" />
  </StudyLayout>
  <StudyLayout v-else title="拼写练习"><view class="page"><view class="card word-empty"><text class="card-title">{{ loadError || '正在加载单词…' }}</text></view></view></StudyLayout>
</template>
<style scoped>
.spell-senses{display:flex;flex-direction:column;gap:7rpx;font-size:27rpx;line-height:1.45;color:#40536f}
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
function setupSpell() { const letters = [...String(apiWord.value?.headword || '').toLowerCase()]; slots.value = Array(letters.length).fill(''); letterBank.value = letters.sort(() => Math.random() - .5); usedLetters.value = []; answered.value = false; correct.value = false; checked.value = false; positions.value = []; attemptId.value = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) }
function addLetter(index) { if (usedLetters.value.includes(index) || answered.value) return; const empty = slots.value.indexOf(''); if (empty < 0) return; slots.value[empty] = letterBank.value[index]; usedLetters.value.push(index); checked.value = false }
function removeLetter(index) { if (answered.value || !slots.value[index]) return; const letter = slots.value[index]; const bankIndex = letterBank.value.findIndex((entry,i) => entry === letter && usedLetters.value.includes(i)); if (bankIndex >= 0) usedLetters.value = usedLetters.value.filter(i => i !== bankIndex); slots.value[index] = ''; checked.value = false }
async function checkOrNext() {
  if (savingWord.value) return
  if (!answered.value) {
    if (slots.value.includes('')) { toast('请先填完所有字母'); return }
    try {
      const answer = String(apiWord.value.headword || '').toLowerCase()
      const typed = slots.value.join('').toLowerCase()
      correct.value = typed === answer
      positions.value = [...typed].map((letter,index) => letter === [...answer][index])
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
