{{-- Post editor form partial. Outer <form> + submit buttons live in create/edit. --}}
<div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6">
    {{-- Main column --}}
    <div class="space-y-6 min-w-0">
        <div>
            <label for="title" class="block text-sm tinos-bold text-black">Título *</label>
            <input type="text" name="title" id="title" required autofocus
                   value="{{ old('title', $post->title ?? '') }}"
                   class="mt-1 block w-full border-black border border-r-3 border-b-3 px-3 py-2 text-lg tinos-bold focus:outline-none">
            <p class="post-editor-slug">URL: /blog/<code data-slug-preview>—</code></p>
            @error('title') <p class="mt-1 text-sm text-black tinos-regular-italic">{{ $message }}</p> @enderror
        </div>

        <div>
            <label for="excerpt" class="block text-sm tinos-bold text-black">Extracto</label>
            <textarea name="excerpt" id="excerpt" rows="3" maxlength="400"
                      class="mt-1 block w-full border-black border border-r-3 border-b-3 px-3 py-2 tinos-regular focus:outline-none">{{ old('excerpt', $post->excerpt ?? '') }}</textarea>
            <span class="post-editor-counter" data-count="excerpt">0/200</span>
            @error('excerpt') <p class="mt-1 text-sm text-black tinos-regular-italic">{{ $message }}</p> @enderror
        </div>

        <div>
            <div class="flex items-baseline justify-between">
                <label for="body" class="block text-sm tinos-bold text-black">Contenido (Markdown) *</label>
                <button type="button" data-open-image-library
                        class="text-xs tinos-regular underline hover:no-underline focus:outline-none">
                    Insertar desde biblioteca
                </button>
            </div>
            <textarea name="body" id="body" required>{{ old('body', $post->body ?? '') }}</textarea>
            <div class="post-editor-body-stats" data-body-stats></div>
            @error('body') <p class="mt-1 text-sm text-black tinos-regular-italic">{{ $message }}</p> @enderror
            <p class="mt-2 text-xs tinos-regular-italic text-gray-600">
                Atajos: <kbd>Cmd/Ctrl+B</kbd> negrita · <kbd>Cmd/Ctrl+I</kbd> cursiva · <kbd>Cmd/Ctrl+K</kbd> enlace ·
                <kbd>F9</kbd> vista previa lado a lado · <kbd>F11</kbd> pantalla completa · <kbd>Cmd/Ctrl+S</kbd> guardar.
                Arrastra imágenes al editor para subirlas.
            </p>
        </div>
    </div>

    {{-- Sidebar --}}
    <aside class="space-y-6 lg:sticky lg:top-4 lg:self-start">
        {{-- Publish block --}}
        <div class="border-black border border-r-3 border-b-3 p-4 bg-white space-y-3">
            <h3 class="tinos-bold text-sm">Publicación</h3>
            <div class="text-xs tinos-regular text-gray-700">
                Estado actual:
                <strong class="tinos-bold">
                    {{ old('status', $post->status ?? 'draft') === 'published' ? 'Publicado' : 'Borrador' }}
                </strong>
                @if(isset($post) && $post->published_at)
                    · publicado {{ $post->published_at->diffForHumans() }}
                @endif
            </div>
            <span class="post-editor-unsaved" data-unsaved-indicator></span>

            <select name="status" id="status" class="hidden" required>
                <option value="draft" {{ old('status', $post->status ?? 'draft') === 'draft' ? 'selected' : '' }}>Draft</option>
                <option value="published" {{ old('status', $post->status ?? '') === 'published' ? 'selected' : '' }}>Published</option>
            </select>

            <div class="flex flex-col gap-2 pt-2">
                <button type="button" data-action="save-draft"
                        class="bg-white text-black border-black border border-r-3 border-b-3 px-4 py-2 text-sm tinos-bold hover:bg-gray-100">
                    Guardar borrador
                </button>
                <button type="button" data-action="publish"
                        class="bg-black text-white border-black border border-r-3 border-b-3 px-4 py-2 text-sm tinos-bold hover:bg-gray-800">
                    {{ isset($post) && $post->status === 'published' ? 'Actualizar publicación' : 'Publicar' }}
                </button>
                <a href="{{ route('posts.index') }}"
                   class="text-center text-xs tinos-regular underline hover:no-underline pt-1">
                    Cancelar
                </a>
            </div>
        </div>

        {{-- Featured image --}}
        <div class="border-black border border-r-3 border-b-3 p-4 bg-white space-y-2">
            <h3 class="tinos-bold text-sm">Imagen destacada</h3>
            @if(!empty($post->featured_image))
                <div>
                    <img src="{{ asset('storage/' . $post->featured_image) }}" alt=""
                         class="w-full h-40 object-cover border border-black">
                </div>
            @endif
            <input type="file" name="featured_image" id="featured_image" accept="image/*"
                   class="block w-full text-sm text-black file:mr-3 file:border-black file:border file:border-r-3 file:border-b-3 file:bg-white file:px-3 file:py-1.5 file:text-xs file:tinos-bold file:text-black hover:file:bg-gray-100">
            @error('featured_image') <p class="mt-1 text-sm text-black tinos-regular-italic">{{ $message }}</p> @enderror
        </div>

        {{-- SEO --}}
        <div class="border-black border border-r-3 border-b-3 p-4 bg-white space-y-2">
            <h3 class="tinos-bold text-sm">SEO</h3>
            <label for="meta_description" class="block text-xs tinos-regular text-gray-700">Meta description</label>
            <input type="text" name="meta_description" id="meta_description" maxlength="255"
                   value="{{ old('meta_description', $post->meta_description ?? '') }}"
                   class="block w-full border-black border border-r-3 border-b-3 px-3 py-2 text-sm tinos-regular focus:outline-none">
            <span class="post-editor-counter" data-count="meta_description">0/160</span>
            @error('meta_description') <p class="mt-1 text-sm text-black tinos-regular-italic">{{ $message }}</p> @enderror
        </div>

        {{-- Categories --}}
        <div class="border-black border border-r-3 border-b-3 p-4 bg-white space-y-2">
            <h3 class="tinos-bold text-sm">Categorías</h3>
            @if($categories->isEmpty())
                <p class="text-xs tinos-regular-italic text-gray-600">Aún no hay categorías.</p>
            @else
                <div class="flex flex-wrap gap-2">
                    @foreach($categories as $category)
                        <label class="flex items-center gap-1.5">
                            <input type="checkbox" name="categories[]" value="{{ $category->id }}"
                                   {{ in_array($category->id, old('categories', isset($post) ? $post->categories->pluck('id')->toArray() : [])) ? 'checked' : '' }}
                                   class="h-4 w-4 border-black accent-black">
                            <span class="text-sm text-black">{{ $category->name }}</span>
                        </label>
                    @endforeach
                </div>
            @endif
        </div>

        {{-- Tags with autocomplete --}}
        <div class="border-black border border-r-3 border-b-3 p-4 bg-white space-y-2">
            <h3 class="tinos-bold text-sm">Etiquetas</h3>
            <label for="tags_input" class="block text-xs tinos-regular text-gray-700">Separadas por comas</label>
            <input type="text" name="tags_input" id="tags_input" list="tags-autocomplete"
                   value="{{ old('tags_input', isset($post) ? $post->tags->pluck('name')->implode(', ') : '') }}"
                   placeholder="laravel, php, tutorial"
                   class="block w-full border-black border border-r-3 border-b-3 px-3 py-2 text-sm tinos-regular focus:outline-none">
            @if($tags->isNotEmpty())
                <datalist id="tags-autocomplete">
                    @foreach($tags as $tag)
                        <option value="{{ $tag->name }}"></option>
                    @endforeach
                </datalist>
            @endif
            @error('tags_input') <p class="mt-1 text-sm text-black tinos-regular-italic">{{ $message }}</p> @enderror
        </div>
    </aside>
</div>
