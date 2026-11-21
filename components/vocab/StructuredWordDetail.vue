<template>
  <view class="structured-word-detail">
    <view v-for="section in sections" :key="section.sectionKey" class="structured-detail-section">
      <view class="structured-section-title"><view class="structured-title-mark"></view><text>{{ section.title }}</text></view>

      <view v-for="(item, index) in section.items" :key="section.sectionKey + '-' + index" class="structured-detail-item">
        <template v-if="section.renderer === 'meaning-list'">
          <text v-if="has(item.partOfSpeech)" class="structured-pos">{{ item.partOfSpeech }}</text>
          <text v-if="has(item.meaning)" class="structured-meaning">{{ item.meaning }}</text>
          <text v-if="has(item.nuance)" class="structured-note">{{ item.nuance }}</text>
        </template>

        <template v-else-if="section.renderer === 'pos-usage'">
          <view v-if="has(item.partOfSpeech) || has(item.pattern)" class="structured-meta-row">
            <text v-if="has(item.partOfSpeech)" class="structured-pos">{{ item.partOfSpeech }}</text>
            <text v-if="has(item.pattern)" class="structured-pattern">{{ item.pattern }}</text>
          </view>
          <text v-if="has(item.usage)" class="structured-note">{{ item.usage }}</text>
          <view v-if="has(item.example)" class="structured-example"><text class="structured-english">{{ item.example }}</text><text v-if="has(item.translation)" class="structured-translation">{{ item.translation }}</text></view>
        </template>

        <template v-else-if="section.renderer === 'sentence-breakdown'">
          <text v-if="has(item.sentence)" class="structured-english">{{ item.sentence }}</text>
          <text v-if="has(item.translation)" class="structured-translation">{{ item.translation }}</text>
          <view v-if="hasComponents(item)" class="structured-components">
            <template v-for="[key, label] in componentLabels" :key="key"><view v-if="has(item[key])" class="structured-component-row"><text>{{ label }}</text><text>{{ item[key] }}</text></view></template>
          </view>
          <text v-if="has(item.explanation)" class="structured-note">{{ item.explanation }}</text>
        </template>

        <template v-else-if="section.renderer === 'form-list'">
          <view v-if="has(item.label) || has(item.form)" class="structured-meta-row"><text v-if="has(item.label)" class="structured-pos">{{ item.label }}</text><text v-if="has(item.form)" class="structured-strong">{{ item.form }}</text></view>
          <text v-if="has(item.grammarNote)" class="structured-note">{{ item.grammarNote }}</text>
          <view v-if="has(item.example)" class="structured-example"><text class="structured-english">{{ item.example }}</text><text v-if="has(item.translation)" class="structured-translation">{{ item.translation }}</text></view>
        </template>

        <template v-else-if="section.renderer === 'collocation-list'">
          <text v-if="has(item.phrase)" class="structured-strong">{{ item.phrase }}</text>
          <text v-if="has(item.meaning)" class="structured-note">{{ item.meaning }}</text>
          <view v-if="has(item.example)" class="structured-example"><text class="structured-english">{{ item.example }}</text><text v-if="has(item.translation)" class="structured-translation">{{ item.translation }}</text></view>
        </template>

        <template v-else-if="section.renderer === 'spoken-use'">
          <text v-if="has(item.situation)" class="structured-situation">{{ item.situation }}</text>
          <text v-if="has(item.expression)" class="structured-strong">{{ item.expression }}</text>
          <text v-if="has(item.meaning)" class="structured-note">{{ item.meaning }}</text>
          <view v-if="has(item.example)" class="structured-example"><text class="structured-english">{{ item.example }}</text><text v-if="has(item.translation)" class="structured-translation">{{ item.translation }}</text></view>
        </template>

        <template v-else>
          <text v-if="has(item.label)" class="structured-strong">{{ item.label }}</text>
          <text v-if="has(item.content)" class="structured-note">{{ item.content }}</text>
          <view v-if="has(item.example)" class="structured-example"><text class="structured-english">{{ item.example }}</text><text v-if="has(item.translation)" class="structured-translation">{{ item.translation }}</text></view>
          <text v-if="has(item.note)" class="structured-note">{{ item.note }}</text>
        </template>
      </view>
    </view>
  </view>
</template>

<script setup>
defineProps({ sections: { type: Array, default: () => [] } })
const componentLabels = [['subject', '主语'], ['predicate', '谓语'], ['object', '宾语'], ['complement', '补语'], ['adverbial', '状语或其他成分']]
function has(value) { return value !== null && value !== undefined && String(value).trim() !== '' }
function hasComponents(item) { return componentLabels.some(([key]) => has(item[key])) }
</script>

<style scoped>
.structured-word-detail{display:flex;flex-direction:column;gap:27rpx;padding:4rpx 2rpx 24rpx}.structured-detail-section{display:flex;flex-direction:column;gap:12rpx}.structured-section-title{display:flex;align-items:center;gap:12rpx;color:#304766;font-size:30rpx;font-weight:700;line-height:1.5}.structured-title-mark{width:8rpx;height:27rpx;border-radius:8rpx;background:linear-gradient(180deg,#6d9ced,#82cdb1)}.structured-detail-item{display:flex;flex-direction:column;align-items:flex-start;gap:8rpx;padding:17rpx 19rpx;border-radius:17rpx;background:rgba(255,255,255,.68);border:1rpx solid rgba(219,230,244,.85)}.structured-meta-row{display:flex;align-items:center;flex-wrap:wrap;gap:10rpx}.structured-pos,.structured-situation{padding:5rpx 12rpx;border-radius:9rpx;background:#eaf2ff;color:#557ba9;font-size:22rpx;font-weight:600}.structured-situation{background:#eef7f1;color:#54876e}.structured-pattern{padding:5rpx 11rpx;border-radius:8rpx;background:#f1f4f8;color:#687990;font-size:23rpx}.structured-meaning,.structured-strong{color:#344862;font-size:28rpx;font-weight:600;line-height:1.65;white-space:pre-wrap}.structured-note{color:#61728a;font-size:25rpx;line-height:1.75;white-space:pre-wrap}.structured-example{display:flex;flex-direction:column;gap:4rpx;width:100%;padding-top:5rpx}.structured-english{color:#3d526e;font-size:26rpx;line-height:1.75;white-space:pre-wrap}.structured-translation{color:#8795a8;font-size:24rpx;line-height:1.65;white-space:pre-wrap}.structured-components{display:flex;flex-direction:column;gap:3rpx;width:100%;margin-top:3rpx;padding:8rpx 13rpx;border-left:4rpx solid #a9bfdc;border-radius:0 10rpx 10rpx 0;background:#f4f7fb}.structured-component-row{display:flex;gap:8rpx;color:#61728a;font-size:23rpx;line-height:1.65}.structured-component-row text:first-child{flex:none;color:#8a9ab0}
</style>
