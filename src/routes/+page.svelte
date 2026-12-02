<script lang="ts">
	import { ArrowRight, ArrowUpRight, BookOpen, Landmark, Search, Sprout, Users } from 'lucide-svelte'
	import { authState } from '$lib/auth.svelte'
	import { getPath, navigate } from '$lib/utils/navigation'

	let searchTerm = $state('')
	let selectedCategory = $state('')

	const categories = [
		{ label: 'គណិតវិទ្យា', value: 'គណិតវិទ្យា' },
		{ label: 'ភាសាខ្មែរ', value: 'ភាសាខ្មែរ' },
		{ label: 'ភាសាអង់គ្លេស', value: 'ភាសាអង់គ្លេស' },
		{ label: 'វិទ្យាសាស្ត្រ', value: 'វិទ្យាសាស្ត្រ' },
		{ label: 'ប្រវត្តិសាស្ត្រ', value: 'ប្រវត្តិសាស្ត្រ' },
		{ label: 'វប្បធម៌ខ្មែរ', value: 'វប្បធម៌ខ្មែរ' }
	]

	const cultureStories = [
		{
			kicker: 'ភាសា',
			title: 'ភាសាខ្មែរ',
			body: 'រៀនអាន សរសេរ និងសន្ទនាដោយភាពជឿជាក់។',
			mark: 'ក'
		},
		{
			kicker: 'ប្រវត្តិសាស្ត្រ',
			title: 'អរិយធម៌អង្គរ',
			body: 'ស្វែងយល់ពីមរតកដ៏រស់រវើក ដែលបន្តបំផុសគំនិតយើង។',
			mark: 'អ'
		},
		{
			kicker: 'សហគមន៍',
			title: 'ជំនាញសម្រាប់ថ្ងៃស្អែក',
			body: 'ភ្ជាប់ចំណេះដឹងក្នុងថ្នាក់រៀនទៅការងារ និងជីវិតពិត។',
			mark: 'គ'
		}
	]

	const heroBackground = getPath('/images/khmer-learning-hero.webp')

	function submitSearch(event: SubmitEvent) {
		event.preventDefault()
		const params = new URLSearchParams()
		const query = searchTerm.trim()

		if (query) params.set('q', query)
		if (selectedCategory) params.set('categories', selectedCategory)

		const search = params.toString()
		void navigate(`/courses${search ? `?${search}` : ''}`)
	}
</script>

<svelte:head>
	<title>បេតារូ | រៀន ស្វែងយល់ រីកចម្រើន</title>
	<meta
		name="description"
		content="បេតារូ ជាវេទិកាសិក្សាភាសាខ្មែរ សម្រាប់ស្វែងយល់ពីជំនាញថ្មីៗ និងវប្បធម៌ខ្មែរ។"
	/>
</svelte:head>

<section
	class="home-hero"
	style:background-image={`linear-gradient(90deg, rgba(7, 30, 76, 0.91) 0%, rgba(8, 50, 112, 0.76) 46%, rgba(8, 55, 116, 0.13) 100%), url("${heroBackground}")`}
>
	<div class="hero-shell">
		<div class="hero-copy">
			<p class="eyebrow">វេទិកាសិក្សាសម្រាប់កម្ពុជា</p>
			<h1>រៀន <span>•</span> ស្វែងយល់ <span>•</span> រីកចម្រើន</h1>
			<p class="hero-description">
				បើកទ្វារទៅកាន់ចំណេះដឹងថ្មីៗ បង្កើតជំនាញសម្រាប់ថ្ងៃស្អែក និងភ្ជាប់ជាមួយរឿងរ៉ាវរបស់យើង។
			</p>

			<form class="course-search" onsubmit={submitSearch} role="search">
				<label class="sr-only" for="homepage-course-search">ស្វែងរកវគ្គសិក្សា</label>
				<div class="search-input-wrap">
					<Search size={20} strokeWidth={2.2} aria-hidden="true" />
					<input
						id="homepage-course-search"
						bind:value={searchTerm}
						placeholder="ស្វែងរកវគ្គសិក្សា មេរៀន ឬប្រធានបទ..."
						autocomplete="off"
					/>
				</div>
				<label class="sr-only" for="homepage-category">ជ្រើសប្រភេទវគ្គសិក្សា</label>
				<select id="homepage-category" bind:value={selectedCategory}>
					<option value="">គ្រប់ប្រភេទ</option>
					{#each categories as category}
						<option value={category.value}>{category.label}</option>
					{/each}
				</select>
				<button type="submit">ស្វែងរក <ArrowRight size={18} aria-hidden="true" /></button>
			</form>

			<div class="hero-actions">
				<a class="primary-action" href={getPath('/courses')}>រកមើលវគ្គសិក្សា <ArrowRight size={18} aria-hidden="true" /></a>
				{#if authState.user}
					<a class="text-action" href={getPath('/dashboard')}>បន្តការសិក្សា <ArrowUpRight size={17} aria-hidden="true" /></a>
				{:else}
					<a class="text-action" href={getPath('/auth/login')}>ចូលគណនី <ArrowUpRight size={17} aria-hidden="true" /></a>
				{/if}
			</div>
		</div>
	</div>
</section>

<section class="learning-paths" aria-labelledby="learning-paths-title">
	<div class="section-heading">
		<p class="section-kicker">ចាប់ផ្តើមពីទីនេះ</p>
		<h2 id="learning-paths-title">ចំណេះដឹងសម្រាប់គ្រប់ជំហាន</h2>
		<p>ជ្រើសរើសប្រធានបទដែលអ្នកចង់ស្វែងយល់ ហើយបន្តទៅកាន់វគ្គសិក្សាដែលសមស្រប។</p>
	</div>
	<div class="path-grid">
		<a class="path-card cobalt" href={getPath('/courses?categories=គណិតវិទ្យា')}>
			<div class="path-icon"><BookOpen size={25} aria-hidden="true" /></div>
			<div class="path-content"><span>គណិតវិទ្យា</span><small>គិត វិភាគ និងដោះស្រាយបញ្ហា</small></div>
			<ArrowUpRight class="path-arrow" size={20} aria-hidden="true" />
		</a>
		<a class="path-card gold" href={getPath('/courses?categories=ភាសាខ្មែរ')}>
			<div class="path-icon"><Users size={25} aria-hidden="true" /></div>
			<div class="path-content"><span>ភាសាខ្មែរ</span><small>អាន សរសេរ និងស្រឡាញ់ភាសាជាតិ</small></div>
			<ArrowUpRight class="path-arrow" size={20} aria-hidden="true" />
		</a>
		<a class="path-card sky" href={getPath('/courses?categories=ភាសាអង់គ្លេស')}>
			<div class="path-icon"><Sprout size={25} aria-hidden="true" /></div>
			<div class="path-content"><span>ភាសាអង់គ្លេស</span><small>ទំនាក់ទំនងជាមួយពិភពលោក</small></div>
			<ArrowUpRight class="path-arrow" size={20} aria-hidden="true" />
		</a>
		<a class="path-card navy" href={getPath('/courses?categories=វិទ្យាសាស្ត្រ')}>
			<div class="path-icon"><BookOpen size={25} aria-hidden="true" /></div>
			<div class="path-content">
				<span>វិទ្យាសាស្ត្រ</span>
				<small>សាកល្បង សង្កេត និងស្វែងយល់</small>
			</div>
			<ArrowUpRight class="path-arrow" size={20} aria-hidden="true" />
		</a>
		<a class="path-card gold" href={getPath('/courses?categories=ប្រវត្តិសាស្ត្រ')}>
			<div class="path-icon"><Landmark size={25} aria-hidden="true" /></div>
			<div class="path-content">
				<span>ប្រវត្តិសាស្ត្រ</span>
				<small>ស្វែងយល់អំពីអតីតកាលរបស់យើង</small>
			</div>
			<ArrowUpRight class="path-arrow" size={20} aria-hidden="true" />
		</a>
		<a class="path-card cobalt" href={getPath('/courses?categories=វប្បធម៌ខ្មែរ')}>
			<div class="path-icon"><Landmark size={25} aria-hidden="true" /></div>
			<div class="path-content">
				<span>វប្បធម៌ខ្មែរ</span>
				<small>សិល្បៈ ប្រពៃណី និងអត្តសញ្ញាណ</small>
			</div>
			<ArrowUpRight class="path-arrow" size={20} aria-hidden="true" />
		</a>
	</div>
</section>

<section class="culture-section" id="culture" aria-labelledby="culture-title">
	<div class="culture-intro">
		<p class="section-kicker">វប្បធម៌ និងអត្តសញ្ញាណ</p>
		<h2 id="culture-title">រៀនជាមួយឫសគល់របស់យើង</h2>
		<p>
			ការសិក្សាមិនមែនជាការទទួលយកចំណេះដឹងតែប៉ុណ្ណោះទេ។ វាជាការយល់ដឹងពីអ្វីដែលធ្វើឱ្យយើងជាយើង។
		</p>
		<a href={getPath('/posts?type=culture')} class="culture-link">មើលអត្ថបទវប្បធម៌ទាំងអស់ <ArrowRight size={18} aria-hidden="true" /></a>
	</div>
	<div class="culture-grid">
		{#each cultureStories as story, index}
			<article class:featured={index === 0} class="culture-card">
				<div class="culture-mark" aria-hidden="true">{story.mark}</div>
				<div>
					<p>{story.kicker}</p>
					<h3>{story.title}</h3>
					<span>{story.body}</span>
				</div>
				<ArrowUpRight size={19} aria-hidden="true" />
			</article>
		{/each}
	</div>
</section>

<section class="about-section" id="about" aria-labelledby="about-title">
	<div class="about-icon"><Landmark size={30} aria-hidden="true" /></div>
	<div>
		<p class="section-kicker">អំពីបេតារូ</p>
		<h2 id="about-title">កន្លែងដែលការរៀនមានអារម្មណ៍ថាជិតស្និទ្ធ</h2>
	</div>
	<p>
		បេតារូនាំយកវគ្គសិក្សា ឧបករណ៍ និងសហគម៍មកជាមួយគ្នា ដើម្បីឱ្យអ្នករៀនអាចរីកចម្រើនតាមល្បឿនរបស់ខ្លួន។
	</p>
	<a href={getPath('/courses')} class="about-action">មើលវគ្គសិក្សាទាំងអស់ <ArrowRight size={18} aria-hidden="true" /></a>
</section>

<style>
	:global(html) {
		scroll-behavior: smooth;
	}

	:global(.sr-only) {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.home-hero {
		min-height: min(44rem, calc(100vh - 4rem));
		background-position: center;
		background-size: cover;
		color: #fff;
		display: grid;
		align-items: center;
	}

	.hero-shell,
	.learning-paths,
	.culture-section,
	.about-section {
		width: min(100% - 2.5rem, 74rem);
		margin-inline: auto;
	}

	.hero-shell { padding: 5.5rem 0; }
	.hero-copy { width: min(100%, 41rem); }
	.eyebrow, .section-kicker {
		margin: 0 0 .75rem;
		font-size: .8rem;
		font-weight: 800;
		letter-spacing: .08em;
		text-transform: uppercase;
	}
	.eyebrow { color: #f8d887; }

	p { font-family: var(--font-khmer-text); }
	h1, h2, h3 { font-family: var(--font-khmer-display); font-weight: 400; }
	h1 {
		margin: 0;
		font-size: clamp(2.75rem, 6.2vw, 5.4rem);
		letter-spacing: .01em;
		line-height: 1.32;
		text-wrap: balance;
	}
	h1 span { color: #f5c54f; }
	.hero-description { max-width: 35rem; margin: 1.45rem 0 2rem; font-size: clamp(1rem, 1.7vw, 1.2rem); line-height: 1.9; color: #eaf2ff; }

	.course-search {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		gap: .5rem;
		padding: .48rem;
		background: #fff;
		border-radius: .8rem;
		box-shadow: 0 18px 50px rgba(0, 19, 54, .32);
	}
	.search-input-wrap { display: flex; align-items: center; gap: .75rem; min-width: 0; padding: 0 .8rem; color: #41628e; }
	.search-input-wrap input, .course-search select {
		width: 100%;
		min-height: 3rem;
		border: 0;
		outline: 0;
		background: transparent;
		font: inherit;
		color: #122b55;
	}
	.search-input-wrap input::placeholder { color: #7283a0; }
	.course-search select { width: 9.2rem; padding: 0 .3rem; border-left: 1px solid #dae2ef; }
	.course-search button, .primary-action, .about-action {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: .5rem;
		min-height: 3rem;
		padding: 0 1.1rem;
		border: 0;
		border-radius: .55rem;
		background: #f4b821;
		color: #172d55;
		font: 800 .94rem 'Noto Sans Khmer', 'Khmer OS', sans-serif;
		cursor: pointer;
		text-decoration: none;
		transition: transform .2s ease, background .2s ease;
	}
	.course-search button:hover, .primary-action:hover, .about-action:hover { transform: translateY(-2px); background: #ffcc4d; }
	.hero-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 1.25rem; margin-top: 1.3rem; }
	.primary-action { background: #fff; color: #123a7a; }
	.text-action, .culture-link { display: inline-flex; align-items: center; gap: .45rem; color: #fff; font-weight: 750; text-decoration: none; }
	.text-action:hover, .culture-link:hover { text-decoration: underline; text-underline-offset: .28rem; }

	.learning-paths { padding-block: 6.4rem 5.6rem; }
	.section-heading { max-width: 41rem; }
	.section-kicker { color: #c47a00; }
	h2 { margin: 0; color: #102c56; font-size: clamp(2rem, 4vw, 3.25rem); letter-spacing: .01em; line-height: 1.32; }
	.section-heading > p:last-child, .culture-intro > p:not(.section-kicker) { margin: 1rem 0 0; color: #5c6e86; line-height: 1.85; }
	.path-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.1rem; margin-top: 2.3rem; }
	.path-card { position: relative; min-height: 10.5rem; display: grid; grid-template-columns: 3.45rem minmax(0, 1fr) auto; align-items: center; gap: 1rem; padding: 1.35rem 1.45rem; border: 1px solid rgba(255,255,255,.12); border-radius: 1.15rem; color: #fff; text-decoration: none; overflow: hidden; box-shadow: 0 12px 28px rgba(11, 52, 105, .12); transition: transform .22s ease, box-shadow .22s ease, filter .22s ease; }
	.path-card::before { content: ''; position: absolute; width: 10rem; height: 10rem; right: -5rem; bottom: -6rem; border-radius: 50%; background: rgba(255,255,255,.08); }
	.path-card:hover { transform: translateY(-6px); filter: saturate(1.06); box-shadow: 0 20px 36px rgba(11, 52, 105, .22); }
	.path-icon { width: 3.45rem; height: 3.45rem; display: grid; place-items: center; border-radius: 50%; background: rgba(255,255,255,.14); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
	.gold .path-icon { background: #ffc85a; color: #17375f; }
	.path-content { display: grid; min-width: 0; gap: .35rem; }
	.path-card span { margin: 0; font-size: 1.42rem; line-height: 1.25; font-weight: 800; }
	.path-card small { max-width: 16rem; line-height: 1.55; font-size: .82rem; opacity: .9; }
	.path-card :global(.path-arrow) { align-self: end; margin-bottom: .15rem; transition: transform .22s ease; }
	.path-card:hover :global(.path-arrow) { transform: translate(3px, -3px); }

	.culture-section { display: grid; grid-template-columns: .82fr 1.18fr; gap: clamp(2.5rem, 7vw, 6rem); padding-block: 5.5rem; border-top: 1px solid #dbe5ee; }
	.culture-intro { align-self: center; }
	.culture-intro > p:not(.section-kicker) { max-width: 31rem; }
	.culture-link { margin-top: 1.65rem; color: #0d4b9b; }
	.culture-grid { display: grid; gap: .85rem; }
	.culture-card { position: relative; display: grid; grid-template-columns: auto 1fr auto; gap: 1rem; align-items: center; padding: 1.25rem 1.3rem; overflow: hidden; background: #f2f6f9; border: 1px solid #e0e9f0; border-radius: .85rem; color: #12315c; transition: transform .2s ease, background .2s ease; }
	.culture-card:hover { transform: translateX(5px); background: #e8f1fa; }
	.culture-card.featured { background: #103e81; color: #fff; border-color: #103e81; }
	.culture-mark { display: grid; place-items: center; width: 3.25rem; height: 3.25rem; border-radius: 50%; background: #d5e7f5; color: #114a9b; font-size: 1.35rem; font-weight: 800; }
	.featured .culture-mark { background: #f5c54f; color: #123b75; }
	.culture-card p { margin: 0 0 .15rem; font-size: .75rem; font-weight: 800; color: #6080a2; }
	.featured p { color: #f5d276; }
	.culture-card h3 { margin: 0; font-size: 1.28rem; line-height: 1.35; }
	.culture-card span { display: block; margin-top: .22rem; font-size: .88rem; line-height: 1.55; color: #526c8c; }
	.featured span { color: #dce9fb; }

	.about-section { display: grid; grid-template-columns: auto 1.2fr 1fr auto; align-items: center; gap: 1.7rem; margin-bottom: 5rem; padding: 2rem; border-radius: 1rem; background: #e8f1fb; }
	.about-icon { display: grid; place-items: center; width: 3.6rem; height: 3.6rem; border-radius: 50%; background: #104797; color: #fff; }
	.about-section .section-kicker { margin-bottom: .35rem; color: #b16d00; }
	.about-section h2 { font-size: 1.4rem; }
	.about-section > p { margin: 0; color: #496480; font-size: .94rem; line-height: 1.7; }
	.about-action { white-space: nowrap; background: #104797; color: #fff; }
	.about-action:hover { background: #0b3677; }

	@media (max-width: 860px) {
		.home-hero { min-height: 39rem; background-position: 61% center; }
		.hero-shell { padding-block: 4.5rem; }
		.path-grid { grid-template-columns: 1fr; }
		.path-card { min-height: 8.5rem; }
		.culture-section { grid-template-columns: 1fr; }
		.about-section { grid-template-columns: auto 1fr; }
		.about-section > p { grid-column: 1 / -1; }
		.about-action { grid-column: 1 / -1; justify-self: start; }
	}

	@media (max-width: 640px) {
		.hero-shell {
			background: linear-gradient(180deg, rgba(7,30,76,.08), rgba(7,30,76,.72));
		}
		.home-hero {
			min-height: 34rem;
			background-position: 58% center;
			background-size: cover;
		}
		.hero-shell, .learning-paths, .culture-section, .about-section { width: min(100% - 1.5rem, 74rem); }
		.home-hero { min-height: 41rem; background-position: 67% center; }
		.hero-shell { padding-block: 3.7rem; }
		h1 { font-size: clamp(2.35rem, 11vw, 3.3rem); }
		.course-search { grid-template-columns: 1fr; padding: .55rem; }
		.course-search select { width: 100%; padding: 0 .8rem; border: 0; border-top: 1px solid #dae2ef; }
		.path-grid { grid-template-columns: 1fr; }
		.path-card { min-height: 10.5rem; }
		.learning-paths { padding-block: 4.2rem; }
		.culture-section { padding-block: 4.2rem; }
		.culture-card { padding: 1.05rem; }
		.about-section { margin-bottom: 2.5rem; padding: 1.3rem; gap: 1rem; }
	}

	@media (max-width: 390px) {
		.hero-shell { padding-block: 3rem; }
		.hero-description { margin-block: 1rem 1.4rem; line-height: 1.75; }
		.hero-actions { align-items: stretch; gap: .75rem; }
		.primary-action, .text-action { width: 100%; justify-content: center; }
		.culture-card { grid-template-columns: auto 1fr; }
		.culture-card :global(svg:last-child) { display: none; }
	}
</style>
