<script lang="ts">
	import '../app.css'
	import favicon from '$lib/assets/favicon.svg'
	import { onMount } from 'svelte'
	import { page } from '$app/state'
	import { initializeAuth, authState, logout } from '$lib/auth.svelte'
	import { Button } from '$lib/components/ui'
	import { LanguageSwitcher } from '$lib/components'
	import { BookOpen, LogOut, Menu, Settings, X } from 'lucide-svelte'
	import { isAdmin } from '$lib/utils/admin'
	import { initTheme } from '$lib/config/theme'
	import { getPath } from '$lib/utils/navigation'
	import { ModeWatcher } from 'mode-watcher'
	import ThemeToggle from '$lib/components/ThemeToggle.svelte'
	import { VERSION, formatBuildId, ENVIRONMENT } from '$lib/version'
	import * as m from '$lib/paraglide/messages'
	import { setLocale, getLocale } from '$lib/paraglide/runtime'
	import { getSiteBrand, getSiteBrandFromFirestore } from '$lib/site-brand'

	const { children } = $props()
	let mobileMenuOpen = $state(false)
	const homePath = getPath('/')
	let siteBrand = $state(getSiteBrand())

	const isLessonPage = $derived(
		(page.url.pathname.includes('/courses/') && page.url.pathname.includes('/learn/')) ||
		(page.url.pathname.includes('/quizzes/') && page.url.pathname.includes('/preview'))
	)

	initializeAuth()

	$effect(() => {
		const firstSegment = page.url.pathname.split('/').filter(Boolean)[0]
		if (firstSegment === 'en' || firstSegment === 'id') {
			if (getLocale() !== firstSegment) setLocale(firstSegment)
		} else if (getLocale() !== 'en') {
			setLocale('en')
		}
	})

	onMount(() => {
		initTheme()
		siteBrand = getSiteBrand()
		void getSiteBrandFromFirestore().then((brand) => { if (brand) siteBrand = brand }).catch(() => {})
		window.addEventListener('storage', refreshBrand)
		window.addEventListener('betaronew-site-brand-updated', refreshBrand)
		return () => {
			window.removeEventListener('storage', refreshBrand)
			window.removeEventListener('betaronew-site-brand-updated', refreshBrand)
		}
	})

	function refreshBrand() {
		siteBrand = getSiteBrand()
	}

	function homeAnchor(anchor: string) {
		return `${homePath}${anchor}`
	}

	function courseHref(query = '') {
		return `${getPath('/courses')}${query}`
	}

	function closeMobileMenu() {
		mobileMenuOpen = false
	}

	async function handleLogout() {
		try {
			await logout()
		} catch (error) {
			console.error('Logout failed:', error)
		}
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{siteBrand.name} | វេទិកាសិក្សា</title>
	<meta name="description" content={`${siteBrand.name} - វេទិកាសិក្សាសម្រាប់សហគមន៍កម្ពុជា`} />
</svelte:head>

<ModeWatcher />

<div class="site-shell">
	<header class="site-header">
		<div class="header-inner">
			<a href={homePath} class="brand" aria-label={`${siteBrand.name} - ទំព័រដើម`}>
				{#if siteBrand.logoUrl}<img class="brand-logo" src={siteBrand.logoUrl} alt="" />{:else}<span class="brand-mark"><BookOpen size={20} strokeWidth={2.4} aria-hidden="true" /></span>{/if}
				<span>{siteBrand.name}</span>
			</a>

			<nav class="desktop-nav" aria-label="ការរុករកមេ">
				<a href={homePath} class:active={page.url.pathname === '/'}>ទំព័រដើម</a>
				<a href={getPath('/courses')} class:active={page.url.pathname.startsWith('/courses')}>ចំណេះដឹងទូទៅ</a>
				<a href={getPath('/posts?type=culture')} class:active={page.url.searchParams.get('type') === 'culture'}>វប្បធម៌</a>
				<a href={getPath('/posts?type=lesson')} class:active={page.url.searchParams.get('type') === 'lesson'}>មេរៀន</a>
				<a href={getPath('/apps')} class:active={page.url.pathname.startsWith('/apps')}>Download App</a>
				<a href={homeAnchor('#about')}>អំពីយើង</a>
				{#if authState.user}
					<a href={getPath('/dashboard')} class:active={page.url.pathname === '/dashboard'}>ផ្ទាំងគ្រប់គ្រង</a>
					{#if isAdmin(authState.user)}
						<a href={getPath('/admin')} class:active={page.url.pathname.startsWith('/admin')}>អ្នកគ្រប់គ្រង</a>
					{/if}
				{/if}
			</nav>

			<div class="header-actions">
				<LanguageSwitcher />
				<ThemeToggle />
				{#if authState.loading}
					<span class="auth-loader" aria-label="កំពុងផ្ទុក"></span>
				{:else if authState.user}
					<a class="dashboard-link" href={getPath('/dashboard')}>គណនីរបស់ខ្ញុំ</a>
					<Button variant="ghost" size="icon" class="sign-out" onclick={handleLogout} title={m.nav_logout()}>
						<LogOut size={17} />
					</Button>
				{:else}
					<a class="login-link" href={getPath('/auth/login')}>ចូលគណនី</a>
				{/if}
				<button
					type="button"
					class="mobile-toggle"
					onclick={() => mobileMenuOpen = !mobileMenuOpen}
					aria-label={mobileMenuOpen ? 'បិទម៉ឺនុយ' : 'បើកម៉ឺនុយ'}
					aria-expanded={mobileMenuOpen}
				>
					{#if mobileMenuOpen}<X size={21} />{:else}<Menu size={21} />{/if}
				</button>
			</div>
		</div>

		{#if mobileMenuOpen}
			<button type="button" class="mobile-backdrop" onclick={closeMobileMenu} aria-label="បិទម៉ឺនុយ"></button>
			<nav class="mobile-nav" aria-label="ការរុករកលើទូរសព្ទ">
				<div class="mobile-nav-head"><span class="brand">{#if siteBrand.logoUrl}<img class="brand-logo" src={siteBrand.logoUrl} alt="" />{:else}<span class="brand-mark"><BookOpen size={18} /></span>{/if}<span>{siteBrand.name}</span></span><button type="button" class="mobile-close" onclick={closeMobileMenu} aria-label="បិទម៉ឺនុយ"><X size={20} /></button></div>
				<a href={homePath} onclick={closeMobileMenu}>ទំព័រដើម</a>
				<a href={getPath('/courses')} onclick={closeMobileMenu}>ចំណេះដឹងទូទៅ</a>
				<a href={getPath('/posts?type=culture')} onclick={closeMobileMenu}>វប្បធម៌</a>
				<a href={getPath('/posts?type=lesson')} onclick={closeMobileMenu}>មេរៀន</a>
				<a href={getPath('/apps')} onclick={closeMobileMenu}>Download App</a>
				<a href={homeAnchor('#about')} onclick={closeMobileMenu}>អំពីយើង</a>
				{#if authState.user}
					<a href={getPath('/dashboard')} onclick={closeMobileMenu}>ផ្ទាំងគ្រប់គ្រង</a>
					{#if isAdmin(authState.user)}
						<a href={getPath('/admin')} onclick={closeMobileMenu} class="admin-link"><Settings size={16} /> {m.nav_admin()}</a>
					{/if}
				{:else}
					<a href={getPath('/auth/login')} onclick={closeMobileMenu} class="mobile-login">ចូលគណនី</a>
				{/if}
			</nav>
		{/if}
	</header>

	<main class="site-main">
		{@render children()}
	</main>

	{#if !isLessonPage}
		<footer class="site-footer">
			<div class="footer-inner">
				<div class="footer-brand">
					<div class="brand footer-logo">{#if siteBrand.logoUrl}<img class="brand-logo" src={siteBrand.logoUrl} alt="" />{:else}<span class="brand-mark"><BookOpen size={18} aria-hidden="true" /></span>{/if}<span>{siteBrand.name}</span></div>
					<p>រៀន ស្វែងយល់ និងរីកចម្រើនជាមួយសហគមន៍របស់អ្នក។</p>
				</div>
				<div>
					<h2>សិក្សា</h2>
					<a href={getPath('/courses')}>វគ្គសិក្សា</a>
					<a href={getPath('/apps')}>Download App</a>
				</div>
				<div>
					<h2>ស្វែងយល់</h2>
					<a href={getPath('/posts?type=culture')}>វប្បធម៌</a>
					<a href={getPath('/posts?type=lesson')}>មេរៀន</a>
					<a href={homeAnchor('#about')}>អំពីយើង</a>
				</div>
				<div>
					<h2>ជំនួយ</h2>
					<a href="https://github.com/koosty/open-edu/wiki" target="_blank" rel="noopener noreferrer">{m.footer_help()}</a>
					<a href="https://github.com/koosty/open-edu/discussions" target="_blank" rel="noopener noreferrer">{m.footer_community()}</a>
				</div>
			</div>
			<div class="footer-base">
				<span>{m.footer_copyright({ year: new Date().getFullYear() })}</span>
				<span>v{VERSION} · Build {formatBuildId()} · {ENVIRONMENT}</span>
			</div>
		</footer>
	{/if}
</div>

<style>
	:global(body) { margin: 0; }
	.site-shell { min-height: 100vh; background: #fff; color: #122b55; }
	.site-main { min-height: 50vh; }
	.site-header { position: sticky; top: 0; z-index: 50; background: rgba(255, 255, 255, .96); border-bottom: 1px solid #e2eaf0; backdrop-filter: blur(14px); }
	.header-inner, .footer-inner, .footer-base { width: min(100% - 2.5rem, 74rem); margin-inline: auto; }
	.header-inner { display: flex; align-items: center; justify-content: space-between; min-height: 4.25rem; gap: 1.5rem; }
	.brand { display: inline-flex; flex: none; align-items: center; gap: .55rem; color: #103e81; font-family: var(--font-khmer-display); font-size: 1.3rem; font-weight: 400; letter-spacing: .01em; line-height: 1.2; text-decoration: none; }
	.brand-logo { width: 2.15rem; height: 2.15rem; border-radius: .55rem; object-fit: cover; background: #fff; box-shadow: 0 2px 8px rgba(12, 58, 110, .12); }
	.brand-mark { display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: .6rem; background: #124997; color: #fff; }
	.desktop-nav { display: flex; align-items: center; justify-content: center; gap: clamp(.85rem, 2vw, 1.65rem); margin-left: auto; }
	.desktop-nav a { position: relative; padding: 1.5rem 0 1.32rem; color: #4a6384; font-family: 'Noto Sans Khmer', 'Khmer OS', sans-serif; font-size: .84rem; font-weight: 750; text-decoration: none; white-space: nowrap; }
	.desktop-nav a::after { position: absolute; right: 0; bottom: 0; left: 0; height: 2px; background: #ecad16; content: ''; transform: scaleX(0); transition: transform .2s ease; }
	.desktop-nav a:hover, .desktop-nav a.active { color: #103e81; }
	.desktop-nav a:hover::after, .desktop-nav a.active::after { transform: scaleX(1); }
	.header-actions { display: flex; align-items: center; gap: .35rem; }
	.login-link, .dashboard-link { display: inline-flex; align-items: center; min-height: 2.35rem; padding: 0 .85rem; border-radius: .48rem; background: #104797; color: #fff; font-family: 'Noto Sans Khmer', 'Khmer OS', sans-serif; font-size: .8rem; font-weight: 800; text-decoration: none; white-space: nowrap; transition: background .2s ease, transform .2s ease; }
	.login-link:hover, .dashboard-link:hover { background: #0b3677; transform: translateY(-1px); }
	.auth-loader { width: 1.25rem; height: 1.25rem; border: 2px solid #c9d6e5; border-top-color: #104797; border-radius: 50%; animation: spin .7s linear infinite; }
	:global(.sign-out) { color: #536b89; }
	.mobile-toggle { display: none; align-items: center; justify-content: center; width: 2.35rem; height: 2.35rem; padding: 0; border: 1px solid #dbe4ed; border-radius: .48rem; background: #fff; color: #123e7d; cursor: pointer; }
	.mobile-nav { display: none; }
	.site-footer { border-top: 1px solid #d9e5ec; background: #f6f9fb; }
	.footer-inner { display: grid; grid-template-columns: 1.7fr repeat(3, 1fr); gap: 2rem; padding: 3.5rem 0 2.7rem; }
	.footer-brand p { max-width: 17rem; margin: .9rem 0 0; color: #60748e; font-family: 'Noto Sans Khmer', 'Khmer OS', sans-serif; font-size: .87rem; line-height: 1.7; }
	.footer-inner h2 { margin: .2rem 0 .8rem; color: #173c70; font-family: var(--font-khmer-display); font-size: 1.05rem; font-weight: 400; line-height: 1.3; }
	.footer-inner > div:not(.footer-brand) { display: flex; flex-direction: column; align-items: flex-start; gap: .5rem; }
	.footer-inner a { color: #62758d; font-family: 'Noto Sans Khmer', 'Khmer OS', sans-serif; font-size: .82rem; text-decoration: none; }
	.footer-inner a:hover { color: #104797; text-decoration: underline; text-underline-offset: .2rem; }
	.footer-base { display: flex; justify-content: space-between; gap: 1rem; padding: 1rem 0; border-top: 1px solid #dfe7ee; color: #718198; font-size: .7rem; }
	@keyframes spin { to { transform: rotate(360deg); } }
	@media (max-width: 1050px) { .desktop-nav { gap: .8rem; } .desktop-nav a { font-size: .76rem; } }
	@media (max-width: 900px) {
		.desktop-nav { display: none; }
		.mobile-toggle { display: inline-flex; }
		.header-actions { margin-left: auto; }
		.dashboard-link, .login-link { display: none; }
		.mobile-backdrop { position: fixed; display: block; inset: 0; z-index: 90; border: 0; background: rgba(7, 20, 43, .48); backdrop-filter: blur(3px); }
		.mobile-nav { position: fixed; display: grid; z-index: 100; top: 0; bottom: 0; left: 0; width: min(82vw, 20rem); height: 100dvh; gap: .15rem; align-content: start; padding: 1rem; border-right: 1px solid #dbe6ef; background: #fff; box-shadow: 18px 0 50px rgba(7, 31, 72, .22); }
		.mobile-nav-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: .65rem; padding-bottom: .8rem; border-bottom: 1px solid #e5edf4; }
		.mobile-close { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; border: 1px solid #dbe4ed; border-radius: .5rem; background: #f7fafd; color: #123e7d; }
		.mobile-nav a { display: flex; align-items: center; min-height: 3rem; padding: .65rem .75rem; border-radius: .55rem; color: #244d83; font-family: var(--font-khmer-text); font-size: .96rem; font-weight: 750; text-decoration: none; }
		.mobile-nav a:hover { background: #edf4fb; }
		.mobile-nav .mobile-login { display: inline-flex; width: 100%; justify-content: center; margin-top: .6rem; background: #104797; color: #fff; }
		.admin-link { gap: .45rem; }
	}
	@media (max-width: 680px) { .header-inner, .footer-inner, .footer-base { width: min(100% - 1.5rem, 74rem); } .header-actions :global(button:not(.mobile-toggle)) { display: none; } .footer-inner { grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 2.5rem 0; } .footer-brand { grid-column: 1 / -1; } .footer-base { flex-direction: column; } }
	@media (max-width: 390px) { .header-inner { gap: .65rem; min-height: 4rem; } .brand { font-size: 1.08rem; } .header-actions { gap: .1rem; } .header-actions :global(button:not(.mobile-toggle)), .header-actions :global(.language-switcher) { display: none; } .footer-inner { grid-template-columns: 1fr; gap: 1.4rem; } .footer-brand { grid-column: auto; } }
	:global(.dark) .site-shell { background: #080b12; color: #f8fafc; }
	:global(.dark) .site-header { background: rgba(8, 11, 18, .96); border-color: #263246; }
	:global(.dark) .brand, :global(.dark) .desktop-nav a { color: #f8fafc; }
	:global(.dark) .site-footer { background: #0d121c; border-color: #263246; }
	:global(.dark) .footer-inner h2, :global(.dark) .footer-inner a, :global(.dark) .footer-brand p, :global(.dark) .footer-base { color: #f8fafc; }
</style>
