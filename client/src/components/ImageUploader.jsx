import { ImagePlus, Link as LinkIcon, Loader2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { getErrorMessage } from '../api/axios'
import { uploadApi } from '../api/endpoints'

export default function ImageUploader({ images = [], onChange, max = 4 }) {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [urlInput, setUrlInput] = useState('')

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    const remaining = max - images.length
    if (remaining <= 0) {
      toast.error(`Maximum ${max} images allowed.`)
      return
    }

    const toUpload = files.slice(0, remaining)
    setUploading(true)
    try {
      const uploaded = []
      for (const file of toUpload) {
        if (!file.type.startsWith('image/')) {
          toast.error(`${file.name} is not an image file.`)
          continue
        }
        setProgress(0)
        const url = await uploadApi.uploadFile(file, setProgress)
        uploaded.push(url)
      }
      if (uploaded.length > 0) {
        onChange([...images, ...uploaded])
        toast.success(`${uploaded.length} image(s) uploaded!`)
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Image upload failed. You can also paste an image URL below.'))
    } finally {
      setUploading(false)
      setProgress(0)
      e.target.value = ''
    }
  }

  const handleAddUrl = () => {
    const trimmed = urlInput.trim()
    if (!trimmed) return
    if (!/^https?:\/\//i.test(trimmed)) {
      toast.error('Please enter a valid http(s) image URL.')
      return
    }
    if (images.length >= max) {
      toast.error(`Maximum ${max} images allowed.`)
      return
    }
    onChange([...images, trimmed])
    setUrlInput('')
  }

  const handleRemove = (idx) => {
    onChange(images.filter((_, i) => i !== idx))
  }

  return (
    <div className='space-y-3'>
      <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
        {images.map((url, idx) => (
          <div
            key={`${url}-${idx}`}
            className='group relative aspect-square overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--muted)]'
          >
            <img src={url} alt={`Listing preview ${idx + 1}`} className='h-full w-full object-cover' />
            <button
              type='button'
              onClick={() => handleRemove(idx)}
              aria-label='Remove image'
              className='absolute top-1.5 right-1.5 rounded-full bg-black/70 p-1.5 text-white opacity-90 hover:bg-[var(--destructive)]'
            >
              <Trash2 className='h-3.5 w-3.5' />
            </button>
          </div>
        ))}

        {images.length < max && (
          <label className='flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[var(--border)] bg-[var(--background)] p-3 text-center transition-colors hover:border-[var(--primary)]'>
            {uploading ? (
              <>
                <Loader2 className='mb-1 h-6 w-6 animate-spin text-[var(--primary)]' />
                <span className='text-xs font-medium'>{progress}%</span>
              </>
            ) : (
              <>
                <ImagePlus className='mb-1.5 h-6 w-6 text-[var(--muted-foreground)]' />
                <span className='text-xs font-medium text-[var(--muted-foreground)]'>
                  Add Image ({images.length}/{max})
                </span>
              </>
            )}
            <input
              type='file'
              accept='image/*'
              multiple
              disabled={uploading}
              onChange={handleFileChange}
              className='hidden'
            />
          </label>
        )}
      </div>

      {/* Fallback URL input if Cloudinary is unconfigured in local dev */}
      {images.length < max && (
        <div className='flex gap-2'>
          <div className='relative flex-1'>
            <LinkIcon className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]' />
            <input
              type='url'
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder='Or paste an image URL (https://...)'
              className='h-9 w-full rounded-md border border-[var(--border)] bg-[var(--card)] pr-3 pl-9 text-xs focus:border-[var(--primary)] focus:outline-none'
            />
          </div>
          <button
            type='button'
            onClick={handleAddUrl}
            className='rounded-md border border-[var(--border)] bg-[var(--secondary)] px-3 text-xs font-medium text-[var(--secondary-foreground)] hover:opacity-90'
          >
            Add URL
          </button>
        </div>
      )}
    </div>
  )
}
