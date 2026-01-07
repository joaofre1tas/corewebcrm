import React, { useState, useRef, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Loader2, ZoomIn, ZoomOut, Crop as CropIcon } from 'lucide-react'

interface ImageCropperProps {
  imageSrc: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCropComplete: (croppedBlob: Blob) => void
}

export function ImageCropper({
  imageSrc,
  open,
  onOpenChange,
  onCropComplete,
}: ImageCropperProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [isDragging, setIsDragging] = useState(false)
  const [startPos, setStartPos] = useState({ x: 0, y: 0 })
  const [processing, setProcessing] = useState(false)
  const imageRef = useRef<HTMLImageElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Reset state when opening with new image
  useEffect(() => {
    if (open) {
      setCrop({ x: 0, y: 0 })
      setZoom(1)
    }
  }, [open, imageSrc])

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault()
    setIsDragging(true)
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    setStartPos({
      x: clientX - crop.x,
      y: clientY - crop.y,
    })
  }

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging) return
    e.preventDefault()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY

    setCrop({
      x: clientX - startPos.x,
      y: clientY - startPos.y,
    })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  // Global mouse up to handle dragging outside container
  useEffect(() => {
    const handleGlobalMouseUp = () => setIsDragging(false)
    window.addEventListener('mouseup', handleGlobalMouseUp)
    window.addEventListener('touchend', handleGlobalMouseUp)
    return () => {
      window.removeEventListener('mouseup', handleGlobalMouseUp)
      window.removeEventListener('touchend', handleGlobalMouseUp)
    }
  }, [])

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const newZoom = Math.min(Math.max(zoom - e.deltaY * 0.001, 0.5), 3)
    setZoom(newZoom)
  }

  const handleCrop = async () => {
    if (!imageRef.current) return
    setProcessing(true)

    try {
      const image = imageRef.current
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')

      if (!ctx) throw new Error('Could not get canvas context')

      const size = 512 // Output size
      canvas.width = size
      canvas.height = size

      // Calculate scale factor
      // We assume the crop area in UI is 256x256 pixels
      const CROP_AREA_SIZE = 256
      const scaleFactor = size / CROP_AREA_SIZE

      // Clear and setup context
      ctx.clearRect(0, 0, size, size)

      // 1. Move origin to center of canvas
      ctx.translate(size / 2, size / 2)

      // 2. Apply user translation (scaled)
      ctx.translate(crop.x * scaleFactor, crop.y * scaleFactor)

      // 3. Apply zoom (scaled)
      ctx.scale(zoom * scaleFactor, zoom * scaleFactor)

      // 4. Draw image centered
      // using rendered dimensions to match visual "CSS transform" logic
      ctx.drawImage(
        image,
        -image.width / 2,
        -image.height / 2,
        image.width,
        image.height,
      )

      canvas.toBlob(
        (blob) => {
          if (!blob) throw new Error('Canvas is empty')
          onCropComplete(blob)
          setProcessing(false)
        },
        'image/jpeg',
        0.95,
      )
    } catch (error) {
      console.error('Failed to crop image:', error)
      setProcessing(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => !processing && onOpenChange(val)}
    >
      <DialogContent className="sm:max-w-md bg-[#121212] border-zinc-800 text-white p-0 overflow-hidden gap-0">
        <DialogHeader className="p-4 border-b border-zinc-800">
          <DialogTitle>Ajustar Foto</DialogTitle>
          <DialogDescription className="text-zinc-400">
            Arraste e aplique zoom para ajustar sua foto de perfil.
          </DialogDescription>
        </DialogHeader>

        <div
          className="relative w-full h-[350px] bg-black overflow-hidden flex items-center justify-center select-none"
          onMouseDown={handleMouseDown}
          onTouchStart={handleMouseDown}
          onMouseMove={handleMouseMove}
          onTouchMove={handleMouseMove}
          onWheel={handleWheel}
          ref={containerRef}
        >
          {imageSrc && (
            <img
              ref={imageRef}
              src={imageSrc}
              alt="Crop target"
              draggable={false}
              className="max-h-[280px] max-w-full object-contain cursor-move transition-transform duration-75 ease-out"
              style={{
                transform: `translate(${crop.x}px, ${crop.y}px) scale(${zoom})`,
              }}
            />
          )}

          {/* Circular Mask Overlay using box-shadow trick */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-64 h-64 rounded-full border-2 border-white/20 shadow-[0_0_0_9999px_rgba(0,0,0,0.7)]"></div>
          </div>
        </div>

        <div className="p-4 bg-[#121212] space-y-4">
          <div className="flex items-center gap-4">
            <ZoomOut className="w-4 h-4 text-zinc-400" />
            <Slider
              value={[zoom]}
              min={0.5}
              max={3}
              step={0.1}
              onValueChange={(val) => setZoom(val[0])}
              className="flex-1"
            />
            <ZoomIn className="w-4 h-4 text-zinc-400" />
          </div>

          <DialogFooter className="flex-row gap-2 justify-end">
            <Button
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={processing}
              className="text-zinc-300 hover:text-white hover:bg-zinc-800"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCrop}
              disabled={processing}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {processing ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <CropIcon className="w-4 h-4 mr-2" />
              )}
              Salvar Foto
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
