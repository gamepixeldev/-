<template>
  <ReadingArticlePage v-if="ready" source="external" :item="0" :chapter="chapterIndex" :api-article="chapter" :api-series="series" />
  <StudyLayout v-else title="章节阅读" theme-class="external-theme"><view class="page"><view class="card word-empty"><text class="card-title">{{error||'正在加载章节…'}}</text><text v-if="error" class="inline-link" @tap="loadChapter">重试　›</text></view></view></StudyLayout>
</template>
<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import ReadingArticlePage from '../../components/ReadingArticlePage.vue'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
defineOptions({ inheritAttrs: false })
const ready=ref(false),seriesId=ref(''),chapterId=ref(''),chapter=ref(null),series=ref(null),chapterIndex=ref(0),error=ref('')
onLoad(options=>{seriesId.value=options.seriesId||'';chapterId.value=options.chapterId||'';loadChapter()})
async function loadChapter(){error.value='';ready.value=false;try{const [chapterData,seriesData]=await Promise.all([readingApi.article(chapterId.value),readingApi.seriesDetail(seriesId.value)]);chapter.value=chapterData;series.value={...seriesData,theme:'theme-blue',icon:'✦'};chapterIndex.value=Math.max(0,Number(chapterData.chapterNo||1)-1);ready.value=true}catch(failure){error.value=failure.message}}
</script>
