'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FiPlay, FiPause, FiRefreshCw, FiSettings, FiZap, FiShield, FiTarget, FiStar, FiTrendingUp, FiBarChart2, FiClock, FiAward, FiChevronRight } from 'react-icons/fi'
import { GiMushroom, GiCrossedSwords, GiRunningNinja, GiTrophy, GiCrown, GiDeathSkull, GiGhost, GiSpikesHalf } from 'react-icons/gi'
import { HiLightningBolt } from 'react-icons/hi'
import { RiGamepadLine, RiSwordLine } from 'react-icons/ri'

// --- Constants ---
const LEVEL_GENERATOR_ID = '699408901a8260162a98d667'
const MARIO_CONTROLLER_ID = '699408ac1a8260162a98d669'

const THEMES = [
  { id: 'classic', name: 'Classic Platformer', desc: 'Traditional obstacles and enemies', icon: 'gamepad' },
  { id: 'hazard', name: 'Hazard Gauntlet', desc: 'Traps, spikes, and dynamic hazards', icon: 'spikes' },
  { id: 'boss', name: 'Boss Rush', desc: 'Epic boss battles and challenges', icon: 'skull' },
  { id: 'mixed', name: 'Mixed Arena', desc: 'Everything combined for chaos', icon: 'sword' },
] as const

const DIFFICULTY_LABELS = ['Easy', 'Medium', 'Hard', 'Expert', 'Nightmare'] as const

const ELEMENTS = [
  { id: 'enemies', label: 'Enemies', icon: 'ghost' },
  { id: 'hazards', label: 'Dynamic Hazards', icon: 'spikes' },
  { id: 'powerups', label: 'Power-Ups', icon: 'mushroom' },
  { id: 'collectibles', label: 'Collectibles', icon: 'star' },
  { id: 'boss', label: 'Boss Fights', icon: 'skull' },
  { id: 'terrain', label: 'Proc. Terrain', icon: 'zap' },
] as const

// --- TypeScript Interfaces ---
interface Platform {
  x: number
  y: number
  width: number
  type: string
}

interface Enemy {
  type: string
  x: number
  y: number
  behavior: string
  health: number
}

interface Hazard {
  type: string
  x: number
  y: number
  pattern: string
}

interface PowerUp {
  type: string
  x: number
  y: number
}

interface Collectible {
  type: string
  x: number
  y: number
  value: number
}

interface Segment {
  segment_id: number
  type: string
  start_x: number
  end_x: number
  platforms: Platform[]
  enemies: Enemy[]
  hazards: Hazard[]
  powerups: PowerUp[]
  collectibles: Collectible[]
}

interface BossAttack {
  name: string
  damage: number
  pattern: string
}

interface Boss {
  enabled: boolean
  name: string
  type: string
  health: number
  attacks: BossAttack[]
  x: number
  y: number
}

interface LevelSummary {
  total_enemies: number
  total_hazards: number
  total_powerups: number
  total_collectibles: number
  estimated_completion_time: number
}

interface LevelBlueprint {
  level_name: string
  theme: string
  difficulty: string
  difficulty_score: number
  total_length: number
  segments: Segment[]
  boss: Boss
  summary: LevelSummary
}

interface MarioAction {
  tick: number
  action: string
  direction: string
  target_x: number
  target_y: number
  reason: string
  risk_level: string
}

interface PowerUpUsage {
  tick: number
  power_up: string
  reason: string
}

interface AttackWindow {
  after_attack: string
  action: string
  timing: string
}

interface BossStrategy {
  approach: string
  attack_windows: AttackWindow[]
}

interface PredictedOutcome {
  success_probability: number
  estimated_score: number
  enemies_defeated: number
  powerups_collected: number
  coins_collected: number
  estimated_completion_percent: number
  lives_remaining: number
}

interface MarioActions {
  strategy: string
  actions: MarioAction[]
  power_up_usage: PowerUpUsage[]
  boss_strategy: BossStrategy
  predicted_outcome: PredictedOutcome
}

interface SessionRecord {
  id: number
  theme: string
  difficulty: string
  score: number
  completion: number
  enemiesDefeated: number
  coinsCollected: number
  livesRemaining: number
  successProb: number
  timestamp: string
  levelName: string
}

// --- Sample Data ---
const SAMPLE_LEVEL: LevelBlueprint = {
  level_name: 'Neon Wasteland',
  theme: 'Mixed Arena',
  difficulty: 'Hard',
  difficulty_score: 7,
  total_length: 3200,
  segments: [
    {
      segment_id: 1, type: 'start', start_x: 0, end_x: 800,
      platforms: [
        { x: 100, y: 350, width: 150, type: 'solid' },
        { x: 300, y: 280, width: 120, type: 'moving' },
        { x: 500, y: 200, width: 100, type: 'solid' },
        { x: 650, y: 320, width: 130, type: 'breakable' },
      ],
      enemies: [
        { type: 'goomba', x: 200, y: 330, behavior: 'patrol', health: 1 },
        { type: 'koopa', x: 450, y: 180, behavior: 'chase', health: 2 },
      ],
      hazards: [{ type: 'fire', x: 600, y: 400, pattern: 'intermittent' }],
      powerups: [{ type: 'mushroom', x: 150, y: 320 }],
      collectibles: [
        { type: 'coin', x: 120, y: 300, value: 10 },
        { type: 'coin', x: 160, y: 300, value: 10 },
        { type: 'coin', x: 350, y: 240, value: 10 },
      ],
    },
    {
      segment_id: 2, type: 'gauntlet', start_x: 800, end_x: 1600,
      platforms: [
        { x: 850, y: 300, width: 180, type: 'solid' },
        { x: 1100, y: 250, width: 100, type: 'solid' },
        { x: 1300, y: 350, width: 200, type: 'solid' },
      ],
      enemies: [
        { type: 'hammer_bro', x: 950, y: 270, behavior: 'attack', health: 3 },
        { type: 'piranha', x: 1200, y: 230, behavior: 'stationary', health: 2 },
      ],
      hazards: [
        { type: 'spikes', x: 1050, y: 420, pattern: 'static' },
        { type: 'lava', x: 1400, y: 440, pattern: 'rising' },
      ],
      powerups: [{ type: 'fire_flower', x: 1150, y: 210 }],
      collectibles: [
        { type: 'coin', x: 900, y: 260, value: 10 },
        { type: 'star_coin', x: 1350, y: 300, value: 50 },
      ],
    },
    {
      segment_id: 3, type: 'boss_arena', start_x: 1600, end_x: 2400,
      platforms: [
        { x: 1700, y: 350, width: 200, type: 'solid' },
        { x: 2000, y: 300, width: 150, type: 'solid' },
        { x: 2200, y: 250, width: 120, type: 'solid' },
      ],
      enemies: [],
      hazards: [{ type: 'fire_bar', x: 1900, y: 350, pattern: 'rotating' }],
      powerups: [{ type: 'star', x: 2100, y: 260 }],
      collectibles: [],
    },
  ],
  boss: {
    enabled: true,
    name: 'Cyber Bowser',
    type: 'dragon',
    health: 10,
    attacks: [
      { name: 'Fire Breath', damage: 3, pattern: 'sweep' },
      { name: 'Ground Slam', damage: 2, pattern: 'shockwave' },
      { name: 'Shell Spin', damage: 4, pattern: 'charge' },
    ],
    x: 2300,
    y: 200,
  },
  summary: {
    total_enemies: 4,
    total_hazards: 4,
    total_powerups: 3,
    total_collectibles: 5,
    estimated_completion_time: 180,
  },
}

const SAMPLE_ACTIONS: MarioActions = {
  strategy: 'Aggressive collection with calculated risk-taking. Prioritize power-ups before boss encounter.',
  actions: [
    { tick: 1, action: 'RUN', direction: 'right', target_x: 100, target_y: 400, reason: 'Begin level traversal', risk_level: 'low' },
    { tick: 15, action: 'JUMP', direction: 'right', target_x: 150, target_y: 320, reason: 'Jump to first platform for mushroom', risk_level: 'low' },
    { tick: 25, action: 'COLLECT', direction: 'none', target_x: 150, target_y: 320, reason: 'Collect mushroom power-up', risk_level: 'low' },
    { tick: 40, action: 'ATTACK', direction: 'right', target_x: 200, target_y: 330, reason: 'Defeat goomba enemy', risk_level: 'medium' },
    { tick: 55, action: 'JUMP', direction: 'right', target_x: 350, target_y: 240, reason: 'Jump to moving platform', risk_level: 'medium' },
    { tick: 70, action: 'COLLECT', direction: 'none', target_x: 350, target_y: 240, reason: 'Collect coins on platform', risk_level: 'low' },
    { tick: 90, action: 'DUCK', direction: 'right', target_x: 600, target_y: 400, reason: 'Duck under fire hazard', risk_level: 'high' },
    { tick: 110, action: 'RUN', direction: 'right', target_x: 950, target_y: 270, reason: 'Sprint through gauntlet section', risk_level: 'medium' },
    { tick: 130, action: 'ATTACK', direction: 'right', target_x: 950, target_y: 270, reason: 'Engage hammer bro with fire flower', risk_level: 'high' },
    { tick: 160, action: 'JUMP', direction: 'right', target_x: 1350, target_y: 300, reason: 'Jump over lava hazard', risk_level: 'critical' },
    { tick: 180, action: 'COLLECT', direction: 'none', target_x: 1350, target_y: 300, reason: 'Collect star coin (50pts)', risk_level: 'low' },
    { tick: 200, action: 'BOSS_ATTACK', direction: 'right', target_x: 2300, target_y: 200, reason: 'Engage Cyber Bowser', risk_level: 'critical' },
  ],
  power_up_usage: [
    { tick: 25, power_up: 'mushroom', reason: 'Power up before approaching enemies' },
    { tick: 110, power_up: 'fire_flower', reason: 'Equip fire flower for gauntlet section' },
    { tick: 190, power_up: 'star', reason: 'Invincibility for boss encounter approach' },
  ],
  boss_strategy: {
    approach: 'Wait for Fire Breath sweep to end, then jump attack during recovery window. Avoid Ground Slam shockwave by timing jumps.',
    attack_windows: [
      { after_attack: 'Fire Breath', action: 'Jump attack from above', timing: '1.5s window' },
      { after_attack: 'Ground Slam', action: 'Run in and stomp', timing: '2s window' },
      { after_attack: 'Shell Spin', action: 'Jump over and counter', timing: '1s window' },
    ],
  },
  predicted_outcome: {
    success_probability: 0.72,
    estimated_score: 24800,
    enemies_defeated: 4,
    powerups_collected: 3,
    coins_collected: 5,
    estimated_completion_percent: 100,
    lives_remaining: 1,
  },
}

const SAMPLE_HISTORY: SessionRecord[] = [
  { id: 1, theme: 'Classic Platformer', difficulty: 'Medium', score: 15200, completion: 100, enemiesDefeated: 6, coinsCollected: 25, livesRemaining: 2, successProb: 0.85, timestamp: '2026-02-17T10:30:00Z', levelName: 'Mushroom Mayhem' },
  { id: 2, theme: 'Hazard Gauntlet', difficulty: 'Hard', score: 19400, completion: 87, enemiesDefeated: 3, coinsCollected: 18, livesRemaining: 0, successProb: 0.55, timestamp: '2026-02-17T11:15:00Z', levelName: 'Lava Labyrinth' },
  { id: 3, theme: 'Boss Rush', difficulty: 'Expert', score: 31200, completion: 100, enemiesDefeated: 8, coinsCollected: 12, livesRemaining: 1, successProb: 0.42, timestamp: '2026-02-17T12:00:00Z', levelName: 'Bowser Blitz' },
  { id: 4, theme: 'Mixed Arena', difficulty: 'Nightmare', score: 8700, completion: 45, enemiesDefeated: 2, coinsCollected: 8, livesRemaining: 0, successProb: 0.15, timestamp: '2026-02-17T12:45:00Z', levelName: 'Chaos Corridor' },
  { id: 5, theme: 'Classic Platformer', difficulty: 'Easy', score: 9800, completion: 100, enemiesDefeated: 4, coinsCollected: 30, livesRemaining: 3, successProb: 0.95, timestamp: '2026-02-17T13:30:00Z', levelName: 'Green Hill Zone' },
]

// --- Icon Helper ---
function ThemeIcon({ id, className }: { id: string; className?: string }) {
  switch (id) {
    case 'gamepad': return <RiGamepadLine className={className} />
    case 'spikes': return <GiSpikesHalf className={className} />
    case 'skull': return <GiDeathSkull className={className} />
    case 'sword': return <RiSwordLine className={className} />
    case 'ghost': return <GiGhost className={className} />
    case 'mushroom': return <GiMushroom className={className} />
    case 'star': return <FiStar className={className} />
    case 'zap': return <FiZap className={className} />
    default: return <FiSettings className={className} />
  }
}

// --- Action Colors ---
function getActionColor(action: string): string {
  switch (action) {
    case 'RUN': return '#00ffff'
    case 'JUMP': return '#00ff00'
    case 'DUCK': return '#ffff00'
    case 'ATTACK': return '#ff0055'
    case 'COLLECT': return '#ff00ff'
    case 'WAIT': return '#888888'
    case 'BOSS_ATTACK': return '#ff8800'
    default: return '#00ffff'
  }
}

function getRiskBadgeVariant(risk: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (risk) {
    case 'low': return 'outline'
    case 'medium': return 'secondary'
    case 'high': return 'destructive'
    case 'critical': return 'destructive'
    default: return 'outline'
  }
}

// --- Canvas Renderer ---
// --- Pixel-art Mario sprite (16x16 grid) drawn procedurally ---
function drawMarioSprite(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, facing: 'left' | 'right', frame: number) {
  // 16x16 pixel art Mario (0=transparent, 1=red hat, 2=skin, 3=brown hair, 4=blue overalls, 5=yellow buttons, 6=brown shoes)
  const sprite = [
    [0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,0],
    [0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0],
    [0,0,0,0,3,3,3,2,2,3,2,0,0,0,0,0],
    [0,0,0,3,2,3,2,2,2,3,2,2,2,0,0,0],
    [0,0,0,3,2,3,3,2,2,2,3,2,2,2,0,0],
    [0,0,0,3,3,2,2,2,2,3,3,3,3,0,0,0],
    [0,0,0,0,0,2,2,2,2,2,2,2,0,0,0,0],
    [0,0,0,0,4,4,1,4,4,1,4,0,0,0,0,0],
    [0,0,0,4,4,4,1,4,4,1,4,4,4,0,0,0],
    [0,0,4,4,4,4,1,1,1,1,4,4,4,4,0,0],
    [0,0,2,2,4,1,5,1,1,5,1,4,2,2,0,0],
    [0,0,2,2,2,1,1,1,1,1,1,2,2,2,0,0],
    [0,0,2,2,1,1,1,1,1,1,1,1,2,2,0,0],
    [0,0,0,0,1,1,1,0,0,1,1,1,0,0,0,0],
    [0,0,0,6,6,6,0,0,0,0,6,6,6,0,0,0],
    [0,0,6,6,6,6,0,0,0,0,6,6,6,6,0,0],
  ]
  const colors: Record<number, string> = {
    1: '#e52521', // red
    2: '#fbb040', // skin
    3: '#6b3e08', // brown hair
    4: '#0050a0', // blue overalls
    5: '#ffd700', // yellow buttons
    6: '#6b3e08', // brown shoes
  }
  const pixelSize = size / 16
  ctx.save()
  if (facing === 'left') {
    ctx.translate(x, y)
    ctx.scale(-1, 1)
    ctx.translate(-x, 0)
  }
  // Slight bob on alternate frames
  const bobY = frame % 2 === 0 ? 0 : -1
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 16; col++) {
      const val = sprite[row][col]
      if (val === 0) continue
      ctx.fillStyle = colors[val] ?? '#fff'
      ctx.fillRect(
        Math.floor(x - size / 2 + col * pixelSize),
        Math.floor(y - size + row * pixelSize + bobY),
        Math.ceil(pixelSize),
        Math.ceil(pixelSize)
      )
    }
  }
  ctx.restore()
}

// --- Draw pixel-art enemy (Goomba-like) ---
function drawEnemySprite(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, type: string) {
  const s = size / 2
  if (type === 'goomba' || type === 'koopa' || !type) {
    // Goomba body
    ctx.fillStyle = '#8b4513'
    ctx.beginPath()
    ctx.ellipse(x, y - s * 0.4, s, s * 0.7, 0, 0, Math.PI * 2)
    ctx.fill()
    // Feet
    ctx.fillStyle = '#2a1a00'
    ctx.fillRect(x - s * 0.7, y, s * 0.5, s * 0.3)
    ctx.fillRect(x + s * 0.2, y, s * 0.5, s * 0.3)
    // Eyes (angry)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x - s * 0.5, y - s * 0.7, s * 0.35, s * 0.25)
    ctx.fillRect(x + s * 0.15, y - s * 0.7, s * 0.35, s * 0.25)
    ctx.fillStyle = '#000000'
    ctx.fillRect(x - s * 0.35, y - s * 0.65, s * 0.15, s * 0.2)
    ctx.fillRect(x + s * 0.25, y - s * 0.65, s * 0.15, s * 0.2)
  } else {
    // Generic enemy - red diamond with eyes
    ctx.fillStyle = '#ff0055'
    ctx.shadowColor = '#ff0055'
    ctx.shadowBlur = 8
    ctx.beginPath()
    ctx.moveTo(x, y - s)
    ctx.lineTo(x + s, y - s * 0.3)
    ctx.lineTo(x, y + s * 0.4)
    ctx.lineTo(x - s, y - s * 0.3)
    ctx.closePath()
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#fff'
    ctx.fillRect(x - s * 0.3, y - s * 0.6, s * 0.2, s * 0.15)
    ctx.fillRect(x + s * 0.1, y - s * 0.6, s * 0.2, s * 0.15)
  }
}

// --- Draw question block ---
function drawQuestionBlock(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, time: number) {
  const bobY = Math.sin(time * 3) * 2
  ctx.fillStyle = '#e5a100'
  ctx.shadowColor = '#ffd700'
  ctx.shadowBlur = 8
  ctx.fillRect(x - size / 2, y - size + bobY, size, size)
  ctx.shadowBlur = 0
  ctx.strokeStyle = '#8b6914'
  ctx.lineWidth = 2
  ctx.strokeRect(x - size / 2, y - size + bobY, size, size)
  // ? mark
  ctx.fillStyle = '#fff'
  ctx.font = `bold ${Math.floor(size * 0.6)}px monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('?', x, y - size / 2 + bobY)
  ctx.textBaseline = 'alphabetic'
}

// --- Draw coin collectible ---
function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, time: number) {
  const stretch = Math.abs(Math.sin(time * 4)) * 0.6 + 0.4
  ctx.fillStyle = '#ffd700'
  ctx.shadowColor = '#ffd700'
  ctx.shadowBlur = 10
  ctx.beginPath()
  ctx.ellipse(x, y, size * stretch, size, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = '#b8860b'
  ctx.font = `bold ${Math.floor(size)}px monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('$', x, y + 1)
  ctx.textBaseline = 'alphabetic'
}

function GameCanvas({
  level,
  actions,
  isPlaying,
  speed,
  onComplete,
  currentActionIndex,
  setCurrentActionIndex,
}: {
  level: LevelBlueprint | null
  actions: MarioAction[]
  isPlaying: boolean
  speed: number
  onComplete: () => void
  currentActionIndex: number
  setCurrentActionIndex: (i: number) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animFrameRef = useRef<number>(0)
  const lastTimeRef = useRef<number>(0)
  const accumulatorRef = useRef<number>(0)
  const marioXRef = useRef(30)
  const marioYRef = useRef(420)
  const cameraXRef = useRef(0)
  const actionIndexRef = useRef(0)
  const isPlayingRef = useRef(false)
  const completedRef = useRef(false)
  const globalTimeRef = useRef(0)
  const marioFacingRef = useRef<'left' | 'right'>('right')
  const frameCountRef = useRef(0)

  useEffect(() => {
    actionIndexRef.current = currentActionIndex
  }, [currentActionIndex])

  useEffect(() => {
    isPlayingRef.current = isPlaying
  }, [isPlaying])

  const drawLevel = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !level) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width
    const h = canvas.height
    const scale = Math.max(w / 1200, 0.3)
    const cam = cameraXRef.current
    const time = globalTimeRef.current

    // --- Background: gradient sky ---
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h)
    bgGrad.addColorStop(0, '#0a0618')
    bgGrad.addColorStop(0.3, '#0d0820')
    bgGrad.addColorStop(0.6, '#140a2a')
    bgGrad.addColorStop(1, '#1a0e35')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, w, h)

    // --- Parallax stars layer ---
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'
    for (let i = 0; i < 60; i++) {
      const sx = ((i * 137 + 50) % (w + 200)) - (cam * 0.05) % (w + 200)
      const sy = (i * 73 + 20) % (h * 0.5)
      const sz = (i % 3 === 0) ? 2 : 1
      ctx.fillRect(sx < 0 ? sx + w + 200 : sx, sy, sz, sz)
    }

    // --- Parallax mountain silhouettes ---
    ctx.fillStyle = 'rgba(20, 10, 42, 0.8)'
    ctx.beginPath()
    ctx.moveTo(0, h - 80)
    for (let mx = 0; mx <= w; mx += 30) {
      const mh = 60 + Math.sin((mx + cam * 0.1) * 0.01) * 30 + Math.sin((mx + cam * 0.1) * 0.025) * 15
      ctx.lineTo(mx, h - mh)
    }
    ctx.lineTo(w, h - 80)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.closePath()
    ctx.fill()

    // --- Parallax hills (closer) ---
    ctx.fillStyle = 'rgba(26, 16, 50, 0.9)'
    ctx.beginPath()
    ctx.moveTo(0, h - 50)
    for (let mx = 0; mx <= w; mx += 20) {
      const mh = 35 + Math.sin((mx + cam * 0.2) * 0.015) * 20 + Math.cos((mx + cam * 0.2) * 0.03) * 10
      ctx.lineTo(mx, h - mh)
    }
    ctx.lineTo(w, h - 50)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.closePath()
    ctx.fill()

    // --- Grid overlay (subtle) ---
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.025)'
    ctx.lineWidth = 1
    for (let gx = -cam % 60; gx < w; gx += 60) {
      ctx.beginPath()
      ctx.moveTo(gx, 0)
      ctx.lineTo(gx, h)
      ctx.stroke()
    }
    for (let gy = 0; gy < h; gy += 60) {
      ctx.beginPath()
      ctx.moveTo(0, gy)
      ctx.lineTo(w, gy)
      ctx.stroke()
    }

    // --- Ground ---
    const groundGrad = ctx.createLinearGradient(0, h - 40, 0, h)
    groundGrad.addColorStop(0, '#2a1850')
    groundGrad.addColorStop(0.3, '#1a1040')
    groundGrad.addColorStop(1, '#0d0820')
    ctx.fillStyle = groundGrad
    ctx.fillRect(0, h - 40, w, 40)

    // Ground surface line with glow
    ctx.strokeStyle = '#00ffff'
    ctx.lineWidth = 2
    ctx.shadowColor = '#00ffff'
    ctx.shadowBlur = 6
    ctx.beginPath()
    ctx.moveTo(0, h - 40)
    ctx.lineTo(w, h - 40)
    ctx.stroke()
    ctx.shadowBlur = 0

    // Ground bricks pattern
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.08)'
    ctx.lineWidth = 1
    for (let gx = -(cam * 0.5) % 32; gx < w; gx += 32) {
      ctx.beginPath()
      ctx.moveTo(gx, h - 40)
      ctx.lineTo(gx, h)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(0, h - 20)
    ctx.lineTo(w, h - 20)
    ctx.stroke()

    const toScreenX = (worldX: number) => worldX * scale - cam
    const toScreenY = (worldY: number) => {
      return 30 + (worldY / 500) * (h - 70)
    }

    const segments = Array.isArray(level?.segments) ? level.segments : []

    segments.forEach((seg) => {
      const platforms = Array.isArray(seg?.platforms) ? seg.platforms : []
      const enemies = Array.isArray(seg?.enemies) ? seg.enemies : []
      const hazards = Array.isArray(seg?.hazards) ? seg.hazards : []
      const powerups = Array.isArray(seg?.powerups) ? seg.powerups : []
      const collectibles = Array.isArray(seg?.collectibles) ? seg.collectibles : []

      // --- Platforms (brick-style with depth) ---
      platforms.forEach((p) => {
        const px = toScreenX(p.x)
        const py = toScreenY(p.y)
        const pw = (p.width || 100) * scale
        const ph = 22
        if (px + pw < -50 || px > w + 50) return

        // Platform body
        const platColor = p.type === 'breakable' ? '#8b4513' : p.type === 'moving' ? '#1a3a50' : '#553322'
        const platHighlight = p.type === 'breakable' ? '#a0522d' : p.type === 'moving' ? '#224a60' : '#664433'
        const platBorder = p.type === 'moving' ? '#00ff88' : p.type === 'breakable' ? '#ff8800' : '#00cccc'

        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
        ctx.fillRect(px + 3, py + 3, pw, ph)

        // Main body
        ctx.fillStyle = platColor
        ctx.fillRect(px, py, pw, ph)

        // Top highlight
        ctx.fillStyle = platHighlight
        ctx.fillRect(px, py, pw, 4)

        // Brick lines
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)'
        ctx.lineWidth = 1
        const brickW = 20 * scale
        for (let bx = px + brickW; bx < px + pw; bx += brickW) {
          ctx.beginPath()
          ctx.moveTo(bx, py)
          ctx.lineTo(bx, py + ph)
          ctx.stroke()
        }
        ctx.beginPath()
        ctx.moveTo(px, py + ph / 2)
        ctx.lineTo(px + pw, py + ph / 2)
        ctx.stroke()

        // Border glow
        ctx.strokeStyle = platBorder
        ctx.lineWidth = 2
        ctx.shadowColor = platBorder
        ctx.shadowBlur = p.type === 'moving' ? 8 : 4
        ctx.strokeRect(px, py, pw, ph)
        ctx.shadowBlur = 0

        // Moving platform indicator
        if (p.type === 'moving') {
          ctx.fillStyle = 'rgba(0, 255, 136, 0.08)'
          ctx.fillRect(px, py, pw, ph)
          // Arrow indicators
          ctx.fillStyle = '#00ff88'
          ctx.font = '10px monospace'
          ctx.textAlign = 'center'
          ctx.fillText('\u2194', px + pw / 2, py + ph / 2 + 4)
        }
      })

      // --- Enemies (sprite-based) ---
      enemies.forEach((e) => {
        const ex = toScreenX(e.x)
        const ey = toScreenY(e.y)
        if (ex < -50 || ex > w + 50) return

        drawEnemySprite(ctx, ex, ey, 24, e.type ?? '')

        // Health bar
        const barW = 24
        const hp = e.health ?? 1
        const maxHp = Math.max(hp, 3)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
        ctx.fillRect(ex - barW / 2, ey - 24, barW, 4)
        ctx.fillStyle = hp > 2 ? '#00ff00' : hp > 1 ? '#ffff00' : '#ff0055'
        ctx.fillRect(ex - barW / 2, ey - 24, barW * (hp / maxHp), 4)

        // Name label
        ctx.fillStyle = '#ff6688'
        ctx.font = '8px monospace'
        ctx.textAlign = 'center'
        ctx.fillText((e.type ?? '').toUpperCase(), ex, ey - 28)
      })

      // --- Hazards (animated) ---
      hazards.forEach((hz) => {
        const hx = toScreenX(hz.x)
        const hy = toScreenY(hz.y)
        if (hx < -50 || hx > w + 50) return

        const hType = hz.type ?? 'spikes'
        if (hType === 'fire' || hType === 'fire_bar' || hType === 'lava') {
          // Animated fire/lava
          ctx.shadowColor = '#ff4400'
          ctx.shadowBlur = 12
          for (let f = 0; f < 5; f++) {
            const fx = hx - 12 + f * 6
            const fh = 10 + Math.sin(time * 5 + f * 1.5) * 6
            const fireGrad = ctx.createLinearGradient(fx, hy, fx, hy - fh)
            fireGrad.addColorStop(0, '#ff6600')
            fireGrad.addColorStop(0.5, '#ff3300')
            fireGrad.addColorStop(1, 'rgba(255, 200, 0, 0)')
            ctx.fillStyle = fireGrad
            ctx.beginPath()
            ctx.moveTo(fx - 3, hy)
            ctx.quadraticCurveTo(fx, hy - fh, fx + 3, hy)
            ctx.fill()
          }
          ctx.shadowBlur = 0
        } else {
          // Spikes
          ctx.fillStyle = '#888'
          ctx.strokeStyle = '#ccc'
          ctx.lineWidth = 1
          for (let s = -15; s <= 15; s += 10) {
            ctx.beginPath()
            ctx.moveTo(hx + s - 5, hy)
            ctx.lineTo(hx + s, hy - 14)
            ctx.lineTo(hx + s + 5, hy)
            ctx.closePath()
            ctx.fill()
            ctx.stroke()
          }
          // Danger glow
          ctx.shadowColor = '#ff8800'
          ctx.shadowBlur = 4
          ctx.strokeStyle = '#ff8800'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(hx - 20, hy)
          ctx.lineTo(hx + 20, hy)
          ctx.stroke()
          ctx.shadowBlur = 0
        }

        // Hazard type label
        ctx.fillStyle = '#ff8800'
        ctx.font = '7px monospace'
        ctx.textAlign = 'center'
        ctx.fillText((hz.type ?? '').toUpperCase(), hx, hy + 12)
      })

      // --- Power-ups (question blocks) ---
      powerups.forEach((pu) => {
        const px2 = toScreenX(pu.x)
        const py2 = toScreenY(pu.y)
        if (px2 < -50 || px2 > w + 50) return
        drawQuestionBlock(ctx, px2, py2, 20, time)

        // Power-up type label
        ctx.fillStyle = '#ffd700'
        ctx.font = '7px monospace'
        ctx.textAlign = 'center'
        ctx.fillText((pu.type ?? '').toUpperCase(), px2, py2 + 8)
      })

      // --- Collectibles (spinning coins) ---
      collectibles.forEach((c) => {
        const cx = toScreenX(c.x)
        const cy = toScreenY(c.y) - 8
        if (cx < -50 || cx > w + 50) return
        drawCoin(ctx, cx, cy, 7, time + cx * 0.01)
      })
    })

    // --- Boss (detailed sprite) ---
    if (level.boss?.enabled) {
      const bx = toScreenX(level.boss.x ?? 2300)
      const by = toScreenY(level.boss.y ?? 200)
      if (bx > -100 && bx < w + 100) {
        const bSize = 40
        // Boss body
        ctx.fillStyle = '#228b22'
        ctx.shadowColor = '#ff0055'
        ctx.shadowBlur = 25
        // Shell
        ctx.beginPath()
        ctx.ellipse(bx, by - bSize * 0.5, bSize * 0.8, bSize * 0.6, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#ff0055'
        ctx.lineWidth = 3
        ctx.stroke()
        ctx.shadowBlur = 0

        // Shell pattern
        ctx.strokeStyle = '#1a6b1a'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(bx - bSize * 0.6, by - bSize * 0.5)
        ctx.lineTo(bx + bSize * 0.6, by - bSize * 0.5)
        ctx.stroke()

        // Head
        ctx.fillStyle = '#8b6914'
        ctx.beginPath()
        ctx.ellipse(bx, by - bSize, bSize * 0.4, bSize * 0.35, 0, 0, Math.PI * 2)
        ctx.fill()

        // Eyes (glowing red)
        ctx.fillStyle = '#ff0000'
        ctx.shadowColor = '#ff0000'
        ctx.shadowBlur = 8
        ctx.beginPath()
        ctx.arc(bx - 8, by - bSize - 3, 5, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.arc(bx + 8, by - bSize - 3, 5, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0

        // Pupils
        ctx.fillStyle = '#000'
        ctx.beginPath()
        ctx.arc(bx - 7, by - bSize - 3, 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.arc(bx + 9, by - bSize - 3, 2, 0, Math.PI * 2)
        ctx.fill()

        // Horns
        ctx.fillStyle = '#ffd700'
        ctx.beginPath()
        ctx.moveTo(bx - 18, by - bSize + 2)
        ctx.lineTo(bx - 22, by - bSize - 16)
        ctx.lineTo(bx - 10, by - bSize - 6)
        ctx.closePath()
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(bx + 18, by - bSize + 2)
        ctx.lineTo(bx + 22, by - bSize - 16)
        ctx.lineTo(bx + 10, by - bSize - 6)
        ctx.closePath()
        ctx.fill()

        // Boss name with glow
        ctx.fillStyle = '#ff0055'
        ctx.shadowColor = '#ff0055'
        ctx.shadowBlur = 10
        ctx.font = 'bold 11px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(level.boss.name ?? 'BOSS', bx, by - bSize - 22)
        ctx.shadowBlur = 0

        // Boss HP bar
        const bHp = level.boss.health ?? 10
        const bBarW = 60
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
        ctx.fillRect(bx - bBarW / 2, by + 10, bBarW, 6)
        ctx.fillStyle = '#ff0055'
        ctx.fillRect(bx - bBarW / 2, by + 10, bBarW * (bHp / 10), 6)
        ctx.strokeStyle = '#ff3366'
        ctx.lineWidth = 1
        ctx.strokeRect(bx - bBarW / 2, by + 10, bBarW, 6)
      }
    }

    // --- Mario sprite ---
    const mx = marioXRef.current * scale - cam
    const my = marioYRef.current
    drawMarioSprite(ctx, mx, my, 32, marioFacingRef.current, frameCountRef.current)

    // Mario glow effect
    ctx.shadowColor = '#ff00ff'
    ctx.shadowBlur = 12
    ctx.strokeStyle = 'rgba(255, 0, 255, 0.3)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(mx, my - 16, 18, 0, Math.PI * 2)
    ctx.stroke()
    ctx.shadowBlur = 0

    // --- HUD overlay ---
    // Level name
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    ctx.fillRect(4, 4, 200, 22)
    ctx.fillStyle = '#00ffff'
    ctx.shadowColor = '#00ffff'
    ctx.shadowBlur = 6
    ctx.font = 'bold 13px monospace'
    ctx.textAlign = 'left'
    ctx.fillText(level.level_name ?? 'LEVEL', 10, 20)
    ctx.shadowBlur = 0

    // Difficulty badge
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    ctx.fillRect(w - 120, 4, 116, 22)
    ctx.fillStyle = '#ff00ff'
    ctx.font = 'bold 11px monospace'
    ctx.textAlign = 'right'
    ctx.fillText(`${level.difficulty ?? '?'} (${level.difficulty_score ?? 0}/10)`, w - 8, 19)

  }, [level])

  useEffect(() => {
    if (!isPlaying || !level || actions.length === 0) {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = 0
      }
      return
    }

    completedRef.current = false
    lastTimeRef.current = performance.now()
    accumulatorRef.current = 0

    // Slower tick duration for more realistic movement
    const tickDuration = 250 / speed

    const animate = (time: number) => {
      if (!isPlayingRef.current || completedRef.current) return

      const delta = time - lastTimeRef.current
      lastTimeRef.current = time
      accumulatorRef.current += delta
      globalTimeRef.current = time * 0.001

      if (accumulatorRef.current >= tickDuration) {
        accumulatorRef.current -= tickDuration
        frameCountRef.current++

        const idx = actionIndexRef.current
        if (idx < actions.length) {
          const action = actions[idx]
          if (action) {
            const tx = action.target_x ?? marioXRef.current + 20
            const ty = action.target_y ?? marioYRef.current

            // Track facing direction
            if (action.direction === 'left' || tx < marioXRef.current) {
              marioFacingRef.current = 'left'
            } else if (action.direction === 'right' || tx > marioXRef.current) {
              marioFacingRef.current = 'right'
            }

            // Smoother interpolation (slower)
            marioXRef.current += (tx - marioXRef.current) * 0.12
            const canvas = canvasRef.current
            if (canvas) {
              const canvasH = canvas.height
              const canvasY = 30 + (ty / 500) * (canvasH - 70)
              marioYRef.current += (canvasY - marioYRef.current) * 0.12

              const canvasW = canvas.width
              const scale = Math.max(canvasW / 1200, 0.3)
              const screenX = marioXRef.current * scale - cameraXRef.current
              if (screenX > canvasW * 0.55) {
                cameraXRef.current += (screenX - canvasW * 0.55) * 0.08
              }
            }
          }
          setCurrentActionIndex(idx + 1)
        } else {
          completedRef.current = true
          onComplete()
          return
        }
      }

      drawLevel()
      animFrameRef.current = requestAnimationFrame(animate)
    }

    animFrameRef.current = requestAnimationFrame(animate)

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [isPlaying, level, actions, speed, drawLevel, onComplete, setCurrentActionIndex])

  useEffect(() => {
    if (!isPlaying && level) {
      drawLevel()
    }
  }, [isPlaying, level, drawLevel])

  useEffect(() => {
    marioXRef.current = 30
    marioYRef.current = 420
    cameraXRef.current = 0
    marioFacingRef.current = 'right'
    frameCountRef.current = 0
  }, [level])

  // Handle canvas resize
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const resizeObserver = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect()
      canvas.width = Math.floor(rect.width)
      canvas.height = 500
      if (level) drawLevel()
    })
    resizeObserver.observe(canvas)
    return () => resizeObserver.disconnect()
  }, [level, drawLevel])

  return (
    <canvas
      ref={canvasRef}
      width={900}
      height={500}
      className="w-full rounded-lg border-2 border-primary/30"
      style={{ imageRendering: 'pixelated', background: '#0a0618', height: '500px', boxShadow: '0 0 30px rgba(0, 255, 255, 0.1), inset 0 0 60px rgba(0, 0, 0, 0.5)' }}
    />
  )
}

// --- Mini Bar Chart ---
function MiniBarChart({ data, maxVal, label, color }: { data: number[]; maxVal: number; label: string; color: string }) {
  return (
    <div className="space-y-1">
      <span className="text-xs font-mono text-muted-foreground tracking-wide">{label}</span>
      <div className="flex items-end gap-1 h-16">
        {data.map((v, i) => (
          <div
            key={i}
            className="flex-1 rounded-t-sm transition-all duration-300"
            style={{
              height: `${Math.max(4, (v / (maxVal || 1)) * 100)}%`,
              backgroundColor: color,
              opacity: 0.5 + (v / (maxVal || 1)) * 0.5,
              boxShadow: `0 0 6px ${color}40`,
            }}
          />
        ))}
      </div>
    </div>
  )
}

// --- Main Page ---
export default function Page() {
  const [activeTab, setActiveTab] = useState('setup')
  const [showSample, setShowSample] = useState(false)

  // Game Setup state
  const [selectedTheme, setSelectedTheme] = useState(0)
  const [difficulty, setDifficulty] = useState(1)
  const [enabledElements, setEnabledElements] = useState<Record<string, boolean>>({
    enemies: true,
    hazards: true,
    powerups: true,
    collectibles: true,
    boss: true,
    terrain: true,
  })

  // Level state
  const [levelBlueprint, setLevelBlueprint] = useState<LevelBlueprint | null>(null)
  const [generatingLevel, setGeneratingLevel] = useState(false)
  const [levelError, setLevelError] = useState<string | null>(null)

  // Actions state
  const [marioActions, setMarioActions] = useState<MarioActions | null>(null)
  const [simulatingActions, setSimulatingActions] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const [currentActionIndex, setCurrentActionIndex] = useState(0)
  const [showCompletionModal, setShowCompletionModal] = useState(false)

  // History
  const [sessionHistory, setSessionHistory] = useState<SessionRecord[]>([])

  // Active agent
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)

  // Agent activity monitoring
  const agentActivity = useLyzrAgentEvents(sessionId ?? '')
  const [showActivityPanel, setShowActivityPanel] = useState(false)

  // Derived display data
  const displayLevel = showSample ? SAMPLE_LEVEL : levelBlueprint
  const displayActions = showSample ? SAMPLE_ACTIONS : marioActions
  const displayHistory = showSample ? SAMPLE_HISTORY : sessionHistory

  const toggleElement = (id: string) => {
    setEnabledElements(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const randomizeAll = () => {
    setSelectedTheme(Math.floor(Math.random() * THEMES.length))
    setDifficulty(Math.floor(Math.random() * 5))
    const newElements: Record<string, boolean> = {}
    ELEMENTS.forEach(el => {
      newElements[el.id] = Math.random() > 0.3
    })
    setEnabledElements(newElements)
  }

  const generateLevel = async () => {
    setGeneratingLevel(true)
    setLevelError(null)
    setActiveAgentId(LEVEL_GENERATOR_ID)

    const themeName = THEMES[selectedTheme]?.name ?? 'Classic Platformer'
    const diffLabel = DIFFICULTY_LABELS[difficulty] ?? 'Medium'
    const enabled = Object.entries(enabledElements)
      .filter(([, v]) => v)
      .map(([k]) => k)
      .join(', ')
    const hasBoss = enabledElements.boss ? 'Yes' : 'No'

    const message = `Generate a Mario-style platformer level with the following parameters:
- Theme: ${themeName}
- Difficulty: ${diffLabel}
- Elements enabled: ${enabled}
- Include boss fight: ${hasBoss}
Please generate a complete level blueprint.`

    try {
      const result = await callAIAgent(message, LEVEL_GENERATOR_ID)
      if (result?.session_id) setSessionId(result.session_id)

      if (result?.success) {
        const data = result?.response?.result
        if (data && typeof data === 'object') {
          setLevelBlueprint(data as LevelBlueprint)
          setMarioActions(null)
          setCurrentActionIndex(0)
          setActiveTab('arena')
        } else {
          setLevelError('Received empty level data from agent. Please try again.')
        }
      } else {
        setLevelError(result?.error ?? 'Failed to generate level. Please try again.')
      }
    } catch {
      setLevelError('Network error generating level. Please try again.')
    } finally {
      setGeneratingLevel(false)
      setActiveAgentId(null)
    }
  }

  const startSimulation = async () => {
    const lvl = displayLevel
    if (!lvl) return

    setSimulatingActions(true)
    setActionError(null)
    setActiveAgentId(MARIO_CONTROLLER_ID)
    setCurrentActionIndex(0)
    setIsPlaying(false)

    const message = `Analyze and navigate through this Mario level. Here is the level blueprint:
${JSON.stringify(lvl)}

Generate a sequence of actions to navigate Mario through this level, defeating enemies, collecting power-ups, and reaching the end.`

    try {
      const result = await callAIAgent(message, MARIO_CONTROLLER_ID)
      if (result?.session_id) setSessionId(result.session_id)

      if (result?.success) {
        const data = result?.response?.result
        if (data && typeof data === 'object') {
          setMarioActions(data as MarioActions)
          setIsPlaying(true)
        } else {
          setActionError('Received empty action data from agent. Please try again.')
        }
      } else {
        setActionError(result?.error ?? 'Failed to generate actions. Please try again.')
      }
    } catch {
      setActionError('Network error during simulation. Please try again.')
    } finally {
      setSimulatingActions(false)
      setActiveAgentId(null)
    }
  }

  const handleSimulationComplete = useCallback(() => {
    setIsPlaying(false)
    setShowCompletionModal(true)
  }, [])

  // Save to history when completion modal opens
  useEffect(() => {
    if (!showCompletionModal) return
    const outcome = displayActions?.predicted_outcome
    const lvl = displayLevel
    if (outcome && lvl) {
      const record: SessionRecord = {
        id: Date.now(),
        theme: lvl.theme ?? 'Unknown',
        difficulty: lvl.difficulty ?? 'Unknown',
        score: outcome.estimated_score ?? 0,
        completion: outcome.estimated_completion_percent ?? 0,
        enemiesDefeated: outcome.enemies_defeated ?? 0,
        coinsCollected: outcome.coins_collected ?? 0,
        livesRemaining: outcome.lives_remaining ?? 0,
        successProb: outcome.success_probability ?? 0,
        timestamp: new Date().toISOString(),
        levelName: lvl.level_name ?? 'Unknown Level',
      }
      setSessionHistory(prev => [...prev, record])
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCompletionModal])

  const resetSimulation = () => {
    setCurrentActionIndex(0)
    setIsPlaying(false)
    setShowCompletionModal(false)
  }

  const currentAction = (() => {
    const acts = Array.isArray(displayActions?.actions) ? displayActions.actions : []
    if (currentActionIndex > 0 && currentActionIndex <= acts.length) {
      return acts[currentActionIndex - 1]
    }
    return null
  })()

  const totalRuns = displayHistory.length
  const avgCompletion = totalRuns > 0 ? Math.round(displayHistory.reduce((s, r) => s + (r.completion ?? 0), 0) / totalRuns) : 0
  const bestScore = totalRuns > 0 ? Math.max(...displayHistory.map(r => r.score ?? 0)) : 0
  const totalEnemies = displayHistory.reduce((s, r) => s + (r.enemiesDefeated ?? 0), 0)
  const levelsCleared = displayHistory.filter(r => (r.completion ?? 0) >= 100).length

  return (
    <div className="min-h-screen bg-background text-foreground font-sans" style={{ background: 'linear-gradient(135deg, hsl(260 35% 8%) 0%, hsl(280 30% 10%) 50%, hsl(240 25% 8%) 100%)' }}>
      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-[12px] bg-card/60 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-primary/20 border border-primary/40 flex items-center justify-center" style={{ boxShadow: '0 0 12px rgba(0,255,255,0.2)' }}>
              <RiGamepadLine className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wide text-foreground font-sans">AI MARIO ARENA</h1>
              <p className="text-[10px] font-mono tracking-widest text-muted-foreground uppercase">AI-Powered Game Simulation</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={() => setShowActivityPanel(!showActivityPanel)} className="text-xs font-mono border-border/50 bg-card/40">
              <HiLightningBolt className="w-3 h-3 mr-1" />
              Activity
              {agentActivity.isProcessing && <span className="ml-1 w-2 h-2 rounded-full bg-primary animate-pulse inline-block" />}
            </Button>

            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs font-mono text-muted-foreground">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-4">
        {showActivityPanel && (
          <div className="mb-4">
            <AgentActivityPanel {...agentActivity} className="border border-border/50 rounded bg-card/60 backdrop-blur-[12px]" />
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="bg-card/60 border border-border/50 backdrop-blur-[12px] p-1">
            <TabsTrigger value="setup" className="font-mono text-xs tracking-wide data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
              <FiSettings className="w-3 h-3 mr-1.5" />
              GAME SETUP
            </TabsTrigger>
            <TabsTrigger value="arena" className="font-mono text-xs tracking-wide data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
              <RiGamepadLine className="w-3 h-3 mr-1.5" />
              GAME ARENA
            </TabsTrigger>
            <TabsTrigger value="stats" className="font-mono text-xs tracking-wide data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
              <FiBarChart2 className="w-3 h-3 mr-1.5" />
              STATS
            </TabsTrigger>
          </TabsList>

          {/* ============ SCREEN 1: GAME SETUP ============ */}
          <TabsContent value="setup" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 space-y-4">
                {/* Theme Selector */}
                <Card className="bg-card/60 border-border/50 backdrop-blur-[12px]">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-mono tracking-wide text-foreground flex items-center gap-2">
                      <FiTarget className="w-4 h-4 text-primary" />
                      THEME SELECT
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {THEMES.map((theme, i) => (
                        <button
                          key={theme.id}
                          onClick={() => setSelectedTheme(i)}
                          className={`p-3 rounded border text-left transition-all duration-200 ${selectedTheme === i ? 'border-primary bg-primary/10' : 'border-border/40 bg-card/40 hover:border-primary/40 hover:bg-card/60'}`}
                          style={selectedTheme === i ? { boxShadow: '0 0 15px rgba(0,255,255,0.15)' } : undefined}
                        >
                          <ThemeIcon id={theme.icon} className={`w-6 h-6 mb-2 ${selectedTheme === i ? 'text-primary' : 'text-muted-foreground'}`} />
                          <div className="text-xs font-mono font-bold tracking-wide text-foreground">{theme.name}</div>
                          <div className="text-[10px] text-muted-foreground mt-0.5 leading-relaxed">{theme.desc}</div>
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Difficulty Slider */}
                <Card className="bg-card/60 border-border/50 backdrop-blur-[12px]">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-mono tracking-wide text-foreground flex items-center gap-2">
                      <FiZap className="w-4 h-4" style={{ color: '#ffff00' }} />
                      DIFFICULTY
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-muted-foreground">Level</span>
                      <Badge variant="outline" className="font-mono text-xs border-primary/50 text-primary">
                        {DIFFICULTY_LABELS[difficulty] ?? 'Medium'}
                      </Badge>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={4}
                      value={difficulty}
                      onChange={(e) => setDifficulty(Number(e.target.value))}
                      className="w-full h-2 rounded-full appearance-none cursor-pointer"
                      style={{ background: `linear-gradient(to right, #00ffff ${(difficulty / 4) * 100}%, #1a1040 ${(difficulty / 4) * 100}%)`, accentColor: '#00ffff' }}
                    />
                    <div className="flex justify-between text-[9px] font-mono text-muted-foreground tracking-wider">
                      {DIFFICULTY_LABELS.map(l => <span key={l}>{l}</span>)}
                    </div>
                  </CardContent>
                </Card>

                {/* Element Toggles */}
                <Card className="bg-card/60 border-border/50 backdrop-blur-[12px]">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-mono tracking-wide text-foreground flex items-center gap-2">
                      <FiShield className="w-4 h-4" style={{ color: '#ff00ff' }} />
                      LEVEL ELEMENTS
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {ELEMENTS.map(el => (
                        <div key={el.id} className={`flex items-center justify-between p-2.5 rounded border transition-all ${enabledElements[el.id] ? 'border-primary/40 bg-primary/5' : 'border-border/30 bg-card/30'}`}>
                          <div className="flex items-center gap-2">
                            <ThemeIcon id={el.icon} className={`w-4 h-4 ${enabledElements[el.id] ? 'text-primary' : 'text-muted-foreground'}`} />
                            <span className="text-xs font-mono tracking-wide">{el.label}</span>
                          </div>
                          <Switch checked={enabledElements[el.id] ?? false} onCheckedChange={() => toggleElement(el.id)} />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column: Preview & Actions */}
              <div className="space-y-4">
                <Card className="bg-card/60 border-border/50 backdrop-blur-[12px]">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-mono tracking-wide text-foreground flex items-center gap-2">
                      <FiStar className="w-4 h-4" style={{ color: '#ffff00' }} />
                      LEVEL PREVIEW
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {displayLevel ? (
                      <div className="space-y-3">
                        <div className="text-center">
                          <h3 className="text-base font-bold font-mono text-foreground tracking-wide">{displayLevel.level_name ?? 'Unnamed Level'}</h3>
                          <div className="flex items-center justify-center gap-2 mt-1">
                            <Badge variant="outline" className="text-[10px] font-mono">{displayLevel.theme ?? 'Unknown'}</Badge>
                            <Badge variant="secondary" className="text-[10px] font-mono">{displayLevel.difficulty ?? 'Unknown'}</Badge>
                          </div>
                        </div>
                        <Separator className="bg-border/30" />
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="p-2 rounded bg-card/60 border border-border/30">
                            <div className="text-lg font-bold font-mono text-destructive">{displayLevel.summary?.total_enemies ?? 0}</div>
                            <div className="text-[9px] font-mono text-muted-foreground tracking-wider">ENEMIES</div>
                          </div>
                          <div className="p-2 rounded bg-card/60 border border-border/30">
                            <div className="text-lg font-bold font-mono" style={{ color: '#ff8800' }}>{displayLevel.summary?.total_hazards ?? 0}</div>
                            <div className="text-[9px] font-mono text-muted-foreground tracking-wider">HAZARDS</div>
                          </div>
                          <div className="p-2 rounded bg-card/60 border border-border/30">
                            <div className="text-lg font-bold font-mono" style={{ color: '#ffff00' }}>{displayLevel.summary?.total_powerups ?? 0}</div>
                            <div className="text-[9px] font-mono text-muted-foreground tracking-wider">POWER-UPS</div>
                          </div>
                          <div className="p-2 rounded bg-card/60 border border-border/30">
                            <div className="text-lg font-bold font-mono" style={{ color: '#00ff00' }}>{displayLevel.summary?.total_collectibles ?? 0}</div>
                            <div className="text-[9px] font-mono text-muted-foreground tracking-wider">COLLECTIBLES</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between p-2 rounded bg-card/60 border border-border/30">
                          <span className="text-[10px] font-mono text-muted-foreground">DIFFICULTY SCORE</span>
                          <div className="flex items-center gap-2">
                            <Progress value={(displayLevel.difficulty_score ?? 0) * 10} className="w-16 h-2" />
                            <span className="text-xs font-mono font-bold text-primary">{displayLevel.difficulty_score ?? 0}/10</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between p-2 rounded bg-card/60 border border-border/30">
                          <span className="text-[10px] font-mono text-muted-foreground">EST. TIME</span>
                          <span className="text-xs font-mono font-bold text-foreground">{displayLevel.summary?.estimated_completion_time ?? 0}s</span>
                        </div>
                        <div className="flex items-center justify-between p-2 rounded bg-card/60 border border-border/30">
                          <span className="text-[10px] font-mono text-muted-foreground">TOTAL LENGTH</span>
                          <span className="text-xs font-mono font-bold text-foreground">{displayLevel.total_length ?? 0}px</span>
                        </div>
                        {displayLevel.boss?.enabled && (
                          <div className="p-2 rounded bg-destructive/10 border border-destructive/30">
                            <div className="flex items-center gap-2 mb-1">
                              <GiCrown className="w-4 h-4 text-destructive" />
                              <span className="text-xs font-mono font-bold text-destructive">{displayLevel.boss.name ?? 'BOSS'}</span>
                            </div>
                            <div className="text-[10px] font-mono text-muted-foreground">HP: {displayLevel.boss.health ?? 0} | Type: {displayLevel.boss.type ?? 'unknown'}</div>
                            {Array.isArray(displayLevel.boss?.attacks) && displayLevel.boss.attacks.length > 0 && (
                              <div className="mt-1 space-y-0.5">
                                {displayLevel.boss.attacks.map((atk, i) => (
                                  <div key={i} className="text-[9px] font-mono text-muted-foreground flex justify-between">
                                    <span>{atk.name ?? 'Attack'}</span>
                                    <span className="text-destructive">DMG: {atk.damage ?? 0}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                        {Array.isArray(displayLevel?.segments) && displayLevel.segments.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-muted-foreground tracking-wider">SEGMENTS ({displayLevel.segments.length})</span>
                            {displayLevel.segments.map((seg, idx) => (
                              <div key={seg.segment_id ?? idx} className="flex items-center justify-between text-[9px] font-mono p-1.5 rounded bg-card/40 border border-border/20">
                                <span className="text-foreground capitalize">{seg.type ?? 'segment'}</span>
                                <span className="text-muted-foreground">{(seg.start_x ?? 0)}-{(seg.end_x ?? 0)}px</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <RiGamepadLine className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                        <p className="text-xs font-mono text-muted-foreground">Configure settings and generate a level to see the preview</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <div className="space-y-2">
                  <Button
                    onClick={generateLevel}
                    disabled={generatingLevel}
                    className="w-full font-mono text-xs tracking-wide bg-primary text-primary-foreground hover:bg-primary/90 transition-all"
                    style={{ boxShadow: '0 0 20px rgba(0,255,255,0.2)' }}
                  >
                    {generatingLevel ? (
                      <>
                        <FiRefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        GENERATING...
                      </>
                    ) : (
                      <>
                        <FiZap className="w-4 h-4 mr-2" />
                        GENERATE LEVEL
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={randomizeAll}
                    className="w-full font-mono text-xs tracking-wide border-border/50 hover:bg-card/60"
                    style={{ color: '#ff00ff' }}
                  >
                    <FiRefreshCw className="w-4 h-4 mr-2" />
                    RANDOMIZE ALL
                  </Button>
                </div>

                {generatingLevel && (
                  <Card className="bg-card/60 border-border/50 backdrop-blur-[12px]">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <FiRefreshCw className="w-4 h-4 animate-spin text-primary" />
                        <span className="text-xs font-mono text-primary tracking-wide">GENERATING LEVEL...</span>
                      </div>
                      <Skeleton className="h-5 w-3/4 bg-muted/50" />
                      <Skeleton className="h-4 w-1/2 bg-muted/50" />
                      <div className="grid grid-cols-2 gap-2">
                        <Skeleton className="h-14 bg-muted/50" />
                        <Skeleton className="h-14 bg-muted/50" />
                        <Skeleton className="h-14 bg-muted/50" />
                        <Skeleton className="h-14 bg-muted/50" />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {levelError && (
                  <div className="p-3 rounded border border-destructive/50 bg-destructive/10 text-xs font-mono text-destructive">
                    {levelError}
                    <Button variant="outline" size="sm" onClick={generateLevel} className="ml-3 text-[10px] border-destructive/50 text-destructive">
                      Retry
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* ============ SCREEN 2: GAME ARENA ============ */}
          <TabsContent value="arena" className="space-y-4">
            {displayLevel ? (
              <>
                {/* Action Indicator Bar */}
                <Card className="bg-card/60 border-border/50 backdrop-blur-[12px] border-l-2 border-l-primary/60" style={{ boxShadow: currentAction ? `inset 3px 0 12px -4px ${getActionColor(currentAction.action ?? '')}30` : undefined }}>
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded flex items-center justify-center bg-primary/10 border border-primary/30" style={{ boxShadow: '0 0 8px rgba(255,0,255,0.15)' }}>
                          <GiRunningNinja className="w-4 h-4" style={{ color: '#ff00ff' }} />
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[9px] font-mono text-muted-foreground tracking-widest uppercase">Current Action</span>
                          {currentAction ? (
                            <div className="flex items-center gap-2">
                              <Badge style={{ backgroundColor: getActionColor(currentAction.action ?? ''), color: '#000', boxShadow: `0 0 8px ${getActionColor(currentAction.action ?? '')}40` }} className="text-xs font-mono font-bold">
                                {currentAction.action ?? 'IDLE'}
                              </Badge>
                              <span className="text-xs font-mono text-foreground max-w-[280px] truncate">{currentAction.reason ?? ''}</span>
                              <Badge variant={getRiskBadgeVariant(currentAction.risk_level ?? 'low')} className="text-[9px] font-mono">
                                {(currentAction.risk_level ?? 'low').toUpperCase()}
                              </Badge>
                            </div>
                          ) : (
                            <span className="text-xs font-mono text-muted-foreground/70">Awaiting simulation...</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 px-2 py-1 rounded bg-card/60 border border-border/30">
                        <FiClock className="w-3 h-3 text-primary/70" />
                        <span className="text-[10px] font-mono text-muted-foreground">TICK</span>
                        <span className="text-[10px] font-mono font-bold text-foreground">{currentActionIndex}/{Array.isArray(displayActions?.actions) ? displayActions.actions.length : 0}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Canvas + Controls */}
                <div className="relative">
                  <GameCanvas
                    level={displayLevel}
                    actions={Array.isArray(displayActions?.actions) ? displayActions.actions : []}
                    isPlaying={isPlaying}
                    speed={playbackSpeed}
                    onComplete={handleSimulationComplete}
                    currentActionIndex={currentActionIndex}
                    setCurrentActionIndex={setCurrentActionIndex}
                  />

                  {/* Live Stats Overlay */}
                  <div className="absolute bottom-3 left-3 bg-card/80 backdrop-blur-[12px] border border-border/50 rounded p-2.5 space-y-1 min-w-[160px]">
                    <div className="flex items-center gap-1.5 mb-1.5 pb-1 border-b border-border/30">
                      <FiBarChart2 className="w-3 h-3 text-primary" />
                      <span className="text-[9px] font-mono text-primary tracking-wider font-bold">LIVE STATS</span>
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-mono">
                      <span className="text-muted-foreground">DISTANCE</span>
                      <span className="text-foreground">{currentAction?.target_x ?? 0}px</span>
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-mono">
                      <span className="text-muted-foreground">ENEMIES</span>
                      <span className="text-destructive">{displayActions?.predicted_outcome?.enemies_defeated ?? 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-mono">
                      <span className="text-muted-foreground">POWER-UPS</span>
                      <span style={{ color: '#ffff00' }}>{displayActions?.predicted_outcome?.powerups_collected ?? 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-mono">
                      <span className="text-muted-foreground">LIVES</span>
                      <span className="text-primary">{displayActions?.predicted_outcome?.lives_remaining ?? 3}</span>
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-mono">
                      <span className="text-muted-foreground">SCORE</span>
                      <span className="text-foreground font-bold">{displayActions?.predicted_outcome?.estimated_score ?? 0}</span>
                    </div>
                  </div>
                </div>

                {/* Playback Controls */}
                <Card className="bg-card/60 border-border/50 backdrop-blur-[12px]">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center gap-2">
                        {!displayActions && !simulatingActions ? (
                          <Button onClick={startSimulation} disabled={simulatingActions} className="font-mono text-xs bg-primary text-primary-foreground hover:bg-primary/90" style={{ boxShadow: '0 0 15px rgba(0,255,255,0.2)' }}>
                            <FiPlay className="w-4 h-4 mr-2" />
                            START SIMULATION
                          </Button>
                        ) : (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setIsPlaying(!isPlaying)}
                              disabled={!displayActions}
                              className="font-mono text-xs border-primary/50 text-primary"
                            >
                              {isPlaying ? <FiPause className="w-4 h-4" /> : <FiPlay className="w-4 h-4" />}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={resetSimulation}
                              className="font-mono text-xs border-border/50"
                            >
                              <FiRefreshCw className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </div>

                      {displayActions && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono text-muted-foreground">SPEED:</span>
                          {[0.5, 1, 2].map(s => (
                            <Button
                              key={s}
                              variant={playbackSpeed === s ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setPlaybackSpeed(s)}
                              className={`font-mono text-[10px] px-2 h-7 ${playbackSpeed === s ? 'bg-primary text-primary-foreground' : 'border-border/50'}`}
                            >
                              {s}x
                            </Button>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2 min-w-[160px]">
                        <Progress value={Array.isArray(displayActions?.actions) && displayActions.actions.length > 0 ? (currentActionIndex / displayActions.actions.length) * 100 : 0} className="h-2 flex-1" />
                        <span className="text-[10px] font-mono text-muted-foreground">{Array.isArray(displayActions?.actions) && displayActions.actions.length > 0 ? Math.round((currentActionIndex / displayActions.actions.length) * 100) : 0}%</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {actionError && (
                  <div className="p-3 rounded border border-destructive/50 bg-destructive/10 text-xs font-mono text-destructive">
                    {actionError}
                    <Button variant="outline" size="sm" onClick={startSimulation} className="ml-3 text-[10px] border-destructive/50 text-destructive">
                      Retry
                    </Button>
                  </div>
                )}

                {simulatingActions && (
                  <Card className="bg-card/60 border-border/50 backdrop-blur-[12px]">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <FiRefreshCw className="w-4 h-4 animate-spin text-primary" />
                        <span className="text-xs font-mono text-primary tracking-wide">COMPUTING AI STRATEGY...</span>
                      </div>
                      <Skeleton className="h-4 w-full bg-muted/50" />
                      <Skeleton className="h-4 w-3/4 bg-muted/50" />
                      <Skeleton className="h-4 w-1/2 bg-muted/50" />
                    </CardContent>
                  </Card>
                )}

                {/* Strategy & Action Log */}
                {displayActions && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Strategy */}
                    <Card className="bg-card/60 border-border/50 backdrop-blur-[12px]">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-mono tracking-wide text-foreground flex items-center gap-2">
                          <GiCrossedSwords className="w-4 h-4" style={{ color: '#ff00ff' }} />
                          STRATEGY
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <p className="text-xs font-mono text-muted-foreground leading-relaxed">{displayActions.strategy ?? 'No strategy defined'}</p>

                        {Array.isArray(displayActions?.power_up_usage) && displayActions.power_up_usage.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-muted-foreground tracking-wider">POWER-UP PLAN</span>
                            {displayActions.power_up_usage.map((pu, i) => (
                              <div key={i} className="flex items-center gap-2 p-1.5 rounded bg-card/40 border border-border/20">
                                <GiMushroom className="w-3 h-3" style={{ color: '#ffff00' }} />
                                <span className="text-[10px] font-mono text-foreground flex-1">{pu.power_up ?? 'unknown'} - {pu.reason ?? ''}</span>
                                <span className="text-[9px] font-mono text-muted-foreground">T:{pu.tick ?? 0}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {displayActions.boss_strategy?.approach && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-muted-foreground tracking-wider">BOSS STRATEGY</span>
                            <p className="text-[10px] font-mono text-muted-foreground leading-relaxed">{displayActions.boss_strategy.approach}</p>
                            {Array.isArray(displayActions.boss_strategy?.attack_windows) && displayActions.boss_strategy.attack_windows.length > 0 && (
                              <div className="space-y-1 mt-1">
                                {displayActions.boss_strategy.attack_windows.map((aw, i) => (
                                  <div key={i} className="flex items-center justify-between text-[9px] font-mono p-1.5 rounded bg-destructive/5 border border-destructive/20">
                                    <span className="text-destructive">After: {aw.after_attack ?? '?'}</span>
                                    <span className="text-foreground">{aw.action ?? '?'}</span>
                                    <span className="text-muted-foreground">{aw.timing ?? '?'}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {displayActions.predicted_outcome && (
                          <div className="space-y-2 mt-2">
                            <span className="text-[10px] font-mono text-muted-foreground tracking-wider">PREDICTED OUTCOME</span>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="p-2 rounded bg-card/40 border border-border/20 text-center">
                                <div className="text-lg font-bold font-mono text-primary">{Math.round((displayActions.predicted_outcome.success_probability ?? 0) * 100)}%</div>
                                <div className="text-[8px] font-mono text-muted-foreground tracking-wider">SUCCESS</div>
                              </div>
                              <div className="p-2 rounded bg-card/40 border border-border/20 text-center">
                                <div className="text-lg font-bold font-mono" style={{ color: '#ffff00' }}>{displayActions.predicted_outcome.estimated_score ?? 0}</div>
                                <div className="text-[8px] font-mono text-muted-foreground tracking-wider">SCORE</div>
                              </div>
                              <div className="p-2 rounded bg-card/40 border border-border/20 text-center">
                                <div className="text-lg font-bold font-mono text-foreground">{displayActions.predicted_outcome.estimated_completion_percent ?? 0}%</div>
                                <div className="text-[8px] font-mono text-muted-foreground tracking-wider">COMPLETION</div>
                              </div>
                              <div className="p-2 rounded bg-card/40 border border-border/20 text-center">
                                <div className="text-lg font-bold font-mono text-primary">{displayActions.predicted_outcome.lives_remaining ?? 0}</div>
                                <div className="text-[8px] font-mono text-muted-foreground tracking-wider">LIVES LEFT</div>
                              </div>
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              <div className="p-1.5 rounded bg-card/40 border border-border/20 text-center">
                                <div className="text-sm font-bold font-mono text-destructive">{displayActions.predicted_outcome.enemies_defeated ?? 0}</div>
                                <div className="text-[7px] font-mono text-muted-foreground tracking-wider">ENEMIES</div>
                              </div>
                              <div className="p-1.5 rounded bg-card/40 border border-border/20 text-center">
                                <div className="text-sm font-bold font-mono" style={{ color: '#ff00ff' }}>{displayActions.predicted_outcome.powerups_collected ?? 0}</div>
                                <div className="text-[7px] font-mono text-muted-foreground tracking-wider">POWERUPS</div>
                              </div>
                              <div className="p-1.5 rounded bg-card/40 border border-border/20 text-center">
                                <div className="text-sm font-bold font-mono" style={{ color: '#00ff00' }}>{displayActions.predicted_outcome.coins_collected ?? 0}</div>
                                <div className="text-[7px] font-mono text-muted-foreground tracking-wider">COINS</div>
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Action Log */}
                    <Card className="bg-card/60 border-border/50 backdrop-blur-[12px]">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-mono tracking-wide text-foreground flex items-center gap-2">
                          <FiTarget className="w-4 h-4 text-primary" />
                          ACTION LOG ({Array.isArray(displayActions?.actions) ? displayActions.actions.length : 0} actions)
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ScrollArea className="h-[380px]">
                          <div className="space-y-1 pr-3">
                            {Array.isArray(displayActions?.actions) && displayActions.actions.map((act, i) => (
                              <div
                                key={i}
                                className={`flex items-start gap-2 p-2 rounded border transition-all ${i < currentActionIndex ? 'border-border/20 bg-card/20 opacity-50' : i === currentActionIndex ? 'border-primary/50 bg-primary/5' : 'border-border/10 bg-card/10'}`}
                              >
                                <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: getActionColor(act.action ?? '') }} />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[10px] font-mono text-muted-foreground">T:{act.tick ?? 0}</span>
                                    <Badge style={{ backgroundColor: getActionColor(act.action ?? ''), color: '#000' }} className="text-[9px] font-mono font-bold px-1.5 py-0">
                                      {act.action ?? 'UNKNOWN'}
                                    </Badge>
                                    {act.direction && act.direction !== 'none' && (
                                      <span className="text-[9px] font-mono text-muted-foreground">{act.direction}</span>
                                    )}
                                    <Badge variant={getRiskBadgeVariant(act.risk_level ?? 'low')} className="text-[8px] font-mono px-1 py-0">
                                      {(act.risk_level ?? 'low').toUpperCase()}
                                    </Badge>
                                  </div>
                                  <p className="text-[9px] font-mono text-muted-foreground mt-0.5 truncate">{act.reason ?? ''}</p>
                                  <span className="text-[8px] font-mono text-muted-foreground/50">pos: ({act.target_x ?? 0}, {act.target_y ?? 0})</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </>
            ) : (
              <Card className="bg-card/60 border-border/50 backdrop-blur-[12px]">
                <CardContent className="p-12 text-center">
                  <RiGamepadLine className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
                  <h3 className="text-sm font-mono font-bold text-foreground tracking-wide mb-2">NO LEVEL LOADED</h3>
                  <p className="text-xs font-mono text-muted-foreground mb-4">Generate a level from the Game Setup tab or enable Sample Data to preview.</p>
                  <Button onClick={() => setActiveTab('setup')} variant="outline" className="font-mono text-xs border-primary/50 text-primary">
                    <FiSettings className="w-4 h-4 mr-2" />
                    GO TO SETUP
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ============ SCREEN 3: STATS DASHBOARD ============ */}
          <TabsContent value="stats" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {[
                { label: 'TOTAL RUNS', value: totalRuns, color: '#00ffff', icon: <FiBarChart2 className="w-5 h-5" /> },
                { label: 'AVG COMPLETION', value: `${avgCompletion}%`, color: '#ff00ff', icon: <FiTrendingUp className="w-5 h-5" /> },
                { label: 'BEST SCORE', value: bestScore.toLocaleString(), color: '#ffff00', icon: <GiTrophy className="w-5 h-5" /> },
                { label: 'ENEMIES DEFEATED', value: totalEnemies, color: '#ff0055', icon: <GiDeathSkull className="w-5 h-5" /> },
                { label: 'LEVELS CLEARED', value: levelsCleared, color: '#00ff00', icon: <FiAward className="w-5 h-5" /> },
              ].map((stat, i) => (
                <Card key={i} className="bg-card/60 border-border/50 backdrop-blur-[12px] relative overflow-hidden">
                  <CardContent className="p-4 text-center">
                    <div className="w-8 h-8 rounded mx-auto mb-2 flex items-center justify-center" style={{ color: stat.color, backgroundColor: `${stat.color}15`, boxShadow: `0 0 12px ${stat.color}20` }}>
                      {stat.icon}
                    </div>
                    <div className="text-2xl font-bold font-mono" style={{ color: stat.color, textShadow: `0 0 10px ${stat.color}40` }}>{stat.value}</div>
                    <div className="text-[8px] font-mono text-muted-foreground tracking-widest mt-1">{stat.label}</div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {displayHistory.length > 0 && (
              <Card className="bg-card/60 border-border/50 backdrop-blur-[12px]">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-mono tracking-wide text-foreground flex items-center gap-2">
                    <FiTrendingUp className="w-4 h-4 text-primary" />
                    PERFORMANCE TIMELINE
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <MiniBarChart
                      data={displayHistory.map(r => r.completion ?? 0)}
                      maxVal={100}
                      label="COMPLETION %"
                      color="#00ffff"
                    />
                    <MiniBarChart
                      data={displayHistory.map(r => r.score ?? 0)}
                      maxVal={Math.max(...displayHistory.map(r => r.score ?? 0), 1)}
                      label="SCORE"
                      color="#ff00ff"
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="bg-card/60 border-border/50 backdrop-blur-[12px]">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-mono tracking-wide text-foreground flex items-center gap-2">
                  <FiClock className="w-4 h-4 text-primary" />
                  SESSION HISTORY
                </CardTitle>
              </CardHeader>
              <CardContent>
                {displayHistory.length > 0 ? (
                  <ScrollArea className="h-[320px]">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border/30">
                          <TableHead className="text-[9px] font-mono tracking-wider text-muted-foreground">#</TableHead>
                          <TableHead className="text-[9px] font-mono tracking-wider text-muted-foreground">LEVEL</TableHead>
                          <TableHead className="text-[9px] font-mono tracking-wider text-muted-foreground">THEME</TableHead>
                          <TableHead className="text-[9px] font-mono tracking-wider text-muted-foreground">DIFF</TableHead>
                          <TableHead className="text-[9px] font-mono tracking-wider text-muted-foreground">SCORE</TableHead>
                          <TableHead className="text-[9px] font-mono tracking-wider text-muted-foreground">DONE</TableHead>
                          <TableHead className="text-[9px] font-mono tracking-wider text-muted-foreground">KILLS</TableHead>
                          <TableHead className="text-[9px] font-mono tracking-wider text-muted-foreground">COINS</TableHead>
                          <TableHead className="text-[9px] font-mono tracking-wider text-muted-foreground">LIVES</TableHead>
                          <TableHead className="text-[9px] font-mono tracking-wider text-muted-foreground">WIN%</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {displayHistory.map((rec, idx) => (
                          <TableRow key={rec.id ?? idx} className="border-border/20">
                            <TableCell className="text-[10px] font-mono text-muted-foreground">{idx + 1}</TableCell>
                            <TableCell className="text-[10px] font-mono text-foreground font-bold max-w-[120px] truncate">{rec.levelName ?? 'Unknown'}</TableCell>
                            <TableCell><Badge variant="outline" className="text-[8px] font-mono">{rec.theme ?? ''}</Badge></TableCell>
                            <TableCell><Badge variant="secondary" className="text-[8px] font-mono">{rec.difficulty ?? ''}</Badge></TableCell>
                            <TableCell className="text-[10px] font-mono font-bold" style={{ color: '#ffff00' }}>{(rec.score ?? 0).toLocaleString()}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                <Progress value={rec.completion ?? 0} className="w-10 h-1.5" />
                                <span className="text-[9px] font-mono text-foreground">{rec.completion ?? 0}%</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-[10px] font-mono text-destructive">{rec.enemiesDefeated ?? 0}</TableCell>
                            <TableCell className="text-[10px] font-mono" style={{ color: '#00ff00' }}>{rec.coinsCollected ?? 0}</TableCell>
                            <TableCell className="text-[10px] font-mono text-primary">{rec.livesRemaining ?? 0}</TableCell>
                            <TableCell className="text-[10px] font-mono text-foreground">{Math.round((rec.successProb ?? 0) * 100)}%</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                ) : (
                  <div className="text-center py-8">
                    <FiBarChart2 className="w-10 h-10 text-muted-foreground/20 mx-auto mb-3" />
                    <p className="text-xs font-mono text-muted-foreground">No sessions recorded yet. Complete a simulation to see stats here.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Agent Info Section */}
        <Card className="mt-6 mb-6 bg-card/40 border-border/30 backdrop-blur-[12px]">
          <CardContent className="p-3">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <HiLightningBolt className="w-4 h-4 text-primary" />
                <span className="text-[10px] font-mono text-muted-foreground tracking-wider">POWERED BY AI AGENTS</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${activeAgentId === LEVEL_GENERATOR_ID ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30'}`} style={activeAgentId === LEVEL_GENERATOR_ID ? { boxShadow: '0 0 8px #00ffff' } : undefined} />
                  <span className="text-[10px] font-mono text-muted-foreground">Level Generator (GPT-4.1)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${activeAgentId === MARIO_CONTROLLER_ID ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30'}`} style={activeAgentId === MARIO_CONTROLLER_ID ? { boxShadow: '0 0 8px #00ffff' } : undefined} />
                  <span className="text-[10px] font-mono text-muted-foreground">Mario Controller (Claude Sonnet)</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Completion Modal */}
      <Dialog open={showCompletionModal} onOpenChange={setShowCompletionModal}>
        <DialogContent className="bg-card border-border/50 backdrop-blur-[12px] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center font-mono tracking-wide text-foreground flex items-center justify-center gap-2">
              <GiTrophy className="w-6 h-6" style={{ color: '#ffff00' }} />
              SIMULATION COMPLETE
            </DialogTitle>
            <DialogDescription className="text-center text-xs font-mono text-muted-foreground">
              {displayLevel?.level_name ?? 'Level'} - {displayLevel?.difficulty ?? 'Unknown'} difficulty
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            {displayActions?.predicted_outcome && (
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded bg-card/60 border border-border/30 text-center">
                  <div className="text-2xl font-bold font-mono" style={{ color: '#ffff00', textShadow: '0 0 10px rgba(255,255,0,0.3)' }}>
                    {(displayActions.predicted_outcome.estimated_score ?? 0).toLocaleString()}
                  </div>
                  <div className="text-[9px] font-mono text-muted-foreground tracking-wider mt-1">SCORE</div>
                </div>
                <div className="p-3 rounded bg-card/60 border border-border/30 text-center">
                  <div className="text-2xl font-bold font-mono text-primary" style={{ textShadow: '0 0 10px rgba(0,255,255,0.3)' }}>
                    {displayActions.predicted_outcome.estimated_completion_percent ?? 0}%
                  </div>
                  <div className="text-[9px] font-mono text-muted-foreground tracking-wider mt-1">COMPLETION</div>
                </div>
                <div className="p-3 rounded bg-card/60 border border-border/30 text-center">
                  <div className="text-2xl font-bold font-mono text-destructive">{displayActions.predicted_outcome.enemies_defeated ?? 0}</div>
                  <div className="text-[9px] font-mono text-muted-foreground tracking-wider mt-1">ENEMIES</div>
                </div>
                <div className="p-3 rounded bg-card/60 border border-border/30 text-center">
                  <div className="text-2xl font-bold font-mono" style={{ color: '#00ff00' }}>{displayActions.predicted_outcome.coins_collected ?? 0}</div>
                  <div className="text-[9px] font-mono text-muted-foreground tracking-wider mt-1">COINS</div>
                </div>
                <div className="p-3 rounded bg-card/60 border border-border/30 text-center">
                  <div className="text-2xl font-bold font-mono" style={{ color: '#ff00ff' }}>{displayActions.predicted_outcome.powerups_collected ?? 0}</div>
                  <div className="text-[9px] font-mono text-muted-foreground tracking-wider mt-1">POWER-UPS</div>
                </div>
                <div className="p-3 rounded bg-card/60 border border-border/30 text-center">
                  <div className="text-2xl font-bold font-mono text-primary">{displayActions.predicted_outcome.lives_remaining ?? 0}</div>
                  <div className="text-[9px] font-mono text-muted-foreground tracking-wider mt-1">LIVES LEFT</div>
                </div>
              </div>
            )}
            <div className="text-center">
              <div className="text-xs font-mono text-muted-foreground mb-1">SUCCESS PROBABILITY</div>
              <Progress value={(displayActions?.predicted_outcome?.success_probability ?? 0) * 100} className="h-3" />
              <span className="text-sm font-mono font-bold text-primary mt-1 block">{Math.round((displayActions?.predicted_outcome?.success_probability ?? 0) * 100)}%</span>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => { setShowCompletionModal(false); resetSimulation() }} variant="outline" className="flex-1 font-mono text-xs border-border/50">
                <FiRefreshCw className="w-3 h-3 mr-1.5" />
                REPLAY
              </Button>
              <Button onClick={() => { setShowCompletionModal(false); setActiveTab('setup') }} className="flex-1 font-mono text-xs bg-primary text-primary-foreground">
                <FiZap className="w-3 h-3 mr-1.5" />
                NEW LEVEL
              </Button>
              <Button onClick={() => { setShowCompletionModal(false); setActiveTab('stats') }} variant="outline" className="flex-1 font-mono text-xs border-primary/50 text-primary">
                <FiBarChart2 className="w-3 h-3 mr-1.5" />
                STATS
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
