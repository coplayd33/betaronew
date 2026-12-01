<script lang="ts">
  import { onMount } from 'svelte'
  import { page } from '$app/state'
  import { getPost, type PublishedPost } from '$lib/services/published-content'
  let post = $state<PublishedPost | null>(null); let loading = $state(true); let error = $state('')
  onMount(() => { void loadPost() })
  async function loadPost() { try { post = await getPost(page.params.id ?? '') } catch { error = 'មិនអាចទាញយកអត្ថបទបានទេ។' } finally { loading = false } }
</script>
<svelte:head><title>{post?.title || 'អត្ថបទ'} | បេតារូ</title></svelte:head>
{#if loading}<main class="shell">កំពុងទាញយក...</main>{:else if !post}<main class="shell">{error || 'រកមិនឃើញអត្ថបទនេះទេ។'}</main>{:else}<main class="shell"><a href={post.type === 'culture' ? '/#culture' : '/courses'}>← ត្រឡប់ក្រោយ</a><p class="eyebrow">{post.type === 'culture' ? 'វប្បធម៌ខ្មែរ' : 'មេរៀន'}</p><h1 style:color={post.titleColor} style:font-family={post.titleFont}>{post.title}</h1><p class="body">{post.description}</p>{#if post.images.length}<div class="gallery">{#each post.images as image, index}<img src={image} alt={`${post.title} រូបភាព ${index + 1}`} />{/each}</div>{/if}</main>{/if}
<style>.shell{width:min(100% - 2rem,52rem);margin:3rem auto 5rem;color:#224669}.shell>a{color:#0d4b9b;font-weight:700;text-decoration:none}.eyebrow{margin:2rem 0 .4rem;color:#c47a00;font-weight:800;letter-spacing:.1em;font-size:.8rem}h1{margin:0;line-height:1.35;font-size:clamp(2.4rem,6vw,4.5rem);font-weight:400}.body{white-space:pre-wrap;color:#4d6681;font-family:var(--font-khmer-text);font-size:1.08rem;line-height:2}.gallery{display:grid;gap:1rem;margin-top:2rem}.gallery img{width:100%;border-radius:1rem;max-height:36rem;object-fit:cover;background:#e7eef4}@media(max-width:500px){.shell{width:min(100% - 1.25rem,52rem);margin:1.5rem auto 3rem}}</style>
