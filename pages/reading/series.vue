<template>
  <StudyLayout v-if="ready" title="小说目录" theme-class="external-theme">
    <view class="page external-directory">
      <view v-if="error" class="card word-empty"><text class="card-title">{{error}}</text><text class="inline-link" @tap="loadSeries">重试　›</text></view>
      <template v-else-if="series">
        <view class="series-overview"><view class="directory-cover" :class="series.theme"><image v-if="series.coverUrl" class="directory-cover-image" :src="series.coverUrl" mode="aspectFill"/><view v-if="series.coverUrl" class="directory-cover-tint"></view><template v-else><view class="directory-sun"></view><view class="directory-wave wave-one"></view><view class="directory-wave wave-two"></view><text class="directory-cover-icon">{{series.icon}}</text><text class="directory-cover-title">{{series.title}}</text></template></view><view class="series-copy"><text class="eyebrow">{{ series.level || '外刊' }} · {{ series.chapters.length }} CHAPTERS</text><text class="series-title">{{ series.translation || series.title }}</text><text class="series-original">{{ series.title }}</text><text class="series-description">{{ series.description }}</text><text v-if="series.author" class="series-author">{{series.author}}</text></view></view>
        <view class="directory-heading"><text class="directory-heading-mark">目录</text><text class="directory-count">{{ series.chapters.length }} 章</text></view>
        <view v-if="series.chapters.length" class="chapter-list"><view v-for="(chapter,i) in series.chapters" :key="chapter.id" class="chapter-row" @tap="openChapter(chapter)"><text class="chapter-number">{{ String(chapter.chapterNo || i+1).padStart(2,'0') }}</text><view class="chapter-copy"><text class="chapter-title">{{ chapter.title }}</text><text class="chapter-meta">{{ chapter.translation || '' }}</text></view><view class="chapter-arrow">›</view></view></view>
        <view v-else class="card word-empty"><text class="card-title">暂时没有已发布章节</text></view>
      </template>
      <view v-else class="card word-empty"><text class="card-title">正在加载小说目录…</text></view>
    </view>
  </StudyLayout>
</template>
<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
defineOptions({ inheritAttrs: false })
const ready=ref(false),seriesId=ref(''),series=ref(null),error=ref('')
onLoad(options=>{seriesId.value=options.id||'';ready.value=true;loadSeries()})
async function loadSeries(){error.value='';series.value=null;try{series.value=await readingApi.seriesDetail(seriesId.value);series.value.theme='theme-blue';series.value.icon='✦'}catch(failure){error.value=failure.message}}
function openChapter(chapter){uni.navigateTo({url:'/pages/reading/chapter?seriesId='+encodeURIComponent(seriesId.value)+'&chapterId='+encodeURIComponent(chapter.id)})}
</script>
<style scoped>
.series-author{margin-top:10rpx;color:#9a8172;font-size:20rpx}.directory-cover-image{position:absolute;inset:0;width:100%;height:100%}
</style>
