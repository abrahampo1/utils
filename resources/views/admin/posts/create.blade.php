@extends('admin.layouts.app')

@section('header', 'Nueva entrada')

@push('head')
    @vite(['resources/css/post-editor.css', 'resources/js/post-editor.js'])
@endpush

@section('content')
<div class="mx-auto max-w-7xl">
    <form method="POST" action="{{ route('posts.store') }}" enctype="multipart/form-data"
          data-editor="post"
          data-image-upload-url="{{ route('images.store') }}"
          data-preview-url="{{ route('posts.preview') }}"
          data-images-json-url="{{ route('images.json') }}"
          class="bg-white border-black border border-r-3 border-b-3 p-6">
        @csrf
        @include('admin.posts._form')
    </form>
</div>
@endsection
