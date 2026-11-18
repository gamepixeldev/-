<template>
  <StudyLayout title="查找单词" @load-more="loadMore">
    <view class="page search-page">
      <view class="search-box"><view class="search-icon"></view><input v-model="query" class="search-input" placeholder="搜索英文单词或中文释义" placeholder-class="search-placeholder" confirm-type="search" maxlength="100" @input="scheduleSearch" @confirm="searchNow" /><view v-if="query" class="clear" @tap="clearSearch">×</view></view>
      <view v-if="currentLevel" class="scope-switch"><text :class="{active: !allLevels}" @tap="setScope(false)">{{ levelName }}</text><text :class="{active: allLevels}" @tap="setScope(true)">全部等级</text></view>
      <view class="section-head search-heading"><text class="section-title">{{ appliedQuery ? '搜索结果' : '全部单词' }}</text></view>
      <view v-if="items.length" class="search-results">
        <view class="results-list"><view v-for="(word, index) in items" :key="word.id" class="search-word" @tap="openWord(word)"><view class="letter-tile" :class="'tone-' + (index % 3)">{{ wordInitial(word.headword) }}</view><view class="word-copy"><view class="word-heading"><text class="word-main">{{ word.headword }}</text><text v-if="word.ipa" class="ipa">{{ word.ipa }}</text></view><view class="meaning-line"><text v-if="word.partOfSpeech" class="part-of-speech">{{ word.partOfSpeech }}</text><text class="word-sub">{{ word.meaning }}</text></view></view><text class="result-arrow">›</text></view></view>
        <view v-if="loading || page >= lastPage" class="list-status">{{ loading ? '正在加载…' : '已显示全部' }}</view>
      </view>
      <view v-else-if="loading" class="state">正在查找…</view>
      <view v-else-if="error" class="state"><view class="empty-icon">!</view><text class="state-title">单词暂时无法加载</text><text class="action" @tap="searchNow">重新加载　›</text></view>
      <view v-else class="state"><view class="empty-icon">Aa</view><text class="state-title">{{ appliedQuery ? (!allLevels && currentLevel ? '当前等级没有找到' : '暂未收录这个单词') : '暂无单词' }}</text><text v-if="appliedQuery" class="empty-query">{{ appliedQuery }}</text><button v-if="currentLevel && !allLevels" class="feedback-button" @tap="setScope(true)">查看全部等级</button><button v-else-if="appliedQuery" class="feedback-button" :disabled="submitting || submitted" @tap="submitMissing">{{ submitting ? '提交中…' : submitted ? '已提交反馈' : '反馈缺少这个词' }}</button></view>
    </view>
  </StudyLayout>
</template>
<script setup>
import { computed, ref, onUnmounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
import { cachedVocabularyLevel } from '../../services/vocabulary-preference.js'
const currentLevel = ref(cachedVocabularyLevel()), allLevels = ref(false), levels = ref([])
const levelName = computed(() => levels.value.find(level => Number(level.id) === currentLevel.value)?.name || '当前等级')
const query = ref(''), appliedQuery = ref(''), items = ref([]), page = ref(0), lastPage = ref(1), loading = ref(false), error = ref(''), submitting = ref(false), submitted = ref(false)
let timer, version = 0
onLoad(() => { readingApi.vocabularyLevels().then(result => { levels.value = result.items || [] }).catch(() => {}); searchNow() })
function setScope(all) { if (allLevels.value === all) return; allLevels.value = all; searchNow() }
onUnmounted(() => clearTimeout(timer))
function scheduleSearch() { clearTimeout(timer); version++; loading.value = true; error.value = ''; items.value = []; submitted.value = false; timer = setTimeout(searchNow, 350) }
function clearSearch() { query.value = ''; searchNow() }
function searchNow() { clearTimeout(timer); const current = ++version; appliedQuery.value = query.value.trim(); items.value = []; page.value = 0; lastPage.value = 1; submitted.value = false; fetchPage(current, 1) }
async function fetchPage(current, nextPage) {
  loading.value = true; error.value = ''
  try { const result = await readingApi.searchWords(appliedQuery.value, nextPage, allLevels.value ? 0 : currentLevel.value); if (current !== version) return; items.value = [...items.value, ...(result.items || [])]; page.value = result.page; lastPage.value = result.lastPage }
  catch (failure) { if (current === version) error.value = failure.message || '加载失败，请重试' }
  finally { if (current === version) loading.value = false }
}
function loadMore() { if (!loading.value && !error.value && page.value < lastPage.value) fetchPage(version, page.value + 1) }
function wordInitial(word) { return Array.from(String(word || '').trim())[0]?.toUpperCase() || 'A' }
function openWord(word) { uni.navigateTo({url:'/pages/vocab/detail?apiWordId=' + encodeURIComponent(word.id) + '&readonly=1&from=search'}) }
async function submitMissing() {
  if (submitting.value || submitted.value || !appliedQuery.value || query.value.trim() !== appliedQuery.value) return
  const term = appliedQuery.value; submitting.value = true
  try { await readingApi.submitFeedback({category:'suggestion', targetType:'general', targetTitle:'缺词反馈', message:'希望收录单词或释义：' + term}); if (term === appliedQuery.value) submitted.value = true; uni.showToast({title:'反馈已提交', icon:'success'}) }
  catch (failure) { uni.showToast({title:failure.message || '提交失败，请重试', icon:'none'}) }
  finally { submitting.value = false }
}
</script>
<style scoped>
.search-page{padding-top:26rpx;padding-bottom:60rpx}.search-box{display:flex;align-items:center;gap:20rpx;height:100rpx;padding:0 26rpx;border:2rpx solid #e3ebf5;border-radius:26rpx;background:#fff;box-shadow:0 6rpx 20rpx #263a5d08}.search-icon{position:relative;flex:none;width:28rpx;height:28rpx;margin-right:5rpx;border:3rpx solid #7c91ad;border-radius:50%}.search-icon::after{content:'';position:absolute;width:13rpx;height:3rpx;right:-10rpx;bottom:-5rpx;border-radius:3rpx;background:#7c91ad;transform:rotate(45deg)}.search-input{flex:1;min-width:0;font-size:27rpx;color:#354968}.search-placeholder{color:#a1adbd;font-size:25rpx}.clear{display:flex;align-items:center;justify-content:center;flex:none;width:48rpx;height:48rpx;border-radius:50%;color:#93a2b5;font-size:36rpx;line-height:1}.search-heading{margin:38rpx 4rpx 20rpx}.search-word{min-height:116rpx;padding:25rpx 26rpx}.word-copy{min-width:0;flex:1}.word-heading{display:flex;align-items:baseline;flex-wrap:wrap;gap:8rpx 16rpx}.word-main{overflow-wrap:anywhere}.word-sub{margin-top:3rpx}.ipa{font-family:Georgia,serif;font-size:23rpx;color:#92a1b4}.list-status,.state{color:#8b9aaf;font-size:24rpx;text-align:center}.list-status{padding:24rpx}.state{min-height:390rpx;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:16rpx}.empty-icon{width:88rpx;height:88rpx;display:flex;align-items:center;justify-content:center;border-radius:26rpx;background:#e6effe;color:#7394c4;font-size:31rpx;font-weight:700}.state-title{color:#526987;font-size:27rpx;font-weight:700}.empty-query{max-width:100%;color:#92a0b2;font-size:24rpx;word-break:break-all}.action{padding:12rpx;color:#3978ef}.feedback-button{margin:10rpx 0 0;padding:0 32rpx;line-height:74rpx;border-radius:22rpx;background:#e8f0ff;color:#3978ef;font-size:25rpx;font-weight:600}.feedback-button::after{border:0}.feedback-button[disabled]{opacity:.6}
.results-list{display:flex;flex-direction:column;gap:16rpx}.search-word{display:flex;align-items:center;gap:20rpx;min-height:142rpx;margin:0;padding:24rpx;border:1rpx solid #e9eff5;border-radius:27rpx;background:linear-gradient(120deg,#fff 58%,#f7fbff);box-shadow:0 6rpx 20rpx #263a5d08}.letter-tile{display:flex;align-items:center;justify-content:center;flex:none;width:76rpx;height:82rpx;border-radius:21rpx;background:#e5f1ff;color:#6192c9;font-family:Georgia,serif;font-size:38rpx;font-weight:700}.letter-tile.tone-1{background:#e4f4ed;color:#64a68b}.letter-tile.tone-2{background:#fff1df;color:#c49a61}.word-copy{display:flex;min-width:0;flex:1;flex-direction:column;gap:11rpx}.word-heading{display:flex;min-width:0;align-items:baseline;flex-wrap:wrap;gap:8rpx 15rpx}.word-main{font-size:31rpx;line-height:1.3;color:#34496a}.ipa{font-size:22rpx}.meaning-line{display:flex;align-items:flex-start;gap:9rpx;min-width:0}.part-of-speech{flex:none;max-width:160rpx;padding:2rpx 9rpx;border-radius:8rpx;background:#eff5fb;color:#7991ac;font-size:19rpx;line-height:1.6}.word-sub{display:-webkit-box;min-width:0;margin:0;overflow:hidden;color:#8995a6;font-size:24rpx;line-height:1.5;-webkit-box-orient:vertical;-webkit-line-clamp:2}.result-arrow{flex:none;color:#adbdce;font-size:38rpx;line-height:1}
.meaning-line{align-items:center;overflow:hidden}.part-of-speech{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.meaning-line .word-sub{display:block;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
</style>
<style scoped>
.scope-switch{display:flex;gap:12rpx;margin:24rpx 0 0}.scope-switch text{padding:10rpx 22rpx;border-radius:24rpx;background:#eaf0f8;color:#8293a8;font-size:23rpx}.scope-switch text.active{background:#e1ecff;color:#3978ef;font-weight:600}
</style>
