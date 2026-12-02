<script lang="ts">
  import { goto } from '$app/navigation'
  import { authState } from '$lib/auth.svelte'
  import { isAdmin } from '$lib/utils/admin'
  import { saveApp, savePost, type PublishedPost } from '$lib/services/published-content'
  import { storage } from '$lib/firebase'
  import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
  import { getSiteBrand, saveSiteBrand, saveSiteBrandToFirestore, getSiteBrandFromFirestore, type SiteBrand } from '$lib/site-brand'

  type Mode = 'app' | PublishedPost['type']
  let mode = $state<Mode>('app')
  let saving = $state(false)
  let message = $state('')
  let error = $state('')

  let app = $state({
    name: '', summary: '', description: '', coverImage: '', logoImage: '', downloadUrl: '', version: '', isPublished: true,
  })
  let post = $state({
    title: '', description: '', imagesText: '', titleColor: '#103e81', titleFont: 'Koulen', isPublished: true,
  })
  let siteBrand = $state<SiteBrand>(getSiteBrand())

  $effect(() => {
    if (!authState.loading && !isAdmin(authState.user)) void goto('/auth/login')
  })

  async function submit() {
    error = ''
    message = ''
    saving = true
    const timeout = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('ការរក្សាទុកអស់ពេលសាកល្បង។ សូមពិនិត្យការតភ្ជាប់ Internet និងព្យាយាមម្ដងទៀត។')), 20000)
    })
    try {
      if (mode === 'app') {
        if (!app.name.trim() || !app.downloadUrl.trim()) throw new Error('សូមបញ្ចូលឈ្មោះ App និងតំណភ្ជាប់ Download។')
        const id = await Promise.race([saveApp({ ...app, name: app.name.trim(), summary: app.summary.trim(), description: app.description.trim() }), timeout])
        message = 'បានរក្សាទុក App រួចរាល់។'
        app = { name: '', summary: '', description: '', coverImage: '', logoImage: '', downloadUrl: '', version: '', isPublished: true }
        void goto(`/apps/${id}`)
      } else {
        if (!post.title.trim() || !post.description.trim()) throw new Error('សូមបញ្ចូលចំណងជើង និងអត្ថបទ។')
        const images = post.imagesText.split('\n').map((value) => value.trim()).filter(Boolean)
        const id = await Promise.race([savePost({ type: mode, title: post.title.trim(), description: post.description.trim(), images, titleColor: post.titleColor, titleFont: post.titleFont, isPublished: post.isPublished }), timeout])
        message = 'បានបោះពុម្ពផ្សាយអត្ថបទរួចរាល់។'
        post = { title: '', description: '', imagesText: '', titleColor: '#103e81', titleFont: 'Koulen', isPublished: true }
        void goto(`/posts/${id}`)
      }
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'មិនអាចរក្សាទុកបានទេ។'
    } finally {
      saving = false
    }
  }

  async function uploadFile(event: Event, folder: 'apps' | 'posts', assign: (url: string) => void) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return

    const maxSize = folder === 'apps' ? 100 * 1024 * 1024 : 20 * 1024 * 1024
    if (file.size > maxSize) {
      error = folder === 'apps' ? 'ឯកសារ App ត្រូវតែតូចជាង 100 MB។' : 'រូបភាពត្រូវតែតូចជាង 20 MB។'
      input.value = ''
      return
    }

    try {
      saving = true
      error = ''
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
      const storageRef = ref(storage, `${folder}/${Date.now()}-${safeName}`)
      await Promise.race([
        uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('ការអាប់ឡូតអស់ពេល។ សូមពិនិត្យ Storage និងទំហំរូបភាព។')), 90000))
      ])
      assign(await getDownloadURL(storageRef))
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'មិនអាចអាប់ឡូតឯកសារបានទេ។'
    } finally {
      saving = false
      input.value = ''
    }
  }

  async function handleAppCoverUpload(event: Event) {
    await uploadFile(event, 'apps', (url) => app.coverImage = url)
  }

  async function handleAppLogoUpload(event: Event) {
    await uploadFile(event, 'apps', (url) => app.logoImage = url)
  }

  async function uploadPostImages(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const files = Array.from(input.files || [])
    if (!files.length) return

    saving = true
    error = ''
    for (const file of files) {
      if (file.size > 20 * 1024 * 1024) {
        error = 'រូបភាពត្រូវតែតូចជាង 20 MB។'
        continue
      }
      try {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
        const storageRef = ref(storage, `posts/${Date.now()}-${safeName}`)
        await Promise.race([
          uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' }),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error('ការអាប់ឡូតរូបភាពអស់ពេល។')), 90000))
        ])
        const url = await getDownloadURL(storageRef)
        post.imagesText = post.imagesText ? `${post.imagesText}\n${url}` : url
      } catch (cause) {
        error = cause instanceof Error ? cause.message : 'មិនអាចអាប់ឡូតរូបភាពបានទេ។'
      }
    }
    saving = false
    input.value = ''
  }

  async function uploadSiteLogo(event: Event) {
    await uploadFile(event, 'apps', (url) => siteBrand.logoUrl = url)
  }

  async function saveBrand() {
    const brand = { name: siteBrand.name.trim() || 'បេតារូ', logoUrl: siteBrand.logoUrl.trim() }
    saveSiteBrand(brand)
    siteBrand = brand
    window.dispatchEvent(new CustomEvent('betaronew-site-brand-updated', { detail: brand }))
    message = 'បានរក្សាទុកឈ្មោះ និង Logo វេបសាយ។'
    try {
      await Promise.race([
        saveSiteBrandToFirestore(brand),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))
      ])
    } catch {
      message = 'បានរក្សាទុកក្នុងឧបករណ៍នេះ។ Logo/Name នឹងអាប់ដេតភ្លាម។'
    }
  }
</script>

<svelte:head><title>បោះពុម្ពផ្សាយ | បេតារូ</title></svelte:head>

{#if authState.loading}
  <main class="shell"><p>កំពុងផ្ទៀងផ្ទាត់សិទ្ធិ...</p></main>
{:else if isAdmin(authState.user)}
  <main class="shell">
    <a class="back" href="/admin">← ត្រឡប់ទៅផ្ទាំងគ្រប់គ្រង</a>
    <p class="eyebrow">OWNER ADMIN</p>
    <h1>បោះពុម្ពផ្សាយមាតិកា</h1>
    <p class="intro">បង្កើត App សម្រាប់ទំព័រ Download ឬបោះពុម្ពផ្សាយអត្ថបទមេរៀន និងវប្បធម៌ខ្មែរ។</p>

    <section class="brand-settings" aria-label="ការកំណត់ប្លង់វេបសាយ">
      <h2>ឈ្មោះ និង Logo វេបសាយ</h2>
      <div class="brand-grid">
        <label>ឈ្មោះវេបសាយ
          <input bind:value={siteBrand.name} placeholder="បេតារូ" />
        </label>
        <label>រូប Logo
          <input type="file" accept="image/*" onchange={uploadSiteLogo} />
          <input bind:value={siteBrand.logoUrl} type="url" placeholder="https://.../logo.png" />
        </label>
      </div>
      {#if siteBrand.logoUrl}<img class="brand-preview" src={siteBrand.logoUrl} alt="Website logo preview" />{/if}
      <button type="button" class="save" onclick={saveBrand}>រក្សាទុកឈ្មោះ និង Logo</button>
    </section>

    <div class="tabs" role="tablist" aria-label="ប្រភេទមាតិកា">
      <button class:active={mode === 'app'} onclick={() => mode = 'app'}>App</button>
      <button class:active={mode === 'lesson'} onclick={() => mode = 'lesson'}>មេរៀន</button>
      <button class:active={mode === 'culture'} onclick={() => mode = 'culture'}>វប្បធម៌ខ្មែរ</button>
    </div>

    <form onsubmit={(event) => { event.preventDefault(); void submit() }}>
      {#if mode === 'app'}
        <label>ឈ្មោះ App <input bind:value={app.name} required placeholder="ឧ. OpenEdu KH" /></label>
        <label>សេចក្ដីសង្ខេប <input bind:value={app.summary} placeholder="ពិពណ៌នាខ្លីៗ" /></label>
        <label>ពិពណ៌នាលម្អិត <textarea bind:value={app.description} rows="7" placeholder="អាចសរសេរពីមួយអក្សររហូតដល់អត្ថបទវែងៗបាន"></textarea></label>
        <div class="two-columns">
          <label>រូបភាពផ្ទៃខាងក្រោយ
            <input type="file" accept="image/*" onchange={(event) => uploadFile(event, 'apps', (url) => app.coverImage = url)} />
            <input bind:value={app.coverImage} type="url" placeholder="តំណរូបភាព (URL)" />
          </label>
          <label>រូប Logo
            <input type="file" accept="image/*" onchange={(event) => uploadFile(event, 'apps', (url) => app.logoImage = url)} />
            <input bind:value={app.logoImage} type="url" placeholder="តំណរូប Logo (URL)" />
          </label>
        </div>
        {#if app.coverImage}<img class="preview cover-preview" src={app.coverImage} alt="Cover preview" />{/if}
        {#if app.logoImage}<img class="preview logo-preview" src={app.logoImage} alt="Logo preview" />{/if}
        <div class="two-columns">
          <label>តំណភ្ជាប់ Download App
            <input bind:value={app.downloadUrl} type="url" required placeholder="https://...apk" />
            <input type="file" accept=".apk,.zip,application/vnd.android.package-archive,application/zip,application/octet-stream" onchange={(event) => uploadFile(event, 'apps', (url) => app.downloadUrl = url)} />
          </label>
          <label>Version <input bind:value={app.version} placeholder="1.0.0" /></label>
        </div>
      {:else}
        <label>ចំណងជើង <input bind:value={post.title} required placeholder="ចំណងជើងអត្ថបទ" /></label>
        <div class="two-columns">
          <label>ពណ៌ចំណងជើង <input bind:value={post.titleColor} type="color" /></label>
          <label>Font ចំណងជើង
            <select bind:value={post.titleFont}><option value="Koulen">Koulen</option><option value="Noto Sans Khmer">Noto Sans Khmer</option><option value="serif">Serif</option></select>
          </label>
        </div>
        <label>អត្ថបទ / ការពិពណ៌នា <textarea bind:value={post.description} rows="14" required placeholder="សរសេរមាតិកាបានវែងតាមតម្រូវការ..."></textarea></label>
        <label>រូបភាពច្រើន
          <input type="file" accept="image/*" multiple onchange={(event) => uploadPostImages(event)} />
          <textarea bind:value={post.imagesText} rows="7" placeholder="អត្ថបទច្រើន URL មួយក្នុងមួយបន្ទាត់"></textarea>
        </label>
      {/if}
      {#if mode === 'app'}
        <label class="checkbox"><input type="checkbox" bind:checked={app.isPublished} /> បោះពុម្ពផ្សាយភ្លាមៗ</label>
      {:else}
        <label class="checkbox"><input type="checkbox" bind:checked={post.isPublished} /> បោះពុម្ពផ្សាយភ្លាមៗ</label>
      {/if}
      {#if error}<p class="error">{error}</p>{/if}
      {#if message}<p class="success">{message}</p>{/if}
      <button class="save" disabled={saving}>{saving ? 'កំពុងរក្សាទុក...' : mode === 'app' ? 'Save App' : 'បោះពុម្ពផ្សាយអត្ថបទ'}</button>
    </form>
  </main>
{/if}

<style>
  .shell { width: min(100% - 2rem, 54rem); margin: 3rem auto 5rem; color: #17375f; }
  .back { color: #0d4b9b; font-weight: 700; text-decoration: none; }
  .eyebrow { margin: 2rem 0 .45rem; color: #bd7800; font-size: .8rem; font-weight: 800; letter-spacing: .09em; }
  h1 { margin: 0; font-family: var(--font-khmer-display); font-size: clamp(2.3rem, 6vw, 4rem); font-weight: 400; }
  .intro { color: #60748e; line-height: 1.8; }
  .tabs { display: flex; flex-wrap: wrap; gap: .6rem; margin: 2rem 0 1rem; }
  .tabs button { border: 1px solid #cbd9e7; border-radius: 999px; padding: .65rem 1rem; background: #fff; color: #315475; cursor: pointer; font: inherit; }
  .tabs button.active { background: #104797; border-color: #104797; color: white; }
  form { display: grid; gap: 1rem; padding: clamp(1.1rem, 4vw, 2rem); border: 1px solid #dce6ef; border-radius: 1rem; background: #fff; box-shadow: 0 14px 32px rgba(26, 67, 116, .08); }
  label { display: grid; gap: .45rem; color: #294b70; font-weight: 700; }
  input, textarea, select { width: 100%; box-sizing: border-box; border: 1px solid #bfd0df; border-radius: .5rem; padding: .75rem .85rem; color: #1b3857; background: #fbfdff; font: 400 1rem var(--font-khmer-text); }
  textarea { resize: vertical; line-height: 1.75; }
  .two-columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
  .checkbox { display: flex; align-items: center; gap: .6rem; }
  .checkbox input { width: 1rem; height: 1rem; }
  .save { justify-self: start; border: 0; border-radius: .55rem; padding: .8rem 1.2rem; background: #f4b821; color: #17375f; font: 800 1rem var(--font-khmer-text); cursor: pointer; }
  .save:disabled { opacity: .6; cursor: wait; }
  .preview { display: block; margin-top: .25rem; border: 1px solid #dce6ef; border-radius: .8rem; object-fit: cover; background: #eef4f9; }
  .cover-preview { width: 100%; max-height: 14rem; }
  .logo-preview { width: 5.5rem; height: 5.5rem; }
  input[type='file'] { min-height: 44px; padding: .55rem; background: #fff; }
  .error { color: #b42318; margin: 0; }
  .success { color: #15803d; margin: 0; }
  .brand-settings { display: grid; gap: 1rem; padding: 1.25rem; margin-bottom: 1.25rem; border: 1px solid #dce6ef; border-radius: 1rem; background: #f8fbfe; }
  .brand-settings h2 { margin: 0; font-family: var(--font-khmer-display); font-weight: 400; color: #17375f; }
  .brand-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
  .brand-preview { width: 5.5rem; height: 5.5rem; border: 1px solid #dce6ef; border-radius: .85rem; object-fit: cover; background: #fff; }

  @media (max-width: 600px) {
    .brand-grid { grid-template-columns: 1fr; }
  }
</style>
