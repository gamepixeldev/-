<template>
	<StudyLayout title="单词详解" :show-back="false">
		<view class="page vocab-page">
			<view class="vocab-intro"><text class="eyebrow">VOCABULARY</text><text
					class="large-title">每天几个词，慢慢学扎实</text></view>
			<view class="card today-word-card">
				<view class="today-card-top">
					<view><text class="today-label">TODAY'S WORDS</text><text class="today-title">今日单词</text></view>
					<view class="today-level"><text class="today-date">{{ todayDateLabel }}</text><text class="level-change" @tap="chooseLevel">{{ levelName }} · 切换 ›</text></view>
				</view>
				<view v-if="todayLoading && !todayLoaded" class="today-loading"><view class="skeleton-line short"></view><view class="skeleton-line"></view><view class="skeleton-line medium"></view></view>
				<view v-else-if="!todayWords.length" class="today-empty"><text class="today-empty-mark">Aa</text><text class="today-empty-title">{{ todayError ? '今日单词加载失败' : '今日单词还未更新' }}</text><text class="today-empty-copy">{{ todayError || (selectedLevel ? '当前等级暂未安排单词，可以先选择其他等级。' : '稍后再来看看，也可以先读一篇文章。') }}</text><text v-if="todayError" class="today-retry" @tap="loadTodayWords">重新加载　›</text></view>
				<template v-else><view class="today-progress-row"><text>已完成 {{ completedCount }} / {{ todayWords.length }}</text>
				</view>
				<view class="progress-track">
					<view class="progress-fill" :style="{width: progressPercent + '%'}"></view>
				</view>
				<view class="today-preview"><text v-for="word in todayWords" :key="word.id" class="today-chip"
						:class="{'today-chip-done':isTodayWordDone(word)}">{{ word.headword }}<text
							v-if="isTodayWordDone(word)"> ✓</text></text></view><button class="primary-button"
					@tap="openTodayWord">{{ completedCount === todayWords.length && todayWords.length ? '再学一遍今日单词' : completedCount ? '继续今日学习' : '开始今日学习' }}</button><text
					class="today-spell-link" @tap="beginTodaySpelling">直接拼写　›</text></template>
			</view>
			<view class="card favorite-entry" @tap="openSearch"><text class="shortcut-symbol">⌕</text><view class="favorite-entry-copy"><text class="shortcut-title">查找单词</text><text class="shortcut-meta">搜索单词与释义</text></view><text class="shortcut-arrow">›</text></view>
			<view class="card favorite-entry" @tap="openFavorites"><text class="shortcut-symbol shortcut-star">★</text>
				<view class="favorite-entry-copy"><text class="shortcut-title">我的收藏</text><text
						class="shortcut-meta">已收藏 {{ favorites.length }} 个单词</text></view><text
					class="shortcut-arrow">›</text>
			</view>
			<view class="section-head"><text class="section-title">最近学习</text></view>
			<view v-if="recentWords.length" class="word-list">
				<view v-for="item in recentWords" :key="item.key" class="card word-row"
					@tap="openWord({id:item.wordId},true)">
					<view><text class="word-main">{{ item.word }}</text><text
							class="word-sub">{{ item.subtitle }}</text></view>
					<text class="chevron">›</text>
				</view>
			</view>
			<view v-else-if="recentLoading" class="state-skeleton"><view class="skeleton-line medium"></view><view class="skeleton-line short"></view></view>
			<view v-else class="study-empty-state"><text class="study-empty-icon">✦</text><text class="study-empty-title">还没有学习记录</text><text class="study-empty-copy">学完单词后，会在这里找到它们。</text><text v-if="todayWords.length" class="study-empty-action" @tap="openTodayWord">开始今日学习　›</text></view>
		</view>
	</StudyLayout>
</template>
<script setup>
	import { computed, ref } from 'vue'
	import { onShow } from '@dcloudio/uni-app'
	import StudyLayout from '../../components/StudyLayout.vue'
	import { localDayKey } from '../../utils/local-date.js'
	import { readingApi } from '../../services/reading-api.js'
	import { setReadingTabBarTheme } from '../../utils/reading-tabbar-theme.js'
	import { currentStudyProgress, refreshStudyProgress, requireStudyLogin, serverRecentItems } from '../../services/study-progress-api.js'
	import { cachedVocabularyLevel, refreshVocabularyLevel, setVocabularyLevel } from '../../services/vocabulary-preference.js'

	const todayKey = ref(localDayKey())
	function openSearch() { uni.navigateTo({url:'/pages/vocab/search'}) }
	const todayWords = ref([])
	const todayPlanId = ref(null)
	const selectedLevel = ref(cachedVocabularyLevel())
	const levels = ref([])
	let loadVersion = 0
	const levelName = computed(() => levels.value.find(level => Number(level.id) === selectedLevel.value)?.name || (selectedLevel.value ? '学习等级' : '选择学习范围'))
	function chooseLevel() {
		if (!levels.value.length) { uni.showToast({title:'等级暂时无法加载',icon:'none'}); return }
		uni.showActionSheet({itemList: levels.value.map(item => item.name), success: async result => {
			const level = levels.value[result.tapIndex]; if (!level) return
			try { await setVocabularyLevel(level.id); selectedLevel.value = Number(level.id); todayWords.value = []; todayLoaded.value = false; await loadTodayWords() }
			catch (error) { uni.showToast({title:error.message || '设置失败，请重试',icon:'none'}) }
		}})
	}
	const todayLoading = ref(false)
	const todayLoaded = ref(false)
	const todayError = ref('')
	const recentLoading = ref(true)
	const progress = ref(currentStudyProgress())
	const recentItems = ref(serverRecentItems())
	const todayDateLabel = computed(() => {
		const [, month, day] = todayKey.value.split('-');
		return `${Number(month)}月${Number(day)}日`
	})
	const completedCount = computed(() => todayWords.value.filter(isTodayWordDone).length)
	const progressPercent = computed(() => todayWords.value.length ? completedCount.value / todayWords.value.length * 100 : 0)
	const favorites = computed(() => progress.value?.favoriteWordIds || [])
	const recentWords = computed(() => recentItems.value.filter(item => item.type === 'apiWord').slice(0, 5))

	onShow(async () => {
		setReadingTabBarTheme(false, 'pages/vocab/index')
		const day = localDayKey()
		if (todayKey.value !== day) { todayWords.value = []; todayLoaded.value = false }
		todayKey.value = day
		try {
			const [levelResult, savedLevel] = await Promise.all([readingApi.vocabularyLevels(), refreshVocabularyLevel()])
			levels.value = levelResult.items || []; selectedLevel.value = savedLevel
		} catch (_) { selectedLevel.value = cachedVocabularyLevel() }
		loadTodayWords()
		if (!selectedLevel.value && levels.value.length && !uni.getStorageSync('readEnglishVocabularyIntroSeen')) {
			uni.setStorageSync('readEnglishVocabularyIntroSeen', true)
			uni.showModal({ title:'选择学习范围', content:'选择适合自己的词汇等级，今日学习和查找单词将优先使用这个范围。以后可以随时切换。', confirmText:'选择等级', cancelText:'稍后选择', success: result => { if (result.confirm) chooseLevel() } })
		}
		recentLoading.value = !recentItems.value.length
		refreshStudyProgress().then(data => { progress.value = data; recentItems.value = serverRecentItems(data) }).catch(() => {}).finally(() => { recentLoading.value = false })
	})
	async function loadTodayWords() {
		const version = ++loadVersion
		todayLoading.value = true
		todayError.value = ''
		try { const result = await readingApi.dailyWords(selectedLevel.value); if (version !== loadVersion) return; todayKey.value = result.date; todayPlanId.value = result.planId; todayWords.value = result.items || [] }
		catch (error) { if (version === loadVersion) { todayError.value = error.message || '请检查网络后重试'; todayWords.value = []; todayPlanId.value = null } }
		finally { if (version === loadVersion) { todayLoaded.value = true; todayLoading.value = false } }
	}

	function isTodayWordDone(word) { return Boolean((todayPlanId.value ? progress.value?.dailyWordIdsByPlan?.[todayPlanId.value] : [])?.includes(Number(word.id))) }

	function openWord(word, readOnly = false, position = 0) {
		const ids = todayWords.value.map(item => item.id).join(',')
		uni.navigateTo({ url: '/pages/vocab/detail?apiWordId=' + word.id + (readOnly ? '&readonly=1' : '&study=daily&day=' + todayKey.value + '&planId=' + todayPlanId.value + '&apiWordIds=' + ids + '&apiWordPosition=' + position) })
	}

	function openTodayWord() {
		if (!requireStudyLogin(openTodayWord)) return
		progress.value = currentStudyProgress() || progress.value
		const position = Math.max(0, todayWords.value.findIndex(word => !isTodayWordDone(word)))
		const word = todayWords.value[position]
		if (word) openWord(word, false, position)
	}

	function beginTodaySpelling() {
		const first = todayWords.value[0]
		if (first) uni.navigateTo({ url: '/pages/vocab/spell?from=today&day=' + todayKey.value + '&apiWordId=' + first.id + '&apiWordIds=' + todayWords.value.map(word => word.id).join(',') + '&apiWordPosition=0' })
	}

	function openFavorites() {
		uni.navigateTo({
			url: '/pages/vocab/list'
		})
	}
</script>
<style scoped>
.today-level{display:flex;align-items:flex-end;flex-direction:column;gap:8rpx}.level-change{padding:8rpx 0 8rpx 16rpx;color:#3978ef;font-size:23rpx}
</style>
