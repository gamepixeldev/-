<template>
  <ReadingGrammarPage v-if="ready && !readingId" :source="source" :item="item" :chapter="chapterIndex" />
  <StudyLayout v-else title="本文语法解析">
    <view class="page" v-if="apiArticle && grammarContent"><view class="grammar-hero"><text class="eyebrow">ARTICLE GRAMMAR</text><text class="large-title">{{ apiArticle.translation }} · 语法解析</text><text class="muted">{{ apiArticle.title }}</text></view><rich-text v-if="grammarContent.type === 'richtext'" class="rich-content card" :nodes="grammarContent.html" /><view v-else class="card"><text class="card-title">{{ grammarContent.title }}</text><text class="card-sub">{{ grammarContent.summary }}</text></view></view>
    <view v-else class="page"><view class="card word-empty"><text class="card-title">{{ error || '正在加载语法解析…' }}</text><text v-if="error" class="inline-link" @tap="loadGrammar">重试　›</text></view></view>
  </StudyLayout>
</template>
<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import ReadingGrammarPage from '../../components/ReadingGrammarPage.vue'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
defineOptions({ inheritAttrs: false })
const ready = ref(false)
const item = ref(0)
const chapterIndex = ref(0)
const source = ref('article')
const readingId = ref('')
const apiArticle = ref(null)
const grammarContent = ref(null)
const error = ref('')
onLoad(options => {
  if (options.readingId) { readingId.value = options.readingId; loadGrammar() }
  else { item.value = Number(options.series || options.item || 0); chapterIndex.value = Number(options.chapter || 0); source.value = options.source || 'article'; ready.value = true }
})
async function loadGrammar() {
  error.value = ''
  try { [apiArticle.value, grammarContent.value] = await Promise.all([readingApi.article(readingId.value), readingApi.grammar(readingId.value)]) }
  catch (failure) { error.value = failure.message }
}
</script>
