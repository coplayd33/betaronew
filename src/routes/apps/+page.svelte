<script lang="ts">
  import { onMount } from 'svelte'
  import { listApps, type PublishedApp } from '$lib/services/published-content'
  let apps = $state<PublishedApp[]>([])
  let loading = $state(true)
  let error = $state('')
  onMount(() => { void loadApps() })
  async function loadApps() { try { apps = await listApps() } catch { error = 'មិនអាចទាញយកបញ្ជី App បានទេ។' } finally { loading = false } }
</script>
<svelte:head><title>Download App | បេតារូ</title></svelte:head>
<main class="shell"><p class="eyebrow">APP STORE</p><h1>Download App</h1><p>ស្វែងរកកម្មវិធីដែលបង្កើតដោយ បេតារូ ហើយទាញយកដោយផ្ទាល់។</p>
  {#if loading}<p>កំពុងទាញយក...</p>{:else if error}<p class="error">{error}</p>{:else if apps.length === 0}<p class="empty">មិនទាន់មាន App ដែលបានបោះពុម្ពផ្សាយទេ។</p>{:else}<div class="grid">{#each apps as app}<a class="card" href={`/apps/${app.id}`}><div class="cover" style:background-image={`linear-gradient(100deg, rgba(8, 43, 91, .45), rgba(8, 43, 91, .08)), url(${app.coverImage})`}>{#if app.logoImage}<img src={app.logoImage} alt={`${app.name} logo`} />{/if}</div><div><h2>{app.name}</h2><p>{app.summary}</p><strong>★ {app.ratingCount ? (app.ratingTotal / app.ratingCount).toFixed(1) : 'ថ្មី'}</strong></div></a>{/each}</div>{/if}
</main>
<style>.shell{width:min(100% - 2rem,74rem);margin:3rem auto 5rem;color:#17375f}.eyebrow{color:#bd7800;font-weight:800;letter-spacing:.1em;font-size:.8rem}h1,h2{font-family:var(--font-khmer-display);font-weight:400}h1{font-size:clamp(2.5rem,6vw,4.5rem);margin:.2rem 0}main>p{color:#5d738e;line-height:1.8}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:1.25rem;margin-top:2rem}.card{overflow:hidden;border:1px solid #dbe6ef;border-radius:1rem;background:#fff;color:inherit;text-decoration:none;box-shadow:0 10px 26px rgba(17,58,104,.08);transition:transform .2s}.card:hover{transform:translateY(-4px)}.cover{height:150px;background:#174a8d center/cover;display:flex;align-items:end;padding:1rem}.cover img{width:70px;height:70px;border:3px solid white;border-radius:18px;object-fit:cover;background:white}.card>div:last-child{padding:1rem 1.1rem}.card h2{margin:0;font-size:1.55rem}.card p{min-height:3rem;color:#60748e;line-height:1.6}.card strong{color:#c47a00}.error{color:#b42318}.empty{padding:2rem;background:#f3f7fb;border-radius:.8rem}@media(max-width:500px){.shell{width:min(100% - 1.25rem,74rem);margin-top:1.5rem}}</style>
