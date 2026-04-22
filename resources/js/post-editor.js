import EasyMDE from 'easymde';

const formEl = document.querySelector('form[data-editor="post"]');
if (formEl) {
    initPostEditor(formEl);
}

function initPostEditor(form) {
    const bodyEl = form.querySelector('textarea[name="body"]');
    const titleEl = form.querySelector('input[name="title"]');
    const excerptEl = form.querySelector('textarea[name="excerpt"]');
    const metaEl = form.querySelector('input[name="meta_description"]');
    const statusEl = form.querySelector('select[name="status"], input[name="status"]');
    const slugPreviewEl = form.querySelector('[data-slug-preview]');
    const excerptCountEl = form.querySelector('[data-count="excerpt"]');
    const metaCountEl = form.querySelector('[data-count="meta_description"]');
    const bodyStatsEl = form.querySelector('[data-body-stats]');
    const unsavedEl = form.querySelector('[data-unsaved-indicator]');
    const imageLibraryBtns = form.querySelectorAll('[data-open-image-library]');
    const saveDraftBtns = form.querySelectorAll('[data-action="save-draft"]');
    const publishBtns = form.querySelectorAll('[data-action="publish"]');

    const postId = form.dataset.postId || 'new';
    const csrfToken =
        document.querySelector('meta[name="csrf-token"]')?.content ||
        form.querySelector('input[name="_token"]')?.value ||
        '';
    const uploadUrl = form.dataset.imageUploadUrl;
    const previewUrl = form.dataset.previewUrl;
    const imagesJsonUrl = form.dataset.imagesJsonUrl;

    const easyMDE = new EasyMDE({
        element: bodyEl,
        autofocus: false,
        spellChecker: false,
        status: [
            'lines',
            'words',
            'cursor',
            {
                className: 'reading-time',
                defaultValue: (el) => {
                    el.innerHTML = '~0 min';
                },
                onUpdate: (el) => {
                    const words = easyMDE.value().trim().split(/\s+/).filter(Boolean).length;
                    const minutes = Math.max(1, Math.ceil(words / 200));
                    el.innerHTML = `~${minutes} min`;
                },
            },
        ],
        autosave: {
            enabled: true,
            uniqueId: `post-editor-${postId}`,
            delay: 1500,
            timeFormat: {
                locale: 'es-ES',
                format: { hour: '2-digit', minute: '2-digit' },
            },
        },
        indentWithTabs: false,
        tabSize: 2,
        lineWrapping: true,
        forceSync: true,
        minHeight: '520px',
        placeholder: 'Escribe tu entrada en Markdown. Arrastra imágenes aquí para subirlas…',
        previewClass: ['editor-preview', 'post-editor-preview'],
        previewRender: buildPreviewRenderer({ previewUrl, csrfToken }),
        uploadImage: Boolean(uploadUrl),
        imageUploadFunction: buildImageUploader({ uploadUrl, csrfToken }),
        imageAccept: 'image/*',
        imageTexts: {
            sbInit: 'Arrastra y suelta imágenes, o pégalas.',
            sbOnDragEnter: 'Suelta la imagen para subirla.',
            sbOnDrop: 'Subiendo imagen #images_names#…',
            sbProgress: 'Subiendo #file_name#: #progress#%',
            sbOnUploaded: 'Subida: #image_name#',
            sizeUnits: ' B, KB, MB',
        },
        errorMessages: {
            noFileGiven: 'No has seleccionado ningún archivo.',
            typeNotAllowed: 'Este tipo de archivo no está permitido.',
            fileTooLarge: 'La imagen supera el tamaño máximo permitido.',
            importError: 'No se ha podido subir la imagen.',
        },
        shortcuts: {
            toggleBold: 'Cmd-B',
            toggleItalic: 'Cmd-I',
            drawLink: 'Cmd-K',
            toggleHeadingSmaller: 'Cmd-H',
            togglePreview: 'Cmd-P',
            toggleSideBySide: 'F9',
            toggleFullScreen: 'F11',
        },
        toolbar: buildToolbar({
            onOpenImageLibrary: imagesJsonUrl
                ? () => openImageLibrary(easyMDE, imagesJsonUrl)
                : null,
        }),
    });

    // Submit helpers (save draft / publish)
    const submitWith = (status) => {
        if (!statusEl) {
            form.requestSubmit();
            return;
        }
        if (statusEl.tagName === 'SELECT') {
            statusEl.value = status;
        } else {
            statusEl.value = status;
        }
        markSaved();
        form.requestSubmit();
    };
    saveDraftBtns.forEach((btn) => btn.addEventListener('click', () => submitWith('draft')));
    publishBtns.forEach((btn) => btn.addEventListener('click', () => submitWith('published')));

    // Cmd/Ctrl+S → submit with current status (or draft if empty)
    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
            e.preventDefault();
            const currentStatus = statusEl?.value || 'draft';
            submitWith(currentStatus);
        }
    });

    // Unsaved-changes guard
    let dirty = false;
    const markDirty = () => {
        if (!dirty) {
            dirty = true;
            if (unsavedEl) unsavedEl.textContent = 'Cambios sin guardar';
        }
    };
    const markSaved = () => {
        dirty = false;
        if (unsavedEl) unsavedEl.textContent = '';
    };
    easyMDE.codemirror.on('change', markDirty);
    form.addEventListener('input', markDirty);
    form.addEventListener('submit', markSaved);
    window.addEventListener('beforeunload', (e) => {
        if (!dirty) return;
        e.preventDefault();
        e.returnValue = '';
    });

    // Live title → slug preview
    if (titleEl && slugPreviewEl) {
        const updateSlug = () => {
            slugPreviewEl.textContent = slugify(titleEl.value) || '—';
        };
        titleEl.addEventListener('input', updateSlug);
        updateSlug();
    }

    // Live counters
    attachCounter(excerptEl, excerptCountEl, 200);
    attachCounter(metaEl, metaCountEl, 160);

    // Body stats (words / chars / reading time) mirrored outside the editor
    if (bodyStatsEl) {
        const updateStats = () => {
            const text = easyMDE.value().trim();
            const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
            const chars = text.length;
            const minutes = Math.max(1, Math.ceil(words / 200));
            bodyStatsEl.textContent = `${words} palabra${words === 1 ? '' : 's'} · ${chars} caracteres · ~${minutes} min de lectura`;
        };
        easyMDE.codemirror.on('change', updateStats);
        updateStats();
    }

    // Image-library modal trigger(s) from anywhere in the form
    if (imagesJsonUrl) {
        imageLibraryBtns.forEach((btn) =>
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                openImageLibrary(easyMDE, imagesJsonUrl);
            })
        );
    }
}

function buildToolbar({ onOpenImageLibrary }) {
    const toolbar = [
        'bold',
        'italic',
        'strikethrough',
        '|',
        'heading-1',
        'heading-2',
        'heading-3',
        '|',
        'quote',
        'unordered-list',
        'ordered-list',
        '|',
        'link',
        'image',
        'upload-image',
        'table',
        'code',
        'horizontal-rule',
        '|',
        'preview',
        'side-by-side',
        'fullscreen',
        '|',
        'undo',
        'redo',
        '|',
        'guide',
    ];
    if (onOpenImageLibrary) {
        toolbar.splice(toolbar.indexOf('upload-image') + 1, 0, {
            name: 'image-library',
            action: onOpenImageLibrary,
            className: 'fa fa-photo-film',
            title: 'Insertar desde biblioteca',
            text: '🖼',
        });
    }
    return toolbar;
}

function buildImageUploader({ uploadUrl, csrfToken }) {
    return function (file, onSuccess, onError) {
        if (!uploadUrl) {
            onError('No hay endpoint de subida configurado.');
            return;
        }
        const body = new FormData();
        body.append('image', file);
        body.append('alt_text', file.name.replace(/\.[^.]+$/, ''));

        fetch(uploadUrl, {
            method: 'POST',
            body,
            headers: {
                'X-CSRF-TOKEN': csrfToken,
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            credentials: 'same-origin',
        })
            .then(async (res) => {
                if (!res.ok) {
                    const msg = await res.text();
                    throw new Error(msg || `HTTP ${res.status}`);
                }
                return res.json();
            })
            .then((data) => {
                if (data && data.url) {
                    onSuccess(data.url);
                } else {
                    onError('Respuesta inesperada del servidor.');
                }
            })
            .catch((err) => onError(err.message || 'Error al subir la imagen.'));
    };
}

function buildPreviewRenderer({ previewUrl, csrfToken }) {
    if (!previewUrl) return undefined;
    let timer = null;
    let lastValue = null;
    let lastHtml = '';

    return function previewRender(plainText, previewEl) {
        if (plainText === lastValue) {
            return lastHtml || '<p class="opacity-50 italic">Renderizando…</p>';
        }
        clearTimeout(timer);
        timer = setTimeout(() => {
            fetch(previewUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                credentials: 'same-origin',
                body: JSON.stringify({ body: plainText }),
            })
                .then((res) => res.json())
                .then((data) => {
                    lastValue = plainText;
                    lastHtml = data.html || '';
                    previewEl.innerHTML = lastHtml;
                })
                .catch(() => {
                    previewEl.innerHTML =
                        '<p class="opacity-50 italic">No se ha podido generar la vista previa.</p>';
                });
        }, 400);
        return lastHtml || '<p class="opacity-50 italic">Renderizando…</p>';
    };
}

function slugify(value) {
    return value
        .toString()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}

function attachCounter(input, counterEl, max) {
    if (!input || !counterEl) return;
    const update = () => {
        const len = (input.value || '').length;
        counterEl.textContent = `${len}/${max}`;
        counterEl.classList.toggle('over-limit', len > max);
    };
    input.addEventListener('input', update);
    update();
}

function openImageLibrary(easyMDE, url) {
    const overlay = document.createElement('div');
    overlay.className = 'post-editor-modal-overlay';
    overlay.innerHTML = `
        <div class="post-editor-modal">
            <div class="post-editor-modal-header">
                <h3>Biblioteca de imágenes</h3>
                <button type="button" class="post-editor-modal-close" aria-label="Cerrar">×</button>
            </div>
            <div class="post-editor-modal-body" data-library-body>
                <p class="post-editor-modal-loading">Cargando…</p>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);

    const close = () => overlay.remove();
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) close();
    });
    overlay.querySelector('.post-editor-modal-close').addEventListener('click', close);
    document.addEventListener('keydown', function esc(e) {
        if (e.key === 'Escape') {
            close();
            document.removeEventListener('keydown', esc);
        }
    });

    const body = overlay.querySelector('[data-library-body]');

    fetch(url, {
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        credentials: 'same-origin',
    })
        .then((res) => res.json())
        .then((data) => {
            const images = data.images || [];
            if (images.length === 0) {
                body.innerHTML =
                    '<p class="post-editor-modal-empty">Aún no hay imágenes subidas. Usa el botón de subir imagen del editor.</p>';
                return;
            }
            body.innerHTML = `
                <div class="post-editor-modal-grid">
                    ${images
                        .map(
                            (img) => `
                        <button type="button" class="post-editor-modal-thumb"
                                data-url="${escapeAttr(img.url)}"
                                data-alt="${escapeAttr(img.alt_text || img.original_filename || '')}">
                            <img src="${escapeAttr(img.url)}" alt="${escapeAttr(img.alt_text || '')}" loading="lazy">
                        </button>`
                        )
                        .join('')}
                </div>
            `;
            body.querySelectorAll('.post-editor-modal-thumb').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const url = btn.dataset.url;
                    const alt = btn.dataset.alt || '';
                    const cm = easyMDE.codemirror;
                    cm.replaceSelection(`![${alt}](${url})`);
                    cm.focus();
                    close();
                });
            });
        })
        .catch(() => {
            body.innerHTML =
                '<p class="post-editor-modal-empty">No se han podido cargar las imágenes.</p>';
        });
}

function escapeAttr(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}
