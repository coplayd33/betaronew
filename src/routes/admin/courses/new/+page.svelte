<script lang="ts">
	import { navigate } from '$lib/utils/navigation'
	import { CourseService } from '$lib/services/courses'
	import { authState } from '$lib/auth.svelte'
	import { canManageCourses } from '$lib/utils/admin'
	import { Button, Input, Textarea, Checkbox, Label } from '$lib/components/ui'
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui'
	import * as Select from '$lib/components/ui/select'
	import * as RadioGroup from '$lib/components/ui/radio-group'
	import AuthGuard from '$lib/components/AuthGuard.svelte'
	import CourseImporter from '$lib/components/CourseImporter.svelte'
	import type { Course } from '$lib/types'

	// Mode selection
	type CreationMode = 'manual' | 'import'
	let mode = $state<CreationMode>('manual')

	// Form state
	const form = $state({
		title: '',
		description: '',
		category: '',
		difficulty: 'Beginner' as 'Beginner' | 'Intermediate' | 'Advanced',
		duration: '',
		level: 'free' as 'free' | 'premium',
		price: '0',
		currency: 'USD',
		prerequisites: '',
		learningOutcomes: '',
		tags: '',
		thumbnail: 'https://placehold.co/400x225/6366f1/white?text=Course+Thumbnail',
		isPublished: false,
		isFeatured: false
	})

	// State management
	let submitting = $state(false)
	let error = $state<string | null>(null)
	let success = $state(false)
	let imageError = $state<string | null>(null)

	const MAX_IMAGE_BYTES = 650_000

	async function handleThumbnailUpload(event: Event) {
		const input = event.currentTarget as HTMLInputElement
		const file = input.files?.[0]
		imageError = null
		if (!file) return
		if (!file.type.startsWith('image/')) {
			imageError = 'សូមជ្រើសរើសឯកសាររូបភាពប៉ុណ្ណោះ'
			return
		}

		const image = await new Promise<HTMLImageElement>((resolve, reject) => {
			const preview = new Image()
			preview.onload = () => resolve(preview)
			preview.onerror = () => reject(new Error('Invalid image'))
			preview.src = URL.createObjectURL(file)
		})

		const canvas = document.createElement('canvas')
		const scale = Math.min(1, 1200 / Math.max(image.width, image.height))
		canvas.width = Math.round(image.width * scale)
		canvas.height = Math.round(image.height * scale)
		canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)

		let quality = 0.86
		let dataUrl = canvas.toDataURL('image/jpeg', quality)
		while (dataUrl.length > MAX_IMAGE_BYTES && quality > 0.4) {
			quality -= 0.1
			dataUrl = canvas.toDataURL('image/jpeg', quality)
		}
		if (dataUrl.length > MAX_IMAGE_BYTES) {
			imageError = 'រូបភាពមានទំហំធំពេក។ សូមប្រើរូបភាពតូចជាងនេះ។'
			return
		}
		form.thumbnail = dataUrl
		URL.revokeObjectURL(image.src)
	}

	// Validation
	const isValid = $derived(
		form.title.trim().length > 0 &&
		form.description.trim().length > 0 &&
		form.category.trim().length > 0 &&
		form.duration.trim().length > 0 &&
		(form.level === 'free' || (form.level === 'premium' && parseFloat(form.price) > 0))
	)

	// Categories for selection
	const categories = [
		'Programming',
		'Web Development',
		'Data Science',
		'Machine Learning',
		'Design',
		'Business',
		'Marketing',
		'Photography',
		'Music',
		'Language',
		'Other'
	]

	// Access control check
	$effect(() => {
		if (!authState.initialized) return
		
		if (!authState.user || !canManageCourses(authState.user)) {
			navigate('/dashboard')
		}
	})

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault()
		await submitForm()
	}

	async function handleButtonClick() {
		await submitForm()
	}

	async function submitForm() {
		if (!authState.user || !isValid || submitting) return

		submitting = true
		error = null
		success = false

		try {
			// Process form data
			const courseData: Omit<Course, 'id' | 'enrolled' | 'rating' | 'ratingCount' | 'lessons' | 'chapters' | 'createdAt' | 'updatedAt'> = {
				title: form.title.trim(),
				description: form.description.trim(),
				instructor: authState.user.displayName || authState.user.email,
				instructorId: authState.user.id,
				category: form.category.trim(),
				difficulty: form.difficulty,
				duration: form.duration.trim(),
				thumbnail: form.thumbnail,
				level: form.level,
				tags: form.tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0),
				prerequisites: form.prerequisites.split('\n').map(prereq => prereq.trim()).filter(prereq => prereq.length > 0),
				learningOutcomes: form.learningOutcomes.split('\n').map(outcome => outcome.trim()).filter(outcome => outcome.length > 0),
				isPublished: form.isPublished,
				isFeatured: form.isFeatured,
				price: form.level === 'premium' ? parseFloat(form.price) || 0 : undefined,
				currency: form.level === 'premium' ? form.currency : undefined,
			}

			const courseId = await CourseService.createCourse(courseData, authState.user.id)
			
			success = true

			// Redirect to course detail page after a short delay
			setTimeout(() => {
				navigate(`/courses/${courseId}`)
			}, 2000)

		} catch (err: unknown) {
			error = err instanceof Error ? err.message : 'Failed to create course'
			console.error('Error creating course:', err)
		} finally {
			submitting = false
		}
	}

	function handleCancel() {
		navigate('/admin')
	}

	function handleReset() {
		form.title = ''
		form.description = ''
		form.category = ''
		form.difficulty = 'Beginner'
		form.duration = ''
		form.level = 'free'
		form.price = '0'
		form.prerequisites = ''
		form.learningOutcomes = ''
		form.tags = ''
		form.isPublished = false
		form.isFeatured = false
		error = null
		success = false
	}
</script>

<svelte:head>
	<title>បង្កើតវគ្គសិក្សា - Open-EDU Admin</title>
	<meta name="description" content="បង្កើតវគ្គសិក្សាថ្មី" />
</svelte:head>

<AuthGuard>
	<div class="min-h-screen bg-muted/30">
		<!-- Header -->
		<div class="bg-card border-b border-border">
			<div class="container mx-auto px-4 py-6">
				<div class="flex items-center justify-between">
					<div>
						<h1 class="text-3xl font-bold">បង្កើតវគ្គសិក្សាថ្មី</h1>
						<p class="text-muted-foreground mt-1">
							{mode === 'import' ? 'បញ្ចូលឯកសារវគ្គសិក្សាដើម្បីចាប់ផ្តើម' : 'បង្កើតបទពិសោធន៍សិក្សាល្អសម្រាប់សិស្ស'}
						</p>
					</div>
					{#if mode === 'manual'}
					<div class="flex gap-3">
						<Button variant="outline" onclick={handleCancel}>
							បោះបង់
						</Button>
						<Button 
							onclick={handleButtonClick} 
							disabled={!isValid || submitting}
							class="px-6"
						>
							{submitting ? 'កំពុងបង្កើត...' : 'បង្កើតវគ្គសិក្សា'}
						</Button>
								</div>
					{/if}
								</div>
							</div>
		</div>

		<div class="container mx-auto px-4 py-8">
			<div class="max-w-4xl mx-auto">
				<!-- Mode Tabs -->
				<div class="flex gap-2 mb-6 p-1 bg-muted rounded-lg w-fit">
					<button
						type="button"
						onclick={() => mode = 'manual'}
						class={`px-6 py-2 rounded-md text-sm font-medium transition-all ${
							mode === 'manual'
								? 'bg-card text-foreground shadow-sm'
								: 'text-muted-foreground hover:text-foreground'
						}`}
					>
						បញ្ចូលដោយដៃ
					</button>
					<button
						type="button"
						onclick={() => mode = 'import'}
						class={`px-6 py-2 rounded-md text-sm font-medium transition-all ${
							mode === 'import'
								? 'bg-card text-foreground shadow-sm'
								: 'text-muted-foreground hover:text-foreground'
						}`}
					>
						នាំចូលពីឯកសារ
					</button>
				</div>

				{#if mode === 'import'}
					<!-- Import Mode -->
					<CourseImporter />
				{:else}
					<!-- Manual Entry Mode -->
				<form onsubmit={handleSubmit} class="space-y-8">
					
					<!-- Basic Information -->
					<Card>
						<CardHeader>
							<CardTitle>ព័ត៌មានមូលដ្ឋាន</CardTitle>
						</CardHeader>
						<CardContent class="space-y-6">
						<div>
							<Label for="title" class="mb-2">ចំណងជើងវគ្គសិក្សា *</Label>
							<Input
									id="title"
									bind:value={form.title}
									placeholder="បញ្ចូលចំណងជើងវគ្គសិក្សា"
									class="w-full"
									required
								/>
								<p class="text-xs text-muted-foreground mt-1">សរសេរឲ្យច្បាស់ និងងាយយល់</p>
							</div>

						<div>
							<Label for="description" class="mb-2">ការពិពណ៌នាវគ្គសិក្សា *</Label>
							<Textarea
									id="description"
									bind:value={form.description}
									placeholder="ពិពណ៌នាអំពីអ្វីដែលសិស្សនឹងរៀន..."
									rows={4}
									required
								/>
								<p class="text-xs text-muted-foreground mt-1">ពន្យល់ពីប្រយោជន៍ និងលទ្ធផលសិក្សា</p>
							</div>

						<div class="grid grid-cols-1 md:grid-cols-3 gap-6">
						<div>
							<Label for="category" class="mb-2">ប្រភេទវគ្គ *</Label>
							<Select.Root type="single" bind:value={form.category} required>
									<Select.Trigger class="w-full">
										{form.category || 'ជ្រើសរើសប្រភេទវគ្គ'}
									</Select.Trigger>
									<Select.Content>
										{#each categories as category (category)}
											<Select.Item value={category} label={category}>{category}</Select.Item>
										{/each}
									</Select.Content>
								</Select.Root>
							</div>

						<div>
							<Label for="difficulty" class="mb-2">កម្រិតលំបាក *</Label>
							<Select.Root type="single" bind:value={form.difficulty}>
									<Select.Trigger class="w-full">
										{form.difficulty}
									</Select.Trigger>
									<Select.Content>
										<Select.Item value="Beginner" label="Beginner">Beginner</Select.Item>
										<Select.Item value="Intermediate" label="Intermediate">Intermediate</Select.Item>
										<Select.Item value="Advanced" label="Advanced">Advanced</Select.Item>
									</Select.Content>
								</Select.Root>
							</div>

							<div>
							<Label for="duration" class="mb-2">រយៈពេល *</Label>
								<Input
										id="duration"
										bind:value={form.duration}
										placeholder="ឧ. ៨ សប្ដាហ៍, ២០ ម៉ោង"
										class="w-full"
										required
									/>
								</div>
							</div>

						<div>
							<Label for="thumbnail" class="mb-2">រូបភាពគម្របវគ្គ</Label>
							<div class="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
								<Input id="thumbnail-upload" type="file" accept="image/*" onchange={handleThumbnailUpload} class="max-w-sm" />
								<span class="text-xs text-muted-foreground">ជ្រើសរើសរូបភាពពីទូរស័ព្ទ ឬកុំព្យូទ័រ</span>
							</div>
							<Input
									id="thumbnail"
									bind:value={form.thumbnail}
									placeholder="ឬបញ្ចូលតំណរូបភាព https://..."
									class="w-full"
								/>
								<p class="text-xs text-muted-foreground mt-1">រូបភាពនឹងត្រូវបង្រួមដោយស្វ័យប្រវត្តិ។ ទំហំល្អបំផុត 400x225 pixels</p>
								{#if imageError}<p class="text-sm text-destructive mt-1">{imageError}</p>{/if}
								{#if form.thumbnail}
									<img 
										src={form.thumbnail} 
										alt="មើលរូបភាពគម្របជាមុន"
										class="mt-3 w-48 h-27 object-cover rounded-lg border"
										onerror={(e) => {
											const target = e.currentTarget as HTMLImageElement
											// Prevent infinite loop by checking if already replaced
											if (target.src !== target.dataset.fallback) {
												// Use a simple SVG data URI as fallback
												target.dataset.fallback = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="225" viewBox="0 0 400 225"%3E%3Crect width="400" height="225" fill="%236366f1"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="18" fill="white"%3EInvalid Image%3C/text%3E%3C/svg%3E'
												target.src = target.dataset.fallback
											}
										}}
									/>
								{/if}
							</div>
						</CardContent>
					</Card>

					<!-- Course Content -->
					<Card>
						<CardHeader>
							<CardTitle>ព័ត៌មានមេរៀន</CardTitle>
						</CardHeader>
						<CardContent class="space-y-6">
						<div>
							<Label for="learning-outcomes" class="mb-2">អ្វីដែលសិស្សនឹងទទួលបាន</Label>
							<Textarea
									id="learning-outcomes"
									bind:value={form.learningOutcomes}
									placeholder="What will students learn? (One outcome per line)
Example:
Build responsive web applications
Master React fundamentals
Deploy to production"
									rows={6}
									class="font-mono text-sm"
								/>
								<p class="text-xs text-muted-foreground mt-1">Enter one learning outcome per line</p>
							</div>

						<div>
							<Label for="prerequisites" class="mb-2">ចំណេះដឹងត្រូវមានជាមុន</Label>
							<Textarea
									id="prerequisites"
									bind:value={form.prerequisites}
									placeholder="What should students know before taking this course? (One prerequisite per line)
Example:
Basic HTML/CSS knowledge
JavaScript fundamentals
Familiarity with command line"
									rows={4}
									class="font-mono text-sm"
								/>
								<p class="text-xs text-muted-foreground mt-1">Enter one prerequisite per line</p>
							</div>

						<div>
							<Label for="tags" class="mb-2">ពាក្យគន្លឹះ</Label>
							<Input
									id="tags"
									bind:value={form.tags}
									placeholder="react, javascript, frontend, web development"
									class="w-full"
								/>
								<p class="text-xs text-muted-foreground mt-1">Separate tags with commas</p>
							</div>
						</CardContent>
					</Card>

					<!-- Pricing & Settings -->
					<Card>
						<CardHeader>
							<CardTitle>តម្លៃ និងការកំណត់</CardTitle>
						</CardHeader>
						<CardContent class="space-y-6">
						<fieldset>
							<legend class="block text-sm font-medium text-foreground mb-3">ប្រភេទវគ្គសិក្សា</legend>
							<RadioGroup.Root bind:value={form.level} class="flex gap-4">
								<div class="flex items-center gap-2">
									<RadioGroup.Item value="free" id="free" />
									<Label for="free" class="font-normal cursor-pointer">វគ្គឥតគិតថ្លៃ</Label>
								</div>
								<div class="flex items-center gap-2">
									<RadioGroup.Item value="premium" id="premium" />
									<Label for="premium" class="font-normal cursor-pointer">វគ្គបង់ប្រាក់</Label>
								</div>
							</RadioGroup.Root>
						</fieldset>

							{#if form.level === 'premium'}
								<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
								<div>
									<Label for="price" class="mb-2">Price</Label>
									<Input
											id="price"
											type="number"
											bind:value={form.price}
											min="0"
											step="0.01"
											placeholder="0.00"
											class="w-full"
										/>
									</div>
							<div>
								<Label for="currency" class="mb-2">Currency</Label>
								<Select.Root type="single" bind:value={form.currency}>
										<Select.Trigger class="w-full">
											{form.currency === 'USD' ? 'USD ($)' : form.currency === 'EUR' ? 'EUR (€)' : 'GBP (£)'}
										</Select.Trigger>
										<Select.Content>
											<Select.Item value="USD" label="USD ($)">USD ($)</Select.Item>
											<Select.Item value="EUR" label="EUR (€)">EUR (€)</Select.Item>
											<Select.Item value="GBP" label="GBP (£)">GBP (£)</Select.Item>
										</Select.Content>
									</Select.Root>
								</div>
								</div>
							{/if}

							<div class="space-y-4">
								<div class="flex items-start gap-3">
									<Checkbox
										id="is-published"
										bind:checked={form.isPublished}
										class="mt-1"
									/>
									<Label for="is-published" class="cursor-pointer">
										<span class="font-medium">បោះពុម្ពផ្សាយភ្លាម</span>
										<p class="text-sm text-muted-foreground font-normal">ឲ្យសិស្សអាចមើលឃើញវគ្គនេះ</p>
									</Label>
								</div>

								<div class="flex items-start gap-3">
									<Checkbox
										id="is-featured"
										bind:checked={form.isFeatured}
										class="mt-1"
									/>
									<Label for="is-featured" class="cursor-pointer">
										<span class="font-medium">ដាក់ជាវគ្គពិសេស</span>
										<p class="text-sm text-muted-foreground font-normal">បង្ហាញក្នុងផ្នែកវគ្គពិសេស</p>
									</Label>
								</div>
							</div>
						</CardContent>
					</Card>

					<!-- Action Buttons -->
					<Card>
						<CardContent class="p-6">
							<div class="flex items-center justify-between">
								<div class="flex gap-3">
									<Button variant="outline" onclick={handleCancel}>
										បោះបង់
									</Button>
									<Button variant="outline" onclick={handleReset}>
										សម្អាតទម្រង់
									</Button>
								</div>
								<Button 
									type="submit" 
									disabled={!isValid || submitting}
									class="px-8"
								>
									{submitting ? 'កំពុងបង្កើតវគ្គ...' : 'បង្កើតវគ្គសិក្សា'}
								</Button>
							</div>
						</CardContent>
					</Card>
				</form>

				<!-- Success Message -->
				{#if success}
					<div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
						<Card class="max-w-md w-full mx-4">
							<CardContent class="p-8 text-center">
								<div class="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-4">
									<svg class="w-8 h-8 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
									</svg>
								</div>
								<h3 class="text-lg font-semibold mb-2">Course Created Successfully!</h3>
								<p class="text-muted-foreground">Redirecting to course page...</p>
							</CardContent>
						</Card>
					</div>
				{/if}

				<!-- Error Display -->
				{#if error}
					<div class="mt-6 p-4 bg-destructive/10 border border-destructive/30 rounded-lg">
						<div class="flex items-start gap-3">
							<svg class="w-5 h-5 text-destructive mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
							</svg>
							<div>
								<h3 class="text-sm font-medium text-destructive">មិនអាចបង្កើតវគ្គសិក្សាបាន</h3>
								<p class="text-sm text-destructive/90 mt-1">{error}</p>
							</div>
						</div>
					</div>
				{/if}
				{/if}
			</div>
		</div>
	</div>
</AuthGuard>
