<template>
  <StudyLayout v-if="ready" title="拼写练习" immersive :step="apiWord?apiWordPosition+1:spellIndex+1" :total="apiWord?apiWordIds.length:spellWords.length" :toast="toastMessage" :back-action="exitSpelling">
    <view class="page spell-page"><view class="progress-row"><view class="progress-track"><view class="progress-fill" :style="{width:progressPercent + '%'}"></view></view></view><view class="spell-prompt"><text class="eyebrow">根据中文释义拼出单词</text><view v-if="currentWord.senses?.length" class="spell-senses"><text v-for="(sense,index) in currentWord.senses" :key="index">{{ sense.partOfSpeech }}　{{ sense.meaning }}</text></view><text v-else class="spell-meaning">{{ currentWord.pos }}　{{ currentWord.meaning }}</text><text class="hint-link" @tap="requestAnswerHint">需要提示？</text></view><view class="card spelling-card"><view class="letter-slots"><view v-for="(letter,i) in slots" :key="i" class="letter-slot" :class="{'answer-correct':checked && letter === currentWord.word.toLowerCase()[i],'answer-wrong':checked && letter !== currentWord.word.toLowerCase()[i]}" @tap="removeLetter(i)">{{ letter || '' }}</view></view><view class="letter-bank"><button v-for="(letter,i) in letterBank" :key="i" class="letter-key" :disabled="usedLetters.includes(i) || answered" @tap="addLetter(i)">{{ letter }}</button></view><view v-if="checked" class="explanation" :class="{'feedback-wrong':!correct}"><text class="explanation-title">{{ correct ? (from === 'worddetail' ? '拼写正确，本词已学完！' : '拼写正确！') : '标红的字母位置不对，调整后再试' }}</text><text v-if="correct" class="explanation-text">{{ currentWord.word }}　{{ currentWord.meaning }}</text></view></view><view class="bottom-action"><button class="primary-button" @tap="checkOrNext">{{ actionLabel }}</button></view></view>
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
import { words } from '../index/learning-data.js'
import { dailyWordIndexes, localDayKey } from '../../config/daily-words.js'
import { scopedWords, nextWordIndex, studyWordIndexes, wordStudyQuery } from '../../features/vocab/word-scope.js'
import { finishWordStudyStep, advanceWordStudy } from '../../features/vocab/word-navigation.js'
import { useRewardedHint } from '../../composables/useRewardedHint.js'
import { readingApi } from '../../services/reading-api.js'
import { completeWordOnServer, requireStudyLogin } from '../../services/study-progress-api.js'
defineOptions({ inheritAttrs: false })
const ready = ref(false)
const loadError = ref('')
const item = ref(0)
const from = ref('wordlist')
const articleIndex = ref(-1)
const seriesIndex = ref(-1)
const source = ref('article')
const chapterIndex = ref(0)
const readingId = ref('')
const apiWordId = ref('')
const apiWordIds = ref([])
const apiWordPosition = ref(0)
const apiWord = ref(null)
const dailyStudy = ref(false)
const studyDate = ref('')
const spellIndex = ref(0)
const spellWords = computed(() => {
  if (from.value === 'worddetail') return [words[item.value] || words[0]]
  if (from.value === 'today') return dailyWordIndexes(studyDate.value || localDayKey(),words.length).map(index => words[index])
  if (from.value === 'articlewordlist') return scopedWords(source.value,articleIndex.value,seriesIndex.value,chapterIndex.value).words
  return words
})
const currentWord = computed(() => apiWord.value ? {...(words[item.value]||words[0]),word:apiWord.value.headword,ipa:apiWord.value.ipa,pos:apiWord.value.partOfSpeech,meaning:apiWord.value.meaning,senses:apiWord.value.senses||[],frequency:apiWord.value.frequencyLabel} : spellWords.value[spellIndex.value] || words[0])
const context = computed(() => ({dailyStudy:dailyStudy.value,studyDate:studyDate.value || localDayKey(),source:source.value,articleIndex:articleIndex.value,seriesIndex:seriesIndex.value,chapterIndex:chapterIndex.value}))
const slots = ref([])
const letterBank = ref([])
const usedLetters = ref([])
const answered = ref(false)
const checked = ref(false)
const correct = ref(false)
const toastMessage = ref('')
const savingWord = ref(false)
const attemptId = ref('')
const progressPercent = computed(() => apiWord.value ? (apiWordPosition.value + (answered.value && correct.value ? 1 : 0)) / Math.max(apiWordIds.value.length,1) * 100 : spellWords.value.length ? (spellIndex.value + (answered.value && correct.value ? 1 : 0)) / spellWords.value.length * 100 : 0)
const nextIndex = computed(() => nextWordIndex(item.value,context.value))
const actionLabel = computed(() => {
  if (!answered.value) return '检查拼写'
  if (from.value === 'worddetail') {
    if (apiWord.value && apiWordPosition.value < apiWordIds.value.length - 1) return '下一个单词'
    if (nextIndex.value >= 0) return '下一个单词'
    if (dailyStudy.value) return '完成今日学习'
    if (source.value === 'external') return '完成本章词汇'
    if (articleIndex.value >= 0) return '完成本文词汇'
    return '完成本轮学习'
  }
  return apiWord.value && from.value === 'today' ? (apiWordPosition.value < apiWordIds.value.length - 1 ? '下一个单词' : '完成今日拼写') : spellIndex.value < spellWords.value.length - 1 ? '下一个单词' : from.value === 'today' ? '完成今日拼写' : '完成练习'
})
const { request } = useRewardedHint()
let toastTimer
onLoad(options => {
  from.value = options.from || 'wordlist'
  item.value = Number(['worddetail','today'].includes(from.value) ? options.item || 0 : options.series || options.item || 0)
  articleIndex.value = options.article === undefined ? -1 : Number(options.article)
  seriesIndex.value = options.series === undefined ? -1 : Number(options.series)
  source.value = options.source || 'article'
  chapterIndex.value = Number(options.chapter || 0)
  dailyStudy.value = options.study === 'daily'
  studyDate.value = options.day || ''
  if (options.apiWordId) { readingId.value=options.readingId||'';apiWordId.value=options.apiWordId;apiWordIds.value=(options.apiWordIds||'').split(',').filter(Boolean);apiWordPosition.value=Math.max(0,Number(options.apiWordPosition||0));readingApi.word(apiWordId.value).then(word=>{apiWord.value=word;spellIndex.value=apiWordPosition.value;setupSpell();ready.value=true}).catch(error=>{loadError.value=error.message||'单词加载失败'});return }
  uni.switchTab({url:'/pages/vocab/index'})
})
onUnmounted(() => clearTimeout(toastTimer))
function toast(message) { toastMessage.value = message; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastMessage.value = '' },1800) }
function setupSpell() { const answer = currentWord.value.word.toLowerCase(); slots.value = Array(answer.length).fill(''); letterBank.value = answer.split('').sort(() => Math.random() - .5); usedLetters.value = []; answered.value = false; correct.value = false; checked.value = false; attemptId.value = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) }
function addLetter(index) { if (usedLetters.value.includes(index) || answered.value) return; const empty = slots.value.indexOf(''); if (empty < 0) return; slots.value[empty] = letterBank.value[index]; usedLetters.value.push(index); checked.value = false }
function removeLetter(index) { if (answered.value || !slots.value[index]) return; const letter = slots.value[index]; const bankIndex = letterBank.value.findIndex((entry,i) => entry === letter && usedLetters.value.includes(i)); if (bankIndex >= 0) usedLetters.value = usedLetters.value.filter(i => i !== bankIndex); slots.value[index] = ''; checked.value = false }
async function checkOrNext() {
  if (savingWord.value) return
  if (!answered.value) {
    if (slots.value.includes('')) { toast('请先填完所有字母'); return }
    correct.value = slots.value.join('') === currentWord.value.word.toLowerCase()
    checked.value = true
    if (correct.value && from.value === 'worddetail' && !requireStudyLogin(checkOrNext)) return
    if (correct.value && apiWord.value && from.value === 'worddetail') {
      if (!requireStudyLogin(checkOrNext)) return
      savingWord.value = true
      try {
        await completeWordOnServer({wordId:Number(apiWord.value.id),sourceKind:readingId.value?'reading':dailyStudy.value?'daily':'independent',readingItemId:readingId.value?Number(readingId.value):null,planDate:dailyStudy.value?studyDate.value:null,requestId:attemptId.value})
        answered.value = true
      } catch (error) { toast(error.message || '进度保存失败，请重试') }
      finally { savingWord.value = false }
    } else {
      answered.value = correct.value
    }
    return
  }
  if (from.value === 'worddetail') {
    if (apiWord.value) {
      const nextPosition=apiWordPosition.value+1
      if (apiWordIds.value[nextPosition]) { const nextId=apiWordIds.value[nextPosition];const url='/pages/vocab/detail?item=0&readingId='+encodeURIComponent(readingId.value)+'&apiWordId='+encodeURIComponent(nextId)+'&apiWordIds='+encodeURIComponent(apiWordIds.value.join(','))+'&apiWordPosition='+nextPosition+(dailyStudy.value?'&study=daily&day='+studyDate.value:'');const pages=getCurrentPages();uni.navigateBack({delta:Math.min(2,pages.length-1),success:()=>setTimeout(()=>uni.navigateTo({url}),120),fail:()=>uni.redirectTo({url})});return }
      finishWordStudyStep();return
    }
    if (nextIndex.value >= 0) advanceWordStudy(item.value,nextIndex.value,'/pages/vocab/detail?item=' + nextIndex.value + wordStudyQuery(context.value))
    else finishWordStudyStep()
    return
  }
  if (apiWord.value && from.value === 'today') {
    const nextPosition = apiWordPosition.value + 1
    if (nextPosition < apiWordIds.value.length) {
      try { apiWord.value = await readingApi.word(apiWordIds.value[nextPosition]); apiWordPosition.value = nextPosition; setupSpell() }
      catch (error) { toast(error.message || '下一个单词加载失败') }
    } else { toast('拼写练习完成'); uni.navigateBack({fail:() => uni.switchTab({url:'/pages/vocab/index'})}) }
    return
  }
  if (spellIndex.value < spellWords.value.length - 1) { spellIndex.value++; setupSpell(); return }
  toast('拼写练习完成')
  const fallback = from.value === 'today' ? '/pages/vocab/index' : from.value === 'articlewordlist' && source.value === 'external' ? '/pages/vocab/list?source=external&series=' + seriesIndex.value + '&chapter=' + chapterIndex.value : from.value === 'articlewordlist' ? '/pages/vocab/list?article=' + articleIndex.value : '/pages/vocab/list'
  uni.navigateBack({fail:() => fallback === '/pages/vocab/index' ? uni.switchTab({url:fallback}) : uni.redirectTo({url:fallback})})
}
function exitSpelling() { if (from.value === 'worddetail') finishWordStudyStep(); else uni.navigateBack({fail:() => uni.switchTab({url:'/pages/vocab/index'})}) }
function requestAnswerHint() { const word = currentWord.value.word; request({kind:'spell',answer:word,isCurrent:() => currentWord.value.word === word}) }
</script>
