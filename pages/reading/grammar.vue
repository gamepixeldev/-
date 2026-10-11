<template>
  <StudyLayout title="本文语法解析">
    <view class="page grammar-article-page" v-if="apiArticle && grammarContent">
      <view class="grammar-article-heading">
        <text class="eyebrow">本章语法解析</text>
        <text class="grammar-article-title">{{ apiArticle.translation || apiArticle.title }}</text>
        <text v-if="apiArticle.translation && apiArticle.title" class="grammar-article-subtitle">{{ apiArticle.title }}</text>
      </view>
      <rich-text v-if="grammarContent.html" class="word-detail-content" :nodes="grammarContent.html" />
      <view v-if="grammarContent.url" class="official-analysis">
        <view class="official-analysis-top">
          <view class="official-analysis-icon">文</view>
          <view class="official-analysis-labels"><text class="official-analysis-kicker">公众号文章</text><text class="official-analysis-source">外部阅读</text></view>
        </view>
        <text class="official-analysis-title">{{ grammarContent.title || '语法解析' }}</text>
        <text class="official-analysis-summary">{{ grammarContent.summary || '本章语法解析发布于公众号。' }}</text>
        <button class="official-analysis-button" @tap="openSource"><text>阅读公众号原文</text><text class="official-analysis-arrow">↗</text></button>
      </view>
      <view class="detail-feedback"><FeedbackEntry target-type="reading" :target-id="apiArticle.id" :target-title="apiArticle.title" /></view>
      <!-- #ifdef MP-WEIXIN -->
      <view v-if="grammarAdVisible" class="study-ad-slot"><ad :unit-id="adSettings.grammarAdUnitId" @error="grammarAdVisible = false" /></view>
      <!-- #endif -->
    </view>
    <view v-else class="page"><view class="card word-empty"><text class="card-title">{{ error || '正在加载语法解析…' }}</text><text v-if="error" class="inline-link" @tap="loadGrammar">重试　›</text></view></view>
  </StudyLayout>
</template>
<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import FeedbackEntry from '../../components/FeedbackEntry.vue'
import { readingApi } from '../../services/reading-api.js'
import { openOfficialArticle } from '../../utils/open-official-article.js'
defineOptions({ inheritAttrs: false })
const ready = ref(false)
const readingId = ref('')
const apiArticle = ref(null)
const grammarContent = ref(null)
const error = ref('')
const adSettings = ref({grammarAdsEnabled:false,grammarAdUnitId:''})
const grammarAdVisible = ref(false)
function openSource() { openOfficialArticle(grammarContent.value || {}) }
onLoad(options => {
  if (!options.readingId) { error.value = '文章参数无效'; ready.value = true; return }
  readingId.value = options.readingId
  loadGrammar()
})
async function loadGrammar() {
  error.value = ''
  try {
    const [article, content, ads] = await Promise.all([
      readingApi.article(readingId.value),
      readingApi.grammar(readingId.value),
      readingApi.rewardedHintConfig().catch(() => null),
    ])
    apiArticle.value = article
    grammarContent.value = content
    adSettings.value = ads || adSettings.value
    grammarAdVisible.value = Boolean(adSettings.value.grammarAdsEnabled && adSettings.value.grammarAdUnitId)
  }
  catch (failure) { error.value = failure.message }
}
</script>

<style scoped>
.study-ad-slot{margin:36rpx 0 24rpx;overflow:hidden;border-radius:18rpx}
</style>
