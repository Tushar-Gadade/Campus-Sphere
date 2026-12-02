import { Camera, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { getErrorMessage } from '../api/axios'
import { uploadApi } from '../api/endpoints'

export default function AvatarUpload({ value, name, onUploaded }) {
  const [uploading, setUploading] = useState(false)

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file.')
      return
    }
    setUploading(true)
    try {
      const url = await uploadApi.uploadFile(file)
      onUploaded(url)
      toast.success('Avatar uploaded!')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Avatar upload failed. You can paste an image URL instead.'))
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div className='flex items-center gap-4'>
      <div className='relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[var(--border)] bg-[var(--muted)]'>
        {value ? (
          <img src={value} alt={name || 'Avatar'} className='h-full w-full object-cover' />
        ) : (
          <div className='flex h-full w-full items-center justify-center bg-[var(--primary)]/15 text-2xl font-bold text-[var(--primary)]'>
            {(name || 'S')[0].toUpperCase()}
          </div>
        )}
        {uploading && (
          <div className='absolute inset-0 flex items-center justify-center bg-black/50 text-white'>
            <Loader2 className='h-6 w-6 animate-spin' />
          </div>
        )}
      </div>
      <label className='inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--muted)]'>
        <Camera className='h-4 w-4' />
        {uploading ? 'Uploading...' : 'Change Avatar'}
        <input
          type='file'
          accept='image/*'
          disabled={uploading}
          onChange={handleFile}
          className='hidden'
        />
      </label>
    </div>
  )
}
