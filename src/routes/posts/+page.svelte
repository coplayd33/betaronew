<script lang="ts">
  import { onMount } from 'svelte'
  import { page } from '$app/state'
  import { listPosts, type PublishedPost } from '$lib/services/published-content'
  let posts = $state<PublishedPost[]>([]); let loading = $state(true); let error = $state('')
  const type = $derived(page.url.searchParams.get('type') === 'culture' ? 'culture' : page.url.searchParams.get('type') === 'lesson' ? 'lesson' : undefined)
  const title = $derived(type === 'culture' ? 'វប្បធម៌ខ្មែរ' : type === 'lesson' ? 'មេរៀន និងឯកសារ' : 'អត្ថបទថ្មីៗ')
  onMount(() => { void loadPosts() })
  async function loadPosts() { try { posts = await listPosts(type) } catch { error = 'មិនអាចទាញយកអត្ថបទបានទេ។' } finally { loading = false } }
</script>
<svelte:head><title>{title} | បេតារូ</title></svelte:head>
<main class="shell"><p class="eyebrow">បេតារូ</p><h1>{title}</h1><p>អានអត្ថបទ និងឯកសារដែលបានរៀបចំឱ្យងាយស្រួលអាន។</p>{#if loading}<p>កំពុងទាញយក...</p>{:else if error}<p class="error">{error}</p>{:else if posts.length === 0}<p class="empty">មិនទាន់មានអត្ថបទដែលបានបោះពុម្ពផ្សាយទេ។</p>{:else}<div class="grid">{#each posts as post}<a href={`/posts/${post.id}`} class="card">{#if post.images[0]}<img src={post.images[0]} alt={post.title} />{/if}<div><span>{post.type === 'culture' ? 'វប្បធម៌ខ្មែរ' : 'មេរៀន'}</span><h2 style:color={post.titleColor} style:font-family={post.titleFont}>{post.title}</h2><p>{post.description}</p></div></a>{/each}</div>{/if}</main>
<style>.shell{width:min(100% - 2rem,74rem);margin:3rem auto 5rem;color:#17375f}.eyebrow{color:#bd7800;font-weight:800;letter-spacing:.1em;font-size:.8rem}h1,h2{font-family:var(--font-khmer-display);font-weight:400}h1{margin:.2rem 0;font-size:clamp(2.5rem,6vw,4.5rem)}main>p{color:#5d738e;line-height:1.8}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:1.25rem;margin-top:2rem}.card{overflow:hidden;border:1px solid #dbe6ef;border-radius:1rem;background:#fff;color:inherit;text-decoration:none;box-shadow:0 10px 26px rgba(17,58,104,.08);transition:transform .2s}.card:hover{transform:translateY(-4px)}.card img{width:100%;height:175px;object-fit:cover;background:#e8eff6}.card>div{padding:1rem 1.1rem}.card span{color:#bd7800;font-size:.8rem;font-weight:800}.card h2{margin:.35rem 0;font-size:1.55rem}.card p{display:-webkit-box;overflow:hidden;color:#60748e;line-height:1.65;-webkit-line-clamp:3;line-clamp:3;-webkit-box-orient:vertical}.error{color:#b42318}.empty{padding:2rem;background:#f3f7fb;border-radius:.8rem}@media(max-width:500px){.shell{width:min(100% - 1.25rem,74rem);margin-top:1.5rem}}</style>
