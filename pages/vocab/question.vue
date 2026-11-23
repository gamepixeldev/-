<template>
  <StudyLayout title="单词练习" theme-class="word-paper-theme" :back-action="exitStudy">
    <view class="page question-page">
      <view v-if="loading" class="question-state">正在加载题目…</view>
      <view v-else-if="error" class="question-state"><text>{{error}}</text><text class="retry" @tap="load">重新加载</text><text class="retry" @tap="continueToSpelling(false)">跳过，继续拼写</text></view>
      <template v-else-if="question"><view class="question-heading"><text class="eyebrow">单词练习 · {{ index + 1 }} / {{ questions.length }}</text><text class="question-title">{{question.prompt}}</text><text class="question-sub">选择一个最合适的答案</text></view><view class="question-options"><view v-for="(option,index) in question.options" :key="index" class="question-option" :class="optionClass(index)" @tap="choose(index)"><text class="option-letter">{{String.fromCharCode(65+index)}}</text><text class="option-text">{{option}}</text></view></view><view v-if="result" class="question-feedback" :class="{wrong:!result.correct}"><text class="feedback-title">{{result.correct?'回答正确':'再巩固一下'}}</text><text v-if="!result.correct" class="feedback-content">正确答案：{{String.fromCharCode(65+result.answer)}}</text><text v-if="result.explanation" class="feedback-content">{{result.explanation}}</text></view><view class="question-action"><button class="primary-button" :disabled="submitting || (!result && selected === null)" @tap="submitOrContinue">{{result?(index < questions.length - 1 ? '下一题' : '继续拼写'):submitting?'提交中…':'确认答案'}}</button></view></template>
    </view>
  </StudyLayout>
</template>
<script setup>
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StudyLayout from '../../components/StudyLayout.vue'
import { readingApi } from '../../services/reading-api.js'
import { answerWordQuestion } from '../../services/study-progress-api.js'
import { finishWordStudyStep } from '../../features/vocab/word-navigation.js'
import { parseWordIds } from '../../features/vocab/word-route.js'
const loading=ref(true), error=ref(''), questions=ref([]), index=ref(0), selected=ref(null), result=ref(null), submitting=ref(false)
const question=computed(()=>questions.value[index.value] || null)
let wordId='',query='',sessionId=''
onLoad(options=>{
 wordId=options.apiWordId||''
 const wordIds=parseWordIds(options.apiWordIds)
 const rawPosition=Number(options.apiWordPosition)
 const position=Number.isFinite(rawPosition)?Math.max(0,rawPosition):0
 query='from=worddetail&readingId='+encodeURIComponent(options.readingId||'')+'&apiWordId='+encodeURIComponent(wordId)+'&apiWordIds='+encodeURIComponent(wordIds.join(','))+'&apiWordPosition='+position+(options.study==='daily'?'&study=daily&day='+encodeURIComponent(options.day||'')+'&planId='+encodeURIComponent(options.planId||''):'')
 sessionId='wqs-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
 if(!wordId){error.value='单词信息不可用';loading.value=false;return} load()
})
async function load(){loading.value=true;error.value='';try{const data=await readingApi.wordQuestions(wordId);questions.value=data.items||[];if(!questions.value.length){continueToSpelling(false);return}}catch(_){error.value='题目暂时无法加载'}finally{loading.value=false}}
function choose(index){if(!result.value&&!submitting.value)selected.value=index}
function optionClass(index){return {'selected':!result.value&&selected.value===index,'correct':result.value&&index===result.value.answer,'wrong':result.value&&!result.value.correct&&index===selected.value}}
async function submitOrContinue(){
 if(result.value){if(index.value<questions.value.length-1){index.value++;selected.value=null;result.value=null}else continueToSpelling(true);return}
 if(selected.value===null||submitting.value)return
 submitting.value=true
 try{result.value=await answerWordQuestion(wordId,{questionId:question.value.id,selected:selected.value,requestId:sessionId+'-'+question.value.id,sessionId})}
 catch(e){uni.showToast({title:e.message||'提交失败，请重试',icon:'none'})}
 finally{submitting.value=false}
}
function continueToSpelling(linkResult){uni.redirectTo({url:'/pages/vocab/spell?'+query+(linkResult||index.value>0?'&questionSessionId='+encodeURIComponent(sessionId):''),fail:()=>uni.showToast({title:'页面切换失败，请重试',icon:'none'})})}
function exitStudy(){finishWordStudyStep()}
</script>
<style scoped>
.question-page{padding-top:30rpx;padding-bottom:60rpx;background:transparent}.question-heading{display:flex;flex-direction:column;gap:13rpx;margin-bottom:28rpx;padding:24rpx 24rpx 27rpx;border:2rpx solid #d8b86d;border-radius:24rpx;background:linear-gradient(145deg,#fffdf7,#f8eed9);box-shadow:0 5rpx 0 #eadbbd}.question-heading .eyebrow{color:#98744f}.question-title{font-size:34rpx;font-weight:750;line-height:1.5;color:#663b24}.question-sub,.question-state{color:#927963;font-size:24rpx}.question-options{display:flex;flex-direction:column;gap:15rpx}.question-option{display:flex;align-items:center;gap:18rpx;min-height:98rpx;padding:20rpx 22rpx;border:2rpx solid #e5d5b7;border-radius:20rpx;background:#fffdf8;color:#68452e;box-shadow:0 4rpx 0 #efe4d0;box-sizing:border-box}.question-option.selected{border-color:#a8b15b;background:#f4f3df;box-shadow:0 4rpx 0 #e5e5c8}.question-option.correct{border-color:#7fa66e;background:#edf3df;box-shadow:0 4rpx 0 #dfe8cb}.question-option.wrong{border-color:#d78b79;background:#fbebe4;box-shadow:0 4rpx 0 #f0d9cd}.option-letter{display:flex;align-items:center;justify-content:center;flex:none;width:48rpx;height:48rpx;border-radius:15rpx;background:#f0e5cd;color:#896342;font-weight:750}.question-option.selected .option-letter{background:#c7cf76;color:#5d4828}.question-option.correct .option-letter{background:#d9e8c8;color:#537747}.question-option.wrong .option-letter{background:#f1d4c8;color:#a15546}.option-text{font-size:27rpx;line-height:1.5}.question-feedback{display:flex;flex-direction:column;gap:11rpx;margin-top:25rpx;padding:23rpx;border:1rpx solid #c9d5a6;border-radius:20rpx;background:#eef2df;color:#617044}.question-feedback.wrong{border-color:#e2c2a4;background:#fbefe2;color:#9b6743}.feedback-title{font-size:27rpx;font-weight:750}.feedback-content{font-size:24rpx;line-height:1.65}.question-action{margin-top:32rpx;padding:0;border:0;background:transparent}.question-action .primary-button{background:#c4ce75;color:#653b24;box-shadow:0 7rpx 16rpx rgba(137,148,65,.22)}.question-action .primary-button[disabled]{background:#ddd9c7;color:#998d76}.question-state{display:flex;flex-direction:column;align-items:center;gap:24rpx;margin-top:130rpx}.retry{padding:10rpx;color:#815c3d}
:global(.word-paper-theme){background:#f6efdf!important}
:global(.word-paper-theme .status-spacer),:global(.word-paper-theme .topbar),:global(.word-paper-theme .practice-head){background:#f6efdf!important}
:global(.word-paper-theme .topbar){border-bottom-color:#e5d6b8!important}
:global(.word-paper-theme .top-title),:global(.word-paper-theme .practice-heading),:global(.word-paper-theme .back-arrow){color:#663b24!important}
:global(.word-paper-theme .page-scroll){background:#f8f3e8!important}
</style>
