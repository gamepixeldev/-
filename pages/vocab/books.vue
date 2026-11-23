<template>
  <StudyLayout title="选择词书" theme-class="word-paper-theme">
    <view class="page book-page">
      <view class="book-intro"><text class="book-intro-title">找到适合你的词书</text><text class="book-intro-sub">选择学习阶段，开启每日词汇学习</text></view>
      <scroll-view class="level-scroll" scroll-x :show-scrollbar="false"><view class="level-list"><view v-for="level in levels" :key="level.id" class="level-tab" :class="{active: Number(level.id) === selectedLevel}" @tap="selectedLevel = Number(level.id)">{{level.name}}</view></view></scroll-view>
      <view v-if="loading" class="book-state">正在加载词书…</view>
      <view v-else-if="error" class="book-state" @tap="load">词书暂时无法加载，点击重试</view>
      <view v-else-if="!visibleBooks.length" class="book-state"><text class="state-icon">📖</text><text>这个阶段暂时没有词书</text></view>
      <view v-else class="book-list"><view v-for="book in visibleBooks" :key="book.id" class="book-card" @tap="selectBook(book)"><view class="book-cover"><text>Aa</text><text class="cover-line">WORDS</text></view><view class="book-content"><view class="book-name">{{book.title}}</view><view class="book-description">{{book.description || book.edition || '词汇学习'}}</view><view class="book-meta">{{book.wordCount}} 个单词</view></view><view class="book-indicator"><view v-if="Number(book.id)===selectedBook" class="book-current">当前</view><text v-else class="book-arrow">›</text></view></view></view>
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
.book-page{padding-top:26rpx;padding-bottom:60rpx;background:#f8f3e8}.book-intro{padding:16rpx 4rpx 24rpx}.book-intro-title,.book-intro-sub{display:block}.book-intro-title{font-size:34rpx;font-weight:750;color:#663b24}.book-intro-sub{margin-top:12rpx;font-size:24rpx;color:#927963}.level-scroll{white-space:nowrap;margin:0 0 20rpx}.level-list{display:flex;gap:14rpx}.level-tab{flex:none;padding:14rpx 26rpx;border:1rpx solid #e4d4b8;border-radius:24rpx;background:#fffaf0;color:#8c7359;font-size:25rpx}.level-tab.active{border-color:#754126;background:#754126;color:#fff8e9;font-weight:650}.book-list{display:flex;flex-direction:column;gap:12rpx}.book-card{display:flex;align-items:center;gap:16rpx;margin:0;padding:18rpx 20rpx;border:2rpx solid #d8b86d;border-radius:24rpx;background:linear-gradient(145deg,#fffdf7 0%,#fffaf0 58%,#f9eed8 100%);box-shadow:0 4rpx 0 #eadbbd,0 8rpx 14rpx rgba(104,67,37,.05)}.book-cover{width:80rpx;height:104rpx;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;border:1rpx solid #d5b66f;border-radius:11rpx 17rpx 17rpx 11rpx;background:linear-gradient(145deg,#edcf87,#c7ce78);box-shadow:inset 5rpx 0 rgba(255,255,255,.42),3rpx 4rpx 0 #eadbbd;color:#70452c;font-size:33rpx;font-weight:750}.cover-line{font-size:13rpx;letter-spacing:2rpx;margin-top:8rpx;color:#815d3b}.book-content{flex:1;min-width:0}.book-name,.book-description,.book-meta{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.book-name{font-size:28rpx;font-weight:700;color:#68452e}.book-description,.book-meta{margin-top:7rpx;color:#927963;font-size:22rpx}.book-indicator{width:62rpx;flex:none;display:flex;align-items:center;justify-content:center}.book-current{min-width:58rpx;padding:7rpx 8rpx;border-radius:12rpx;background:#e9efd6;color:#667143;font-size:20rpx;font-weight:650;text-align:center}.book-arrow{color:#a98966;font-size:36rpx;line-height:1}.book-state{min-height:350rpx;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:16rpx;color:#927963;font-size:25rpx}.state-icon{font-size:45rpx}
</style>
