<template>
	<StudyLayout title="单词详解" :show-back="false">
		<view class="page vocab-page">
			<view class="vocab-intro"><text class="eyebrow">VOCABULARY</text><text
					class="large-title">每天几个词，慢慢学扎实</text></view>
			<view class="card today-word-card">
				<view class="today-card-top">
					<view><text class="today-label">TODAY'S WORDS</text><text class="today-title">今日单词</text></view>
					<text class="today-date">{{ todayDateLabel }}</text>
				</view>
				<view v-if="todayLoading && !todayLoaded" class="today-loading"><view class="skeleton-line short"></view><view class="skeleton-line"></view><view class="skeleton-line medium"></view></view>
				<view v-else-if="!todayWords.length" class="today-empty"><text class="today-empty-mark">Aa</text><text class="today-empty-title">{{ todayError ? '今日单词加载失败' : '今日单词还未更新' }}</text><text class="today-empty-copy">{{ todayError || '稍后再来看看，也可以先读一篇文章。' }}</text><text v-if="todayError" class="today-retry" @tap="loadTodayWords">重新加载　›</text></view>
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

	const todayKey = ref(localDayKey())
	function openSearch() { uni.navigateTo({url:'/pages/vocab/search'}) }
	const todayWords = ref([])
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
		loadTodayWords()
		recentLoading.value = !recentItems.value.length
		refreshStudyProgress().then(data => { progress.value = data; recentItems.value = serverRecentItems(data) }).catch(() => {}).finally(() => { recentLoading.value = false })
	})
	async function loadTodayWords() {
		todayLoading.value = true
		todayError.value = ''
		try { const result = await readingApi.dailyWords(); todayKey.value = result.date; todayWords.value = result.items || [] }
		catch (error) { todayError.value = error.message || '请检查网络后重试'; todayWords.value = [] }
		finally { todayLoaded.value = true; todayLoading.value = false }
	}

	function isTodayWordDone(word) { return Boolean(progress.value?.dailyWordIdsByDate?.[todayKey.value]?.includes(Number(word.id))) }

	function openWord(word, readOnly = false, position = 0) {
		const ids = todayWords.value.map(item => item.id).join(',')
		uni.navigateTo({ url: '/pages/vocab/detail?apiWordId=' + word.id + (readOnly ? '&readonly=1' : '&study=daily&day=' + todayKey.value + '&apiWordIds=' + ids + '&apiWordPosition=' + position) })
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
