<template>
  <StudyLayout title="查找单词" @load-more="loadMore">
    <view class="page search-page">
      <view class="search-box"><text class="search-icon">⌕</text><input v-model="query" class="search-input" placeholder="搜索英文单词或中文释义" confirm-type="search" maxlength="100" @input="scheduleSearch" @confirm="searchNow" /><text v-if="query" class="clear" @tap="clearSearch">×</text></view>
      <view v-if="items.length" class="word-list">
        <view v-for="word in items" :key="word.id" class="card word-row" @tap="openWord(word)"><view class="word-copy"><text class="word-main">{{ word.headword }} <text class="ipa">{{ word.ipa }}</text></text><text class="word-sub">{{ word.partOfSpeech }} {{ word.meaning }}</text></view><text class="chevron">›</text></view>
        <view class="list-status">{{ loading ? '正在加载…' : page >= lastPage ? '已显示全部' : '上滑加载更多' }}</view>
      </view>
      <view v-else-if="loading" class="state">正在查找…</view>
      <view v-else-if="error" class="state"><text>{{ error }}</text><text class="action" @tap="searchNow">重新加载</text></view>
      <view v-else class="state"><text class="empty-icon">Aa</text><text>{{ appliedQuery ? '暂未收录这个单词' : '暂无单词' }}</text><text v-if="appliedQuery" class="empty-query">{{ appliedQuery }}</text><button v-if="appliedQuery" class="feedback-button" :disabled="submitting || submitted" @tap="submitMissing">{{ submitting ? '提交中…' : submitted ? '已提交反馈' : '反馈缺少这个词' }}</button></view>
    </view>
  </StudyLayout>
</template>
<script setup>
import { ref, onUnmounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
const query = ref(''), appliedQuery = ref(''), items = ref([]), page = ref(0), lastPage = ref(1), loading = ref(false), error = ref(''), submitting = ref(false), submitted = ref(false)
let timer, version = 0
onLoad(() => searchNow())
onUnmounted(() => clearTimeout(timer))
function scheduleSearch() { clearTimeout(timer); version++; loading.value = true; error.value = ''; items.value = []; submitted.value = false; timer = setTimeout(searchNow, 350) }
function clearSearch() { query.value = ''; searchNow() }
function searchNow() { clearTimeout(timer); const current = ++version; appliedQuery.value = query.value.trim(); items.value = []; page.value = 0; lastPage.value = 1; submitted.value = false; fetchPage(current, 1) }
async function fetchPage(current, nextPage) {
  loading.value = true; error.value = ''
  try { const result = await readingApi.searchWords(appliedQuery.value, nextPage); if (current !== version) return; items.value = [...items.value, ...(result.items || [])]; page.value = result.page; lastPage.value = result.lastPage }
  catch (failure) { if (current === version) error.value = failure.message || '加载失败，请重试' }
  finally { if (current === version) loading.value = false }
}
function loadMore() { if (!loading.value && !error.value && page.value < lastPage.value) fetchPage(version, page.value + 1) }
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
.search-page{padding-top:24rpx;padding-bottom:50rpx}.search-box{display:flex;align-items:center;gap:16rpx;padding:0 24rpx;height:90rpx;border-radius:24rpx;background:#fff;box-shadow:0 6rpx 20rpx #263a5d08}.search-icon{font-size:40rpx;color:#7892b5}.search-input{flex:1;font-size:27rpx;color:#354968}.clear{font-size:36rpx;color:#9ba8b9}.word-list{margin-top:24rpx}.word-copy{min-width:0;flex:1}.word-main,.word-sub{display:block}.word-sub{margin-top:10rpx;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ipa{font-size:22rpx;font-weight:400;color:#92a1b4}.list-status,.state{color:#8b9aaf;font-size:24rpx;text-align:center}.list-status{padding:28rpx}.state{min-height:430rpx;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:20rpx}.empty-icon{width:90rpx;height:90rpx;display:flex;align-items:center;justify-content:center;border-radius:28rpx;background:#e6effe;color:#7394c4;font-size:32rpx;font-weight:700}.empty-query{color:#526987;word-break:break-all}.action{color:#3978ef}.feedback-button{margin:10rpx 0 0;padding:0 30rpx;line-height:72rpx;border-radius:36rpx;background:#e8f0ff;color:#3978ef;font-size:24rpx}.feedback-button::after{border:0}.feedback-button[disabled]{opacity:.6}
</style>
