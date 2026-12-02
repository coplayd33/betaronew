<script lang="ts">
	import { page } from '$app/state'
	import { navigate } from '$lib/utils/navigation'
	import { CourseService } from '$lib/services/courses'
	import { LessonService } from '$lib/services/lessons'
	import { storage } from '$lib/firebase'
	import { authState } from '$lib/auth.svelte'
	import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
	import { canManageCourses } from '$lib/utils/admin'
	import { Button, Input, Textarea, Checkbox, Label } from '$lib/components/ui'
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui'
	// import * as Select from '$lib/components/ui/select'
	import AuthGuard from '$lib/components/AuthGuard.svelte'
	import Loading from '$lib/components/Loading.svelte'
	import MarkdownRenderer from '$lib/components/MarkdownRenderer.svelte'
	import DynamicBreadcrumb from '$lib/components/DynamicBreadcrumb.svelte'
	import type { Course, Lesson } from '$lib/types'
	import type { LessonAttachment } from '$lib/types/lesson'
	
	const courseId = $derived(page.params.id as string)
	const lessonId = $derived(page.params.lessonId as string)
	const isNewLesson = $derived(lessonId === 'new')
	
	// Data
	let course = $state<Course | null>(null)
	let lesson = $state<Lesson | null>(null)
	let loading = $state(true)
	let error = $state<string | null>(null)
	
	// Form state
	const form = $state({
		title: '',
		description: '',
		content: '# Welcome\n\nStart writing your lesson content here using **Markdown**.\n\n## Code Example\n\n```javascript\nconst hello = "world";\nconsole.log(hello);\n```\n\n## Math Formula\n\nThe quadratic formula: $x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}$',
		duration: 30,
		order: 1,
		isRequired: true,
		videoUrl: '',
		imageUrl: '',
		attachments: [] as LessonAttachment[]
	})
	
	// UI state
	let submitting = $state(false)
	let success = $state(false)
	let previewMode = $state<'split' | 'preview' | 'edit'>('split')
	
	// Validation
	const isValid = $derived(
		form.title.trim().length > 0 &&
		form.duration > 0 &&
		form.content.trim().length > 0
	)
	
	// Load data
	$effect(() => {
		if (!authState.initialized) return
		
		if (!authState.user || !canManageCourses(authState.user)) {
			navigate('/dashboard')
			return
		}
		
		loadData()
	})
	
	async function loadData() {
		loading = true
		error = null
		
		try {
			const courseData = await CourseService.getCourse(courseId)
			
			if (!courseData) {
				error = 'Course not found'
				return
			}
			
			course = courseData
			
			if (!isNewLesson) {
				// Get lesson from lessons collection (v1.6.0 architecture)
				const existingLesson = await LessonService.getLesson(lessonId)
				
				if (!existingLesson) {
					error = 'Lesson not found'
					return
				}
				
				lesson = existingLesson
				
				// Populate form
				form.title = existingLesson.title
				form.description = existingLesson.description || ''
				form.content = existingLesson.content || ''
				form.duration = existingLesson.duration || 30
				form.order = existingLesson.order
				form.isRequired = existingLesson.isRequired
				form.videoUrl = existingLesson.videoUrl || ''
				form.imageUrl = existingLesson.imageUrl || ''
				form.attachments = existingLesson.attachments ? [...existingLesson.attachments] : []
			} else {
				// Get lesson count for new lesson order (v1.6.0 architecture)
				const lessonCount = await LessonService.getLessonCount(courseId)
				form.order = lessonCount + 1
			}
			
		} catch (err: unknown) {
			error = err instanceof Error ? err.message : 'Failed to load data'
			console.error('Error loading data:', err)
		} finally {
			loading = false
		}
	}
	
	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault()
		await submitForm()
	}
	
	async function submitForm() {
		if (!authState.user || !isValid || submitting || !course) return
		
		submitting = true
		error = null
		success = false
		
		try {
			if (isNewLesson) {
				// Create new lesson using LessonService (v1.6.0 architecture)
				await LessonService.createLesson({
					courseId: courseId,
					title: form.title.trim(),
					description: form.description.trim(),
					content: form.content.trim(),
					duration: form.duration,
					order: form.order,
					isRequired: form.isRequired,
					videoUrl: form.videoUrl.trim() || undefined,
					imageUrl: form.imageUrl.trim() || undefined,
					attachments: form.attachments.filter((attachment) => attachment.name.trim() && attachment.url.trim()),
				})
			} else {
				// Update existing lesson using LessonService (v1.6.0 architecture)
				await LessonService.updateLesson(lessonId, {
					title: form.title.trim(),
					description: form.description.trim(),
					content: form.content.trim(),
					duration: form.duration,
					order: form.order,
					isRequired: form.isRequired,
					videoUrl: form.videoUrl.trim() || undefined,
					imageUrl: form.imageUrl.trim() || undefined,
					attachments: form.attachments.filter((attachment) => attachment.name.trim() && attachment.url.trim()),
				})
			}
			
			success = true
			
			// Redirect to course edit page
			setTimeout(() => {
				navigate(`/admin/courses/${courseId}`)
			}, 1500)
			
		} catch (err: unknown) {
			error = err instanceof Error ? err.message : `Failed to ${isNewLesson ? 'create' : 'update'} lesson`
			console.error('❌ Error saving lesson:', err)
			console.error('Full error:', err)
		} finally {
			submitting = false
		}
	}
	
	function handleCancel() {
		navigate(`/admin/courses/${courseId}`)
	}

	function addAttachment() {
		form.attachments = [
			...form.attachments,
			{
				id: '',
				lessonId: lessonId === 'new' ? '' : lessonId,
				name: '',
				url: '',
				type: 'document',
				size: 0,
				uploadedAt: ''
			}
		]
	}

	function removeAttachment(index: number) {
		form.attachments = form.attachments.filter((_, attachmentIndex) => attachmentIndex !== index)
	}
	
	function insertMarkdown(syntax: string) {
		const textarea = document.querySelector('textarea[name="content"]') as HTMLTextAreaElement
		if (!textarea) return
		
		const start = textarea.selectionStart
		const end = textarea.selectionEnd
		const selectedText = form.content.substring(start, end)
		
		let insertion = ''
		let cursorOffset = 0
		
		switch (syntax) {
			case 'bold':
				insertion = `**${selectedText || 'bold text'}**`
				cursorOffset = selectedText ? insertion.length : 2
				break
			case 'italic':
				insertion = `*${selectedText || 'italic text'}*`
				cursorOffset = selectedText ? insertion.length : 1
				break
			case 'code':
				insertion = `\`${selectedText || 'code'}\``
				cursorOffset = selectedText ? insertion.length : 1
				break
			case 'codeblock':
				insertion = `\n\`\`\`javascript\n${selectedText || '// Your code here'}\n\`\`\`\n`
				cursorOffset = selectedText ? insertion.length : 15
				break
			case 'heading':
				insertion = `\n## ${selectedText || 'Heading'}\n`
				cursorOffset = selectedText ? insertion.length : 3
				break
			case 'link':
				insertion = `[${selectedText || 'link text'}](url)`
				cursorOffset = selectedText ? insertion.length - 4 : 1
				break
			case 'list':
				insertion = `\n- ${selectedText || 'List item'}\n`
				cursorOffset = selectedText ? insertion.length : 2
				break
		}
		
		form.content = form.content.substring(0, start) + insertion + form.content.substring(end)
		
		// Set cursor position
		setTimeout(() => {
			textarea.focus()
			const newPosition = start + cursorOffset
			textarea.setSelectionRange(newPosition, newPosition)
		}, 0)
	}

	async function uploadLessonImage(event: Event) {
		const input = event.currentTarget as HTMLInputElement
		const file = input.files?.[0]
		if (!file) return
		if (file.size > 20 * 1024 * 1024) {
			error = 'រូបភាពត្រូវតែតូចជាង 20 MB'
			input.value = ''
			return
		}
		try {
			error = null
			const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
			const storageRef = ref(storage, `course-resources/${courseId}/lesson-${Date.now()}-${safeName}`)
			await uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' })
			form.imageUrl = await getDownloadURL(storageRef)
		} catch (uploadError) {
			error = uploadError instanceof Error ? uploadError.message : 'មិនអាចអាប់ឡូតរូបភាពបានទេ'
		} finally {
			input.value = ''
		}
	}

	async function uploadAttachment(event: Event, index: number) {
		const input = event.currentTarget as HTMLInputElement
		const file = input.files?.[0]
		if (!file) return
		if (file.size > 20 * 1024 * 1024) {
			error = 'ឯកសារត្រូវតែតូចជាង 20 MB'
			input.value = ''
			return
		}
		try {
			error = null
			const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
			const storageRef = ref(storage, `course-resources/${courseId}/${Date.now()}-${safeName}`)
			await uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' })
			const url = await getDownloadURL(storageRef)
			const attachment = form.attachments[index]
			if (!attachment) return
			attachment.name = attachment.name.trim() || file.name
			attachment.url = url
			attachment.size = file.size
			attachment.type = file.type === 'application/pdf' ? 'pdf' : 'document'
			attachment.uploadedAt = new Date().toISOString()
		} catch (uploadError) {
			error = uploadError instanceof Error ? uploadError.message : 'មិនអាចអាប់ឡូតឯកសារបានទេ'
		} finally {
			input.value = ''
		}
	}

	async function uploadLessonPdf(event: Event) {
		const input = event.currentTarget as HTMLInputElement
		const file = input.files?.[0]
		if (!file) return
		if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
			error = 'សូមជ្រើសរើសឯកសារ PDF ប៉ុណ្ណោះ'
			input.value = ''
			return
		}
		if (file.size > 20 * 1024 * 1024) {
			error = 'ឯកសារ PDF ត្រូវតែតូចជាង 20 MB'
			input.value = ''
			return
		}
		try {
			error = null
			const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
			const storageRef = ref(storage, `course-resources/${courseId}/lesson-${Date.now()}-${safeName}`)
			await uploadBytes(storageRef, file, { contentType: 'application/pdf' })
			const url = await getDownloadURL(storageRef)
			const existingPdf = form.attachments.find((attachment) => attachment.type === 'pdf')
			if (existingPdf) {
				existingPdf.name = file.name
				existingPdf.url = url
				existingPdf.size = file.size
				existingPdf.uploadedAt = new Date().toISOString()
			} else {
				form.attachments = [...form.attachments, {
					id: '', lessonId: lessonId === 'new' ? '' : lessonId,
					name: file.name,
					url,
					type: 'pdf', size: file.size,
					uploadedAt: new Date().toISOString()
				}]
			}
		} catch (uploadError) {
			error = uploadError instanceof Error ? uploadError.message : 'មិនអាចអាប់ឡូត PDF បានទេ'
		} finally {
			input.value = ''
		}
	}
</script>

<svelte:head>
	<title>{isNewLesson ? 'Create' : 'Edit'} Lesson - {course?.title || 'Loading...'}</title>
	<meta name="description" content="Edit lesson content" />
</svelte:head>

<AuthGuard>
	{#if loading}
		<div class="flex justify-center items-center min-h-screen">
			<Loading />
		</div>
	{:else if error && !course}
		<div class="min-h-screen bg-muted/30 flex items-center justify-center">
			<Card class="max-w-md shadow-lg">
				<CardContent class="p-8 text-center">
					<h2 class="text-2xl font-bold text-destructive mb-4">Error</h2>
					<p class="text-muted-foreground mb-6">{error}</p>
					<Button onclick={() => navigate('/admin')} class="shadow-sm">
						← Back to Admin
					</Button>
				</CardContent>
			</Card>
		</div>
	{:else}
		<div class="min-h-screen bg-muted/30">
			<!-- Header -->
			<div class="bg-card border-b border-border sticky top-0 z-10 shadow-sm">
				<div class="container mx-auto px-4 py-4">
					<!-- Breadcrumb -->
					<DynamicBreadcrumb 
						items={[
							{ label: 'Admin', href: '/admin' },
							{ label: course?.title || 'Course', href: `/admin/courses/${courseId}` },
							{ label: isNewLesson ? 'New Lesson' : lesson?.title || 'Edit Lesson', current: true }
						]} 
						class="mb-3"
					/>
					
					<div class="flex items-center justify-between">
						<div>
							<h1 class="text-2xl font-bold text-foreground">{isNewLesson ? 'Create' : 'Edit'} Lesson</h1>
							<p class="text-sm text-muted-foreground mt-1">{course?.title}</p>
						</div>
						<div class="flex gap-3">
							<Button variant="outline" onclick={handleCancel} class="shadow-sm">
								Cancel
							</Button>
							<Button 
								onclick={submitForm} 
								disabled={!isValid || submitting}
								class="px-6 shadow-sm"
							>
								{submitting ? 'Saving...' : isNewLesson ? 'Create Lesson' : 'Save Changes'}
							</Button>
						</div>
					</div>
				</div>
			</div>

			<div class="container mx-auto px-4 py-6">
				<!-- Success Message -->
				{#if success}
					<div class="mb-6 p-5 bg-secondary-50 border border-secondary-200 rounded-xl shadow-sm">
						<div class="flex items-center gap-3">
							<svg class="w-5 h-5 text-secondary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
							</svg>
							<p class="text-secondary-900 font-semibold">Lesson {isNewLesson ? 'created' : 'updated'} successfully! Redirecting...</p>
						</div>
					</div>
				{/if}

				<!-- Error Message -->
				{#if error}
					<div class="mb-6 p-5 bg-destructive/10 border border-destructive/30 rounded-xl shadow-sm">
						<div class="flex items-center gap-3">
							<svg class="w-5 h-5 text-destructive" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
							</svg>
							<p class="text-destructive font-medium">{error}</p>
						</div>
					</div>
				{/if}

				<form onsubmit={handleSubmit} class="space-y-6">
					<!-- Basic Info -->
					<Card class="shadow-sm">
						<CardHeader>
							<CardTitle>Lesson Information</CardTitle>
						</CardHeader>
						<CardContent class="space-y-6">
						<div>
							<Label for="title" class="mb-2">Lesson Title *</Label>
							<Input
									id="title"
									bind:value={form.title}
									placeholder="Enter lesson title"
									class="w-full"
									required
								/>
							</div>

						<div>
							<Label for="description" class="mb-2">Description</Label>
							<Textarea
									id="description"
									bind:value={form.description}
									placeholder="Brief description of what students will learn"
									rows={2}
									class="w-full"
								/>
							</div>

							<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
							<div>
								<Label for="duration" class="mb-2">Duration (minutes) *</Label>
								<Input
										id="duration"
										type="number"
										value={form.duration.toString()}
										oninput={(e) => form.duration = parseInt((e.target as HTMLInputElement).value) || 0}
										placeholder="30"
										class="w-full"
										min="1"
										required
									/>
								<p class="text-xs text-muted-foreground mt-1">Estimated time to complete this lesson</p>
								</div>

							<div>
								<Label for="order" class="mb-2">Order *</Label>
								<Input
										id="order"
										type="number"
										value={form.order.toString()}
										oninput={(e) => form.order = parseInt((e.target as HTMLInputElement).value) || 0}
										placeholder="1"
										class="w-full"
										min="1"
										required
									/>
								</div>
							</div>

							<div>
								<Label for="videoUrl" class="mb-2">Video URL (optional)</Label>
							<Input
									id="videoUrl"
									bind:value={form.videoUrl}
									placeholder="https://youtube.com/watch?v=..."
									class="w-full"
								/>
							</div>

							<div>
								<Label for="imageUrl" class="mb-2">Lesson Cover Image (optional)</Label>
								<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
									<Input
										id="imageUrl"
										bind:value={form.imageUrl}
										placeholder="https://example.com/lesson-cover.jpg"
										class="w-full"
									/>
									<Input
										id="lesson-image-upload"
										type="file"
										accept="image/*"
										onchange={uploadLessonImage}
										class="w-full"
									/>
								</div>
								<p class="text-xs text-muted-foreground mt-1">Upload an image or paste a public image URL.</p>
								{#if form.imageUrl.trim()}
									<img src={form.imageUrl} alt="Lesson cover preview" class="mt-3 h-40 w-full rounded-lg border border-border object-cover" />
								{/if}
							</div>

							<div>
								<div class="flex items-center gap-2">
									<Checkbox
										id="required"
										bind:checked={form.isRequired}
									/>
									<Label for="required" class="font-normal cursor-pointer">Required Lesson</Label>
								</div>
								<p class="text-xs text-muted-foreground mt-1">Students must complete this to progress</p>
							</div>
						</CardContent>
					</Card>

					<!-- Lesson PDF document -->
					<Card class="shadow-sm">
						<CardHeader>
							<CardTitle>ឯកសារមេរៀន (PDF)</CardTitle>
						</CardHeader>
						<CardContent class="space-y-3">
							<Label for="lesson-pdf-upload" class="mb-2">ជ្រើសរើសឯកសារ PDF</Label>
							<Input id="lesson-pdf-upload" type="file" accept="application/pdf,.pdf" onchange={uploadLessonPdf} />
							<p class="text-xs text-muted-foreground">ឯកសារ PDF នឹងបង្ហាញជាសៀវភៅសម្រាប់អ្នកសិក្សាភ្លាមៗ។</p>
							{#if form.attachments.find((attachment) => attachment.type === 'pdf')}
								<p class="rounded-lg border border-secondary-200 bg-secondary-50 p-3 text-sm">បានជ្រើសរើស PDF រួចរាល់។</p>
							{/if}
						</CardContent>
					</Card>

					<!-- Downloads and external learning links -->
					<Card class="shadow-sm">
						<CardHeader>
							<div class="flex items-center justify-between gap-4">
								<div>
									<CardTitle>Downloads & Links</CardTitle>
									<p class="mt-1 text-sm text-muted-foreground">Add files students can download or links they can open.</p>
								</div>
								<Button type="button" variant="outline" onclick={addAttachment}>Add resource</Button>
							</div>
						</CardHeader>
						<CardContent class="space-y-4">
							{#if form.attachments.length === 0}
								<p class="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">No downloads or links added yet.</p>
							{/if}
							{#each form.attachments as attachment, index}
								<div class="grid grid-cols-1 gap-3 rounded-xl border border-border bg-muted/20 p-4 md:grid-cols-[1fr_1.5fr_10rem_auto] md:items-end">
									<div>
										<Label for={`resource-name-${index}`} class="mb-2">Name</Label>
										<Input id={`resource-name-${index}`} bind:value={attachment.name} placeholder="Worksheet or helpful link" />
									</div>
									<div>
										<Label for={`resource-url-${index}`} class="mb-2">URL</Label>
										<Input id={`resource-url-${index}`} bind:value={attachment.url} placeholder="https://..." />
									</div>
									<div>
										<Label for={`resource-type-${index}`} class="mb-2">Type</Label>
										<select id={`resource-type-${index}`} bind:value={attachment.type} class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
											<option value="document">Document / link</option>
											<option value="pdf">PDF download</option>
											<option value="image">Image</option>
											<option value="video">Video</option>
											<option value="audio">Audio</option>
										</select>
									</div>
									<div>
										<Label for={`resource-upload-${index}`} class="mb-2">Upload File</Label>
										<Input id={`resource-upload-${index}`} type="file" accept="application/pdf,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*,video/*,audio/*" onchange={(event) => uploadAttachment(event, index)} />
									</div>
									<Button type="button" variant="outline" onclick={() => removeAttachment(index)}>Remove</Button>
								</div>
							{/each}
						</CardContent>
					</Card>

					<!-- Markdown Editor -->
					<Card class="shadow-sm">
							<CardHeader>
								<div class="flex items-center justify-between">
									<CardTitle>Lesson Content</CardTitle>
									<div class="flex gap-2">
										<Button
											type="button"
											variant={previewMode === 'edit' ? 'default' : 'outline'}
											onclick={() => previewMode = 'edit'}
											class="text-sm shadow-sm"
										>
											Edit
										</Button>
										<Button
											type="button"
											variant={previewMode === 'split' ? 'default' : 'outline'}
											onclick={() => previewMode = 'split'}
											class="text-sm shadow-sm"
										>
											Split
										</Button>
										<Button
											type="button"
											variant={previewMode === 'preview' ? 'default' : 'outline'}
											onclick={() => previewMode = 'preview'}
											class="text-sm shadow-sm"
										>
											Preview
										</Button>
									</div>
								</div>
							</CardHeader>
							<CardContent>
								<!-- Toolbar -->
								<div class="flex flex-wrap gap-2 mb-4 p-3 bg-muted/30 rounded-xl border border-border">
									<button
										type="button"
										onclick={() => insertMarkdown('heading')}
										class="interactive px-3 py-1.5 bg-card border border-input rounded-lg hover:bg-muted/30 hover:border-primary/30 active:scale-95 text-sm font-medium shadow-sm transition-all"
										title="Heading"
									>
										H2
									</button>
									<button
										type="button"
										onclick={() => insertMarkdown('bold')}
										class="interactive px-3 py-1.5 bg-card border border-input rounded-lg hover:bg-muted/30 hover:border-primary/30 active:scale-95 text-sm font-bold shadow-sm transition-all"
										title="Bold"
									>
										B
									</button>
									<button
										type="button"
										onclick={() => insertMarkdown('italic')}
										class="interactive px-3 py-1.5 bg-card border border-input rounded-lg hover:bg-muted/30 hover:border-primary/30 active:scale-95 text-sm italic shadow-sm transition-all"
										title="Italic"
									>
										I
									</button>
									<button
										type="button"
										onclick={() => insertMarkdown('code')}
										class="interactive px-3 py-1.5 bg-card border border-input rounded-lg hover:bg-muted/30 hover:border-primary/30 active:scale-95 text-sm font-mono shadow-sm transition-all"
										title="Inline Code"
									>
										&lt;/&gt;
									</button>
									<button
										type="button"
										onclick={() => insertMarkdown('codeblock')}
										class="interactive px-3 py-1.5 bg-card border border-input rounded-lg hover:bg-muted/30 hover:border-primary/30 active:scale-95 text-sm shadow-sm transition-all"
										title="Code Block"
									>
										```
									</button>
									<button
										type="button"
										onclick={() => insertMarkdown('link')}
										class="interactive px-3 py-1.5 bg-card border border-input rounded-lg hover:bg-muted/30 hover:border-primary/30 active:scale-95 text-sm shadow-sm transition-all"
										title="Link"
									>
										🔗
									</button>
									<button
										type="button"
										onclick={() => insertMarkdown('list')}
										class="interactive px-3 py-1.5 bg-card border border-input rounded-lg hover:bg-muted/30 hover:border-primary/30 active:scale-95 text-sm shadow-sm transition-all"
										title="List"
									>
										• List
									</button>
								</div>

								<!-- Editor Area -->
								<div class="grid {previewMode === 'split' ? 'grid-cols-2' : 'grid-cols-1'} gap-4">
									<!-- Editor -->
									{#if previewMode !== 'preview'}
										<div>
											<Textarea
												name="content"
												bind:value={form.content}
												placeholder="Write your lesson content in Markdown..."
												rows={25}
												class="w-full font-mono text-sm"
											/>
										</div>
									{/if}

									<!-- Preview -->
									{#if previewMode !== 'edit'}
										<div class="border border-input rounded-xl p-6 bg-card overflow-auto max-h-[600px] shadow-sm">
											<div class="prose prose-slate max-w-none dark:prose-invert">
												<MarkdownRenderer content={form.content} />
											</div>
										</div>
									{/if}
								</div>

								<p class="text-xs text-muted-foreground mt-3 bg-primary/5 p-3 rounded-lg border border-primary/20">
									💡 <span class="font-medium">Tip:</span> Use Markdown syntax for formatting. Supports code highlighting, math formulas, and more!
								</p>
							</CardContent>
						</Card>
				</form>
			</div>
		</div>
	{/if}
</AuthGuard>
