<script>
	import { clearLegacyLocalProgress } from './services/legacy-progress-cleanup.js'
	export default {
		onLaunch: function() {
			clearLegacyLocalProgress()
			console.log('App Launch')
		},
		onShow: function() {
			console.log('App Show')
		},
		onHide: function() {
			console.log('App Hide')
		}
	}
</script>

<style>
	@import './styles/study.css';
</style>
