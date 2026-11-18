<template>
  <StudyLayout title="选择词书">
    <view class="page book-page">
      <view class="book-intro"><text class="book-intro-title">找到适合你的词书</text><text class="book-intro-sub">选择学习阶段，开启每日词汇学习</text></view>
      <scroll-view class="level-scroll" scroll-x :show-scrollbar="false"><view class="level-list"><view v-for="level in levels" :key="level.id" class="level-tab" :class="{active: Number(level.id) === selectedLevel}" @tap="selectedLevel = Number(level.id)">{{level.name}}</view></view></scroll-view>
      <view v-if="loading" class="book-state">正在加载词书…</view>
      <view v-else-if="error" class="book-state" @tap="load">词书暂时无法加载，点击重试</view>
      <view v-else-if="!visibleBooks.length" class="book-state"><text class="state-icon">📖</text><text>这个阶段暂时没有词书</text></view>
      <view v-else class="book-list"><view v-for="book in visibleBooks" :key="book.id" class="book-card" @tap="selectBook(book)"><view class="book-cover"><text>Aa</text><text class="cover-line">WORDS</text></view><view class="book-content"><view class="book-name">{{book.title}}</view><view class="book-description">{{book.description || book.edition || '词汇学习'}}</view><view class="book-meta">{{book.wordCount}} 个单词</view></view><view v-if="Number(book.id)===selectedBook" class="book-current">当前</view><text v-else class="book-arrow">›</text></view></view>
    </view>
  </StudyLayout>
</template>
<script setup>
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
import { cachedVocabularyBook, setVocabularyBook } from '../../services/vocabulary-book.js'
const levels=ref([]), books=ref([]), selectedLevel=ref(0), selectedBook=ref(cachedVocabularyBook()), loading=ref(true), error=ref(false), saving=ref(false)
const visibleBooks=computed(()=>books.value.filter(book=>Number(book.levelId)===selectedLevel.value))
onLoad(load)
async function load(){loading.value=true;error.value=false;try{const [l,b]=await Promise.all([readingApi.vocabularyLevels(),readingApi.vocabularyBooks()]);levels.value=l.items||[];books.value=b.items||[];selectedLevel.value=Number(books.value.find(book=>Number(book.id)===selectedBook.value)?.levelId || levels.value[0]?.id || 0)}catch(_){error.value=true}finally{loading.value=false}}
async function selectBook(book){if(saving.value)return;if(Number(book.wordCount)===0){uni.showToast({title:'词书暂无单词',icon:'none'});return} saving.value=true;try{await setVocabularyBook(book.id);selectedBook.value=Number(book.id);uni.navigateBack({fail:()=>uni.switchTab({url:'/pages/vocab/index'})})}catch(e){uni.showToast({title:e.message||'选择失败，请重试',icon:'none'})}finally{saving.value=false}}
</script>
<style scoped>
.book-page{padding-top:30rpx;padding-bottom:60rpx}.book-intro{padding:16rpx 4rpx 28rpx}.book-intro-title,.book-intro-sub{display:block}.book-intro-title{font-size:34rpx;font-weight:700;color:#344a6b}.book-intro-sub{margin-top:12rpx;font-size:24rpx;color:#8a9bb1}.level-scroll{white-space:nowrap;margin:0 0 26rpx}.level-list{display:flex;gap:14rpx}.level-tab{flex:none;padding:14rpx 26rpx;border-radius:24rpx;background:#e9eff7;color:#7a8da6;font-size:25rpx}.level-tab.active{background:#3978ef;color:white;font-weight:600}.book-list{display:flex;flex-direction:column;gap:18rpx}.book-card{display:flex;align-items:center;gap:22rpx;padding:24rpx;border:1rpx solid #e3ebf6;border-radius:26rpx;background:#fff;box-shadow:0 8rpx 24rpx rgba(58,89,137,.05)}.book-cover{width:92rpx;height:118rpx;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:12rpx 20rpx 20rpx 12rpx;background:linear-gradient(145deg,#9fc2ff,#5a83e8);box-shadow:inset 5rpx 0 rgba(255,255,255,.35);color:white;font-size:35rpx;font-weight:700}.cover-line{font-size:14rpx;letter-spacing:2rpx;margin-top:10rpx}.book-content{flex:1;min-width:0}.book-name{font-size:29rpx;font-weight:700;color:#344a69}.book-description,.book-meta{margin-top:10rpx;color:#8b9bb0;font-size:23rpx}.book-current{padding:8rpx 15rpx;border-radius:14rpx;background:#eaf2ff;color:#3978ef;font-size:21rpx}.book-arrow{color:#a5b6ca;font-size:40rpx}.book-state{min-height:350rpx;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:16rpx;color:#91a1b5;font-size:25rpx}.state-icon{font-size:45rpx}
</style>
