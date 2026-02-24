import React, { useRef, useCallback, useEffect, useImperativeHandle, forwardRef } from "react"

type Point = { x: number; y: number; p: number }
type Stroke = Point[]

export type StrokeData = Point[][]

export type SignatureCanvasHandle = {
  clear: () => void
  isEmpty: () => boolean
  toDataURL: () => string
  toData: () => StrokeData
}

const EXPORT_WIDTH = 1200
const EXPORT_HEIGHT = 400
const REFERENCE_WIDTH = 600
const MIN_WIDTH = 1
const MAX_WIDTH = 3.5
const LINE_COLOR = "#003399"
const SMOOTHING = 0.4

function getLineWidth(pressure: number): number {
  return MIN_WIDTH + pressure * (MAX_WIDTH - MIN_WIDTH)
}

function velocityToPressure(prev: Point, curr: Point): number {
  const dx = curr.x - prev.x
  const dy = curr.y - prev.y
  const distance = Math.sqrt(dx * dx + dy * dy)
  // Small distance = slow = high pressure, large distance = fast = low pressure
  return Math.max(0.15, Math.min(1, 1 - distance * 8))
}

type Props = {
  onStrokeEnd?: () => void
  initialData?: StrokeData
}

const SignatureCanvas = forwardRef<SignatureCanvasHandle, Props>(
  ({ onStrokeEnd, initialData }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const strokesRef = useRef<Stroke[]>([])
    const currentStrokeRef = useRef<Point[]>([])
    const isDrawingRef = useRef(false)
    const smoothPressureRef = useRef(0.5)

    const setupCanvas = useCallback(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }, [])

    const drawSegment = useCallback((
      ctx: CanvasRenderingContext2D,
      from: Point,
      to: Point,
      w: number,
      h: number,
      scale: number,
    ) => {
      const width = getLineWidth(to.p) * scale
      ctx.strokeStyle = LINE_COLOR
      ctx.lineWidth = width
      ctx.lineCap = "round"
      ctx.lineJoin = "round"
      ctx.beginPath()
      ctx.moveTo(from.x * w, from.y * h)
      ctx.lineTo(to.x * w, to.y * h)
      ctx.stroke()
    }, [])

    const drawDot = useCallback((
      ctx: CanvasRenderingContext2D,
      point: Point,
      w: number,
      h: number,
      scale: number,
    ) => {
      const radius = getLineWidth(point.p) * scale
      ctx.fillStyle = LINE_COLOR
      ctx.beginPath()
      ctx.arc(point.x * w, point.y * h, radius, 0, Math.PI * 2)
      ctx.fill()
    }, [])

    const drawStrokeSmooth = useCallback((
      ctx: CanvasRenderingContext2D,
      stroke: Stroke,
      w: number,
      h: number,
      scale: number,
    ) => {
      if (stroke.length < 2) return
      if (stroke.length === 2) {
        drawSegment(ctx, stroke[0], stroke[1], w, h, scale)
        return
      }
      for (let i = 1; i < stroke.length - 1; i++) {
        const prev = stroke[i - 1]
        const curr = stroke[i]
        const next = stroke[i + 1]
        const mx = ((curr.x + next.x) / 2) * w
        const my = ((curr.y + next.y) / 2) * h
        const lineWidth = getLineWidth(curr.p) * scale
        ctx.strokeStyle = LINE_COLOR
        ctx.lineWidth = lineWidth
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        ctx.beginPath()
        if (i === 1) {
          ctx.moveTo(prev.x * w, prev.y * h)
        } else {
          const pmx = ((prev.x + curr.x) / 2) * w
          const pmy = ((prev.y + curr.y) / 2) * h
          ctx.moveTo(pmx, pmy)
        }
        ctx.quadraticCurveTo(curr.x * w, curr.y * h, mx, my)
        ctx.stroke()
      }
      // Last segment
      const last = stroke[stroke.length - 1]
      const secondLast = stroke[stroke.length - 2]
      const lmx = ((secondLast.x + last.x) / 2) * w
      const lmy = ((secondLast.y + last.y) / 2) * h
      const lineWidth = getLineWidth(last.p) * scale
      ctx.strokeStyle = LINE_COLOR
      ctx.lineWidth = lineWidth
      ctx.lineCap = "round"
      ctx.lineJoin = "round"
      ctx.beginPath()
      ctx.moveTo(lmx, lmy)
      ctx.lineTo(last.x * w, last.y * h)
      ctx.stroke()
    }, [drawSegment])

    const drawAllStrokes = useCallback((
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      strokes: Stroke[],
      scale: number,
    ) => {
      for (const stroke of strokes) {
        if (stroke.length === 0) continue
        if (stroke.length === 1) {
          drawDot(ctx, stroke[0], w, h, scale)
          continue
        }
        drawStrokeSmooth(ctx, stroke, w, h, scale)
      }
    }, [drawStrokeSmooth, drawDot])

    const redraw = useCallback(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      setupCanvas()
      const rect = canvas.getBoundingClientRect()
      ctx.clearRect(0, 0, rect.width, rect.height)
      drawAllStrokes(ctx, rect.width, rect.height, strokesRef.current, rect.width / REFERENCE_WIDTH)
    }, [setupCanvas, drawAllStrokes])

    // Load initial data and set up resize observer
    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      if (initialData && initialData.length > 0) {
        strokesRef.current = initialData.map(stroke => stroke.map(p => ({ ...p })))
      }
      setupCanvas()
      redraw()
      const observer = new ResizeObserver(() => redraw())
      observer.observe(canvas)
      // Prevent iOS magnifying loupe by blocking default touchstart behavior
      const preventDefaultTouch = (e: Event) => { e.preventDefault() }
      canvas.addEventListener("touchstart", preventDefaultTouch, { passive: false })
      return () => {
        observer.disconnect()
        canvas.removeEventListener("touchstart", preventDefaultTouch)
      }
    }, [setupCanvas, redraw])

    useImperativeHandle(ref, () => ({
      clear() {
        strokesRef.current = []
        currentStrokeRef.current = []
        redraw()
      },
      isEmpty() {
        return strokesRef.current.length === 0
      },
      toData() {
        return strokesRef.current.map(stroke => stroke.map(p => ({ ...p })))
      },
      toDataURL() {
        const w = EXPORT_WIDTH
        const h = EXPORT_HEIGHT
        // Match export stroke proportions to what the user saw while drawing
        const drawWidth = canvasRef.current?.getBoundingClientRect().width || REFERENCE_WIDTH
        const drawScale = Math.max(1, drawWidth / REFERENCE_WIDTH)
        const scale = drawScale * (w / drawWidth)
        const offscreen = document.createElement("canvas")
        offscreen.width = w
        offscreen.height = h
        const ctx = offscreen.getContext("2d")!
        ctx.fillStyle = "#fff"
        ctx.fillRect(0, 0, w, h)
        drawAllStrokes(ctx, w, h, strokesRef.current, scale)
        return offscreen.toDataURL("image/png")
      },
    }), [redraw])

    const getPoint = useCallback((e: React.PointerEvent, prev?: Point): Point => {
      const canvas = canvasRef.current!
      const rect = canvas.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width
      const y = (e.clientY - rect.top) / rect.height

      // Use real pressure from stylus, otherwise simulate from velocity
      let pressure: number
      const hasRealPressure = e.pointerType === "pen" && e.pressure > 0 && e.pressure < 1
      if (hasRealPressure) {
        pressure = e.pressure
      } else if (prev) {
        pressure = velocityToPressure(prev, { x, y, p: 0 })
      } else {
        pressure = 0.5
      }

      // Smooth pressure to avoid abrupt width changes
      smoothPressureRef.current = smoothPressureRef.current * SMOOTHING + pressure * (1 - SMOOTHING)

      return { x, y, p: smoothPressureRef.current }
    }, [])

    const handlePointerDown = useCallback((e: React.PointerEvent) => {
      e.preventDefault()
      isDrawingRef.current = true
      smoothPressureRef.current = 0.5
      document.body.style.userSelect = "none"
      document.body.style.webkitUserSelect = "none"
      const point = getPoint(e)
      currentStrokeRef.current = [point]
      canvasRef.current?.setPointerCapture(e.pointerId)
    }, [getPoint])

    const handlePointerMove = useCallback((e: React.PointerEvent) => {
      if (!isDrawingRef.current) return
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const prev = currentStrokeRef.current[currentStrokeRef.current.length - 1]
      const point = getPoint(e, prev)
      currentStrokeRef.current.push(point)

      const rect = canvas.getBoundingClientRect()
      const w = rect.width
      const h = rect.height
      const stroke = currentStrokeRef.current

      const liveScale = Math.max(1, w / REFERENCE_WIDTH)

      // Use quadratic curve for smooth live drawing (3+ points)
      if (stroke.length >= 3) {
        const p0 = stroke[stroke.length - 3]
        const p1 = prev
        const p2 = point
        const mx = ((p1.x + p2.x) / 2) * w
        const my = ((p1.y + p2.y) / 2) * h
        const pmx = ((p0.x + p1.x) / 2) * w
        const pmy = ((p0.y + p1.y) / 2) * h
        const lineWidth = getLineWidth(p1.p) * liveScale
        ctx.strokeStyle = LINE_COLOR
        ctx.lineWidth = lineWidth
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        ctx.beginPath()
        ctx.moveTo(pmx, pmy)
        ctx.quadraticCurveTo(p1.x * w, p1.y * h, mx, my)
        ctx.stroke()
      } else {
        drawSegment(ctx, prev, point, w, h, liveScale)
      }
    }, [getPoint, drawSegment])

    const handlePointerUp = useCallback(() => {
      if (!isDrawingRef.current) return
      isDrawingRef.current = false
      document.body.style.userSelect = ""
      document.body.style.webkitUserSelect = ""
      if (currentStrokeRef.current.length > 0) {
        // Draw dot for single-click points
        if (currentStrokeRef.current.length === 1) {
          const canvas = canvasRef.current
          const ctx = canvas?.getContext("2d")
          if (canvas && ctx) {
            const rect = canvas.getBoundingClientRect()
            drawDot(ctx, currentStrokeRef.current[0], rect.width, rect.height, rect.width / REFERENCE_WIDTH)
          }
        }
        strokesRef.current.push(currentStrokeRef.current.map(p => ({ ...p })))
      }
      currentStrokeRef.current = []
      onStrokeEnd?.()
    }, [onStrokeEnd, drawDot])

    return (
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-crosshair bg-white select-none"
        style={{ touchAction: "none" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      />
    )
  }
)

export default SignatureCanvas
