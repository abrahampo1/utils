<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Image;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageController extends Controller
{
    public function index()
    {
        $images = Image::latest()->paginate(24);
        return view('admin.images.index', compact('images'));
    }

    public function json(Request $request)
    {
        $limit = (int) $request->input('limit', 50);
        $limit = max(1, min($limit, 100));

        $images = Image::latest()->limit($limit)->get()->map(fn ($image) => [
            'id' => $image->id,
            'url' => $image->url,
            'alt_text' => $image->alt_text,
            'original_filename' => $image->original_filename,
        ]);

        return response()->json(['images' => $images]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'image' => ['required', 'image', 'max:5120'],
            'alt_text' => ['nullable', 'string', 'max:255'],
        ]);

        $file = $request->file('image');
        $filename = Str::uuid() . '.' . $file->getClientOriginalExtension();
        $path = $file->storeAs('images', $filename, 'public');

        $image = Image::create([
            'filename' => $filename,
            'original_filename' => $file->getClientOriginalName(),
            'path' => $path,
            'mime_type' => $file->getMimeType(),
            'size' => $file->getSize(),
            'alt_text' => $request->alt_text,
        ]);

        if ($request->wantsJson()) {
            return response()->json([
                'url' => $image->url,
                'markdown' => "![{$image->alt_text}]({$image->url})",
            ]);
        }

        return redirect()->route('images.index')->with('success', 'Image uploaded.');
    }

    public function destroy(Image $image)
    {
        Storage::disk('public')->delete($image->path);
        $image->delete();

        return redirect()->route('images.index')->with('success', 'Image deleted.');
    }
}
