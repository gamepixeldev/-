<template>
	<StudyLayout v-if="ready" title="拼句练习" :toast="toastMessage">
		<view class="page puzzleplay-page">
			<view class="progress-row">
				<view class="progress-track">
					<view class="progress-fill"
						:style="{width: ((sentenceIndex + (answered ? 1 : 0)) / currentSet.sentences.length * 100) + '%'}">
					</view>
				</view><text class="muted">{{ sentenceIndex + 1 }} / {{ currentSet.sentences.length }}</text>
			</view><text class="question-type">{{ currentSet.title }}</text><text
				class="puzzle-cn">{{ puzzle.promptCn }}</text><text class="hint-link puzzle-hint"
				@tap="requestAnswerHint">需要提示？</text>
			<view class="placed-words">
				<view v-for="(word,i) in chosenWords" :key="i" class="puzzle-slot">
					<view v-if="word" class="word-token chosen"
						:class="{ 'answer-correct': checked && positions[i], 'answer-wrong': checked && !positions[i] }"
						@tap="unpick(i)">{{ word.text }}</view>
					<view v-else class="puzzle-empty-slot"></view>
				</view>
			</view>
			<view class="word-bank">
				<view v-for="(word,i) in bank" :key="i" class="word-token" :class="{used: usedIndexes.includes(i)}"
					@tap="pick(i)">{{ word.text }}</view>
			</view>
			<view v-if="checked" class="explanation" :class="{ 'feedback-wrong': !correct }"><text
					class="explanation-title">{{ correct ? '语序正确！' : '标红的词块位置不对，调整后再试' }}</text><text v-if="correct"
					class="explanation-text">{{ chosenWords.map(word => word.text).join(' ') }}</text></view>
			<view class="bottom-action"><button class="primary-button"
					@tap="checkOrNext">{{ answered ? (sentenceIndex < currentSet.sentences.length - 1 ? '下一句' : '完成练习') : '检查答案' }}</button>
			</view>
			<FeedbackEntry target-type="puzzle" :target-id="currentSet.id" :target-title="currentSet.title" />
			<!-- #ifdef MP-WEIXIN -->
			<view v-if="puzzleAdVisible" class="study-ad-slot">
				<ad :unit-id="adSettings.puzzleAdUnitId" @error="puzzleAdVisible = false" />
			</view>
			<!-- #endif -->
		</view>
		<RewardedHintAnswer :model="answerModal" @close="closeAnswerModal" />
	</StudyLayout>
</template>
<script setup>
	import {
		computed,
		onUnmounted,
		ref
	} from 'vue'
	import {
		onLoad
	} from '@dcloudio/uni-app'
	import StudyLayout from '../../components/StudyLayout.vue'
	import FeedbackEntry from '../../components/FeedbackEntry.vue'
	import RewardedHintAnswer from '../../components/RewardedHintAnswer.vue'
	import {
		readingApi
	} from '../../services/reading-api.js'
	import {
		requireStudyLogin,
		savePuzzleOnServer
	} from '../../services/study-progress-api.js'
	import {
		useRewardedHint
	} from '../../composables/useRewardedHint.js'
	defineOptions({
		inheritAttrs: false
	})

	const ready = ref(false)
	const setId = ref(0)
	const sentenceIndex = ref(0)
	const currentSet = ref({
		title: '',
		sentences: []
	})
	const puzzle = computed(() => currentSet.value.sentences[sentenceIndex.value] || {
		promptCn: '',
		tokens: []
	})
	const bank = ref([])
	const chosenWords = ref([])
	const usedIndexes = ref([])
	const answered = ref(false)
	const checked = ref(false)
	const correct = ref(false)
	const positions = ref([])
	const hintAnswer = ref('')
	const toastMessage = ref('')
	const adSettings = ref({
		puzzleAdsEnabled: false,
		puzzleAdUnitId: ''
	})
	const puzzleAdVisible = ref(false)
	const {
		request,
		prepare: prepareHintConfig,
		answerModal,
		closeAnswer: closeAnswerModal
	} = useRewardedHint()
	let toastTimer

	onLoad(async options => {
		prepareHintConfig().then(config => {
			adSettings.value = config
			puzzleAdVisible.value = Boolean(config.puzzleAdsEnabled && config.puzzleAdUnitId)
		}).catch(() => {})
		setId.value = Number(options.id)
		try {
			currentSet.value = await readingApi.puzzleSet(setId.value)
			const requestedSentence = Number(options.sentence || 0)
			sentenceIndex.value = Math.max(0, Math.min(requestedSentence, currentSet.value.sentences.length -
				1))
			resetSentence();
			ready.value = true
		} catch (error) {
			uni.showToast({
				title: error.message || '拼句加载失败',
				icon: 'none'
			});
			uni.navigateBack()
		}
	})
	onUnmounted(() => clearTimeout(toastTimer))

	function toast(message) {
		toastMessage.value = message;
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => {
			toastMessage.value = ''
		}, 1800)
	}

	function resetSentence() {
		hintAnswer.value = String(puzzle.value.answerText || '')
		bank.value = [...puzzle.value.tokens].sort(() => Math.random() - .5)
		chosenWords.value = Array(bank.value.length).fill(null)
		usedIndexes.value = []
		answered.value = false
		checked.value = false
		correct.value = false
		positions.value = []
	}

	function pick(index) {
		if (answered.value || usedIndexes.value.includes(index)) return
		const slot = chosenWords.value.findIndex(word => !word)
		if (slot < 0) return
		chosenWords.value[slot] = {
			...bank.value[index],
			bankIndex: index
		}
		usedIndexes.value.push(index)
		checked.value = false
	}

	function unpick(position) {
		if (answered.value || !chosenWords.value[position]) return
		const bankIndex = chosenWords.value[position].bankIndex
		chosenWords.value[position] = null
		usedIndexes.value = usedIndexes.value.filter(index => index !== bankIndex)
		checked.value = false
	}
	async function checkOrNext() {
		if (answered.value) {
			if (sentenceIndex.value < currentSet.value.sentences.length - 1) {
				sentenceIndex.value++;
				resetSentence()
			} else {
				toast('这组练习完成');
				uni.navigateBack({
					fail: () => uni.switchTab({
						url: '/pages/puzzle/index'
					})
				})
			}
			return
		}
		if (chosenWords.value.some(word => !word)) {
			toast('先把所有单词拼完');
			return
		}
		if (!requireStudyLogin(checkOrNext)) return
		try {
			const result = await readingApi.checkPuzzleSentence(puzzle.value.id, chosenWords.value.map(word => word
				.id))
			correct.value = result.correct;
			positions.value = result.positions;
			checked.value = true
			if (!result.correct) return
			await savePuzzleOnServer(setId.value, sentenceIndex.value + 1)
			answered.value = true
		} catch (error) {
			toast(error.message || '进度保存失败，请重试')
		}
	}
	async function requestAnswerHint() {
		if (!hintAnswer.value) {
			toast('提示暂不可用，请稍后重试');
			return
		}
		const sourceSet = setId.value
		const sourceIndex = sentenceIndex.value
		const sentenceId = puzzle.value.id
		request({
			kind: 'puzzle',
			answer: hintAnswer.value,
			isCurrent: () => setId.value === sourceSet && sentenceIndex.value === sourceIndex && puzzle.value
				.id === sentenceId
		})
	}
</script>

<style scoped>
	.puzzleplay-page .placed-words {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12rpx;
		padding: 18rpx
	}

	.puzzle-slot {
		display: flex;
		align-items: center;
		min-height: 66rpx;
		min-width: 108rpx;
		max-width: 100%;
		width: auto;
		flex: none
	}

	.puzzle-slot .word-token {
		width: auto;
		min-width: 108rpx;
		max-width: 100%;
		min-height: 66rpx;
		padding: 12rpx 15rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		text-align: center;
		white-space: normal;
		overflow-wrap: anywhere;
		line-height: 1.3
	}

	.puzzle-empty-slot {
		width: 108rpx;
		min-width: 108rpx;
		height: 66rpx;
		border: 2rpx dashed #b9c8da;
		border-radius: 15rpx;
		background: #f8fafd
	}

	.puzzleplay-page :deep(.feedback-entry) {
		margin: 28rpx 0 8rpx;
		min-height: 76rpx
	}

	.study-ad-slot {
		margin: 26rpx 0 18rpx;
		overflow: hidden;
		border-radius: 18rpx
	}
</style>