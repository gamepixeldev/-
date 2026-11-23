<template>
	<StudyLayout title="单词学习" theme-class="word-paper-theme" :show-back="false">
		<view class="page vocab-page">
			<view class="hero-home vocab-home-hero"><view class="eyebrow">词汇精讲</view><text class="vocab-hero-title">理解词义，<br/>掌握句中作用</text><text class="vocab-hero-sub">结合词性、用法与例句，理解词汇如何参与表达。</text><view class="hero-book vocab-book">Aa</view></view>
			<view class="card today-word-card">
				<view class="today-card-top">
					<view><text class="today-label">TODAY'S WORDS</text><text class="today-title">今日单词</text></view>
					<view class="today-level"><text v-if="bookName" class="current-book">{{ bookName }}</text><text class="level-change" @tap="chooseBook">更换词书 ›</text></view>
				</view>
				<view v-if="todayLoading && !todayLoaded" class="today-loading"><view class="skeleton-line short"></view><view class="skeleton-line"></view><view class="skeleton-line medium"></view></view>
				<view v-else-if="!todayWords.length" class="today-empty"><text class="today-empty-mark">Aa</text><text class="today-empty-title">{{ todayError ? '今日单词加载失败' : '今日单词还未更新' }}</text><text class="today-empty-copy">{{ todayError || (selectedBook ? '当前词书暂未安排单词，可以选择其他词书。' : '稍后再来看看，也可以先读一篇文章。') }}</text><text v-if="todayError" class="today-retry" @tap="loadTodayWords">重新加载　›</text></view>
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
	import { cachedVocabularyBook, refreshVocabularyBook } from '../../services/vocabulary-book.js'

	const todayKey = ref(localDayKey())
	function openSearch() { uni.navigateTo({url:'/pages/vocab/search'}) }
	const todayWords = ref([])
	const todayPlanId = ref(null)
	const selectedBook = ref(cachedVocabularyBook())
	const books = ref([])
	let loadVersion = 0
	const bookName = computed(() => books.value.find(book => Number(book.id) === selectedBook.value)?.title || '')
	function chooseBook() { uni.navigateTo({url:'/pages/vocab/books'}) }
	const todayLoading = ref(false)
	const todayLoaded = ref(false)
	const todayError = ref('')
	const recentLoading = ref(true)
	const progress = ref(currentStudyProgress())
	const recentItems = ref(serverRecentItems())
	const completedCount = computed(() => todayWords.value.filter(isTodayWordDone).length)
	const progressPercent = computed(() => todayWords.value.length ? completedCount.value / todayWords.value.length * 100 : 0)
	const favorites = computed(() => progress.value?.favoriteWordIds || [])
	const recentWords = computed(() => recentItems.value.filter(item => item.type === 'apiWord').slice(0, 5))

	onShow(async () => {
		setReadingTabBarTheme('paper', 'pages/vocab/index')
		const day = localDayKey()
		if (todayKey.value !== day) { todayWords.value = []; todayLoaded.value = false }
		todayKey.value = day
		try {
			const [bookResult, savedBook] = await Promise.all([readingApi.vocabularyBooks(), refreshVocabularyBook()])
			books.value = bookResult.items || []; selectedBook.value = savedBook
		} catch (_) { selectedBook.value = cachedVocabularyBook() }
		loadTodayWords()
		if (!selectedBook.value && books.value.length && !uni.getStorageSync('readEnglishVocabularyBookIntroSeen')) {
			uni.setStorageSync('readEnglishVocabularyBookIntroSeen', true)
			uni.showModal({title:'选择一本词书', content:'选择适合自己的词书，每天学习其中的单词。以后可以随时更换。', confirmText:'选择词书', cancelText:'稍后选择', success: result => { if (result.confirm) chooseBook() }})
		}
		recentLoading.value = !recentItems.value.length
		refreshStudyProgress().then(data => { progress.value = data; recentItems.value = serverRecentItems(data) }).catch(() => {}).finally(() => { recentLoading.value = false })
	})
	async function loadTodayWords() {
		const version = ++loadVersion
		todayLoading.value = true
		todayError.value = ''
		try { const result = await readingApi.dailyBookWords(selectedBook.value); if (version !== loadVersion) return; todayKey.value = result.date; todayPlanId.value = result.planId; todayWords.value = result.items || [] }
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
.today-level{display:flex;align-items:flex-end;flex-direction:column;gap:8rpx}.current-book{max-width:230rpx;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#8798ae;font-size:22rpx}.level-change{padding:14rpx 24rpx;border-radius:22rpx;background:#e4edff;color:#2866d7;font-size:25rpx;font-weight:700}
:global(.word-paper-theme){background:#f6efdf!important}
:global(.word-paper-theme .status-spacer),:global(.word-paper-theme .topbar){background:#f6efdf!important}
:global(.word-paper-theme .topbar){border-bottom-color:#e5d6b8!important}
:global(.word-paper-theme .top-title),:global(.word-paper-theme .back-arrow){color:#663b24!important}
:global(.word-paper-theme .page-scroll){background:#f8f3e8!important}
.vocab-page{background:#f8f3e8}
.vocab-page .vocab-home-hero{border:2rpx solid #d7b871;background:linear-gradient(145deg,#fffaf0 0%,#f4e7ca 100%);box-shadow:0 7rpx 0 #eadbbd,0 13rpx 24rpx rgba(104,67,37,.08)}
.vocab-page .vocab-home-hero .eyebrow{color:#9a7452}
.vocab-page .vocab-hero-title{color:#663b24}
.vocab-page .vocab-hero-sub{color:#927963}
.vocab-page .vocab-home-hero .hero-book{color:#70452c;box-shadow:8rpx 10rpx 0 #d6bc81,0 12rpx 24rpx rgba(104,67,37,.12)}
.vocab-page .today-word-card{border-color:#d7b871;background:linear-gradient(145deg,#fffdf7 0%,#f8eed9 100%);box-shadow:0 6rpx 0 #eadbbd,0 11rpx 22rpx rgba(104,67,37,.07)}
.vocab-page .today-label{color:#98744f}
.vocab-page .today-title{color:#663b24}
.vocab-page .today-level .current-book{color:#927963}
.vocab-page .level-change{background:#edf0d4;color:#70502e}
.vocab-page .today-progress-row{color:#927963}
.vocab-page .today-progress-row text:first-child{color:#73502f}
.vocab-page .today-word-card .progress-track{background:#e6dcc7}
.vocab-page .today-word-card .progress-fill{background:#b9c66f}
.vocab-page .today-chip{background:#fffaf0;color:#79573a;border:1rpx solid #eadfc7}
.vocab-page .today-chip-done{background:#e9efd6;color:#667143;border-color:#d6dfb4}
.vocab-page .today-word-card .primary-button,.vocab-page .study-empty-action{background:#c4ce75;color:#653b24;box-shadow:0 7rpx 16rpx rgba(137,148,65,.2)}
.vocab-page .today-spell-link{color:#815c3d}
.vocab-page .favorite-entry{border-color:#e4d4b8;background:#fffdf8;box-shadow:0 5rpx 14rpx rgba(104,67,37,.05)}
.vocab-page .shortcut-title{color:#68452e}
.vocab-page .shortcut-meta{color:#927963}
.vocab-page .shortcut-symbol{background:#f0e5cd;color:#896342}
.vocab-page .shortcut-star{background:#f6e5b4;color:#a97825}
.vocab-page .section-title{color:#663b24}
.vocab-page .word-row{background:#fffdf8;border:1rpx solid #eadfc7;box-shadow:0 5rpx 14rpx rgba(104,67,37,.05)}
.vocab-page .word-main{color:#68452e}
.vocab-page .word-sub{color:#927963}
.vocab-page .study-empty-state{border-color:#eadfc7;background:linear-gradient(150deg,#fffdf8,#f7eedc);box-shadow:0 8rpx 20rpx rgba(104,67,37,.05)}
.vocab-page .study-empty-icon{background:#f0e5cd;color:#98744f}
.vocab-page .study-empty-title{color:#68452e}
.vocab-page .study-empty-copy{color:#927963}
.vocab-page .study-empty-action{background:transparent;color:#815c3d;box-shadow:none}
</style>
