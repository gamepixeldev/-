<template>
  <ReadingArticlePage v-if="ready" :item="item" :api-article="apiArticle" />
  <StudyLayout v-else title="文章精读"><view class="page"><view class="card word-empty"><text class="card-title">{{ error || '正在加载文章…' }}</text><text v-if="error" class="inline-link" @tap="loadArticle">重试　›</text></view></view></StudyLayout>
</template>
<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import ReadingArticlePage from '../../components/ReadingArticlePage.vue'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
defineOptions({ inheritAttrs: false })
const ready = ref(false)
const item = ref(0)
const articleId = ref('')
const apiArticle = ref(null)
const error = ref('')
onLoad(options => {
  if (options.id) { articleId.value = options.id; loadArticle() }
  else { item.value = Number(options.item || 0); ready.value = true }
})
async function loadArticle() {
  error.value = ''
  try { apiArticle.value = await readingApi.article(articleId.value); ready.value = true }
  catch (failure) { error.value = failure.message }
}
</script>
