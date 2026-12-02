'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { ArrowLeft, ArrowRight, BellRing, Check, CircleHelp, Clipboard, Crown, Plus, Shield, Users, X } from 'lucide-react'
import { api } from '@/convex/_generated/api'
import { useConvexAvailability } from '@/app/convex-provider'
import {
  beginGame,
  discardCards,
  drawFromClosed,
  drawFromOpen,
  handScore,
  nextRound,
  scoreRound,
  startRound,
  type Card,
  type Game,
  type Player,
} from '@/lib/least-count'

type Screen = 'setup' | 'handoff' | 'table' | 'round' | 'winner'

const redSuit = (suit: Card['suit']) => suit === '♥' || suit === '♦'

function PlayingCard({ card, back = false, selected = false, onClick, className = '', index = 0, dragOffset = 0, draggable = false, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onKeyDown }: { card?: Card; back?: boolean; selected?: boolean; onClick?: () => void; className?: string; index?: number; dragOffset?: number; draggable?: boolean; onPointerDown?: React.PointerEventHandler<HTMLButtonElement>; onPointerMove?: React.PointerEventHandler<HTMLButtonElement>; onPointerUp?: React.PointerEventHandler<HTMLButtonElement>; onPointerCancel?: React.PointerEventHandler<HTMLButtonElement>; onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement> }) {
  if (back) return <button type="button" aria-label="Hidden card" className={`playing-card card-back ${className}`} onClick={onClick}><span className="back-pattern" /></button>
  if (!card) return null
  const content = <><span className="corner corner-top">{card.rank === 'JOKER' ? 'JK' : card.rank}<small>{card.rank === 'JOKER' ? '' : card.suit}</small></span><span className={`card-center ${card.rank === 'JOKER' ? 'joker-center' : ''}`}>{card.rank === 'JOKER' ? 'JOKER' : card.suit}</span><span className="corner corner-bottom">{card.rank === 'JOKER' ? 'JK' : card.rank}<small>{card.rank === 'JOKER' ? '' : card.suit}</small></span></>
  return onClick ? <button type="button" data-card-id={card.id} aria-label={`${card.rank} of ${card.suit}${draggable ? ', drag to reorder or use left and right arrow keys' : ''}`} aria-pressed={selected} className={`playing-card face-card ${redSuit(card.suit) ? 'red' : 'black'} ${selected ? 'selected' : ''} ${className}`} style={{ '--card-index': index, '--card-layer': Math.round(index) + 1, '--card-x': `${index * 80}px`, '--drag-offset': `${dragOffset}px` } as React.CSSProperties} onClick={onClick} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel} onKeyDown={onKeyDown}>{content}</button> : <div className={`playing-card ${redSuit(card.suit) ? 'red' : 'black'} ${className}`}>{content}</div>
}

function PlayerSetup({ onStart, onMultiplayer }: { onStart: (names: string[]) => void; onMultiplayer?: () => void }) {
  const [names, setNames] = useState(['Player 1', 'Player 2'])
  const [error, setError] = useState('')
  const [showRules, setShowRules] = useState(false)
  const updateName = (index: number, value: string) => setNames((current) => current.map((name, i) => i === index ? value : name))
  return <main className="setup-screen">
    <header className="setup-header"><a className="brand" href="#home"><span className="brand-mark">L<span>♠</span></span><span>LEAST COUNT<small>THE CARD TABLE</small></span></a><span className="setup-local"><Shield size={14} /> LOCAL PASS-AND-PLAY</span></header>
    <section className="setup-content">
      <div className="setup-kicker"><span className="live-dot" /> PRIVATE TABLE · NO SIGN-UP</div>
      <h1>Gather around.<br /><em>Let the cards decide.</em></h1>
      <p className="setup-description">Add your players, pass the device between turns, and play a full round of Least Count together.</p>
      <div className="setup-card">
        <div className="setup-card-heading"><div><span className="eyebrow">NEW GAME</span><h2>Who&apos;s playing?</h2></div><span className="player-count">{names.length} / 8 <Users size={14} /></span></div>
        <div className="player-input-list">{names.map((name, index) => <div className="player-input-row" key={index}><span className={`setup-avatar tone-${index % 4}`}>{name.trim().charAt(0).toUpperCase() || index + 1}</span><label className="sr-only" htmlFor={`player-${index}`}>Player {index + 1} name</label><input id={`player-${index}`} maxLength={20} value={name} onChange={(event) => updateName(index, event.target.value)} placeholder={`Player ${index + 1}`} /><span className="seat-number">SEAT {String(index + 1).padStart(2, '0')}</span>{names.length > 2 && <button className="remove-player" type="button" aria-label={`Remove ${name || `player ${index + 1}`}`} onClick={() => setNames((current) => current.filter((_, i) => i !== index))}><X size={15} /></button>}</div>)}</div>
        <button className="add-player-button" type="button" onClick={() => names.length < 8 && setNames((current) => [...current, `Player ${current.length + 1}`])} disabled={names.length >= 8}><Plus size={15} /> ADD PLAYER <span>{8 - names.length} SEATS LEFT</span></button>
        {error && <p className="setup-error" role="alert">{error}</p>}
        <button className="start-game-button" type="button" onClick={() => { const cleanNames = names.map((name) => name.trim()); if (cleanNames.some((name) => !name)) { setError('Add a name for every seat before starting.'); return } if (new Set(cleanNames.map((name) => name.toLowerCase())).size !== cleanNames.length) { setError('Each player needs a unique name.'); return } onStart(cleanNames) }}>DEAL THE CARDS <ArrowRight size={17} /></button>
        <div className="setup-footnote"><span><Shield size={13} /> Cards stay private between turns</span><span>2–8 PLAYERS</span></div>
      </div>
      <div className="how-to-play"><div className="how-icon"><span>7</span><small>♦</small></div><p><strong>Quick rule</strong><br />Match the open card&apos;s rank to play without drawing. All cards of the round&apos;s wild rank score zero.</p><button type="button" aria-expanded={showRules} onClick={() => setShowRules((current) => !current)}>RULES <CircleHelp size={14} /></button></div>{showRules && <p className="setup-rules-note" role="note">On your turn, choose one card or any number of cards of the same rank. Click the open pile to play a matching rank without drawing. Otherwise, discard and draw from the open pile or closed deck. Jacks, Queens, and Kings score 10 points each; Aces score 1. The wild rank and Jokers score zero. Keep your hand at five points or less to call Least Count.</p>}
      {onMultiplayer && <button type="button" className="local-mode-link" onClick={onMultiplayer}>Switch to multiplayer</button>}
    </section>
  </main>
}

function PlayerToken({ player, active, count }: { player: Player; active: boolean; count: number }) {
  const tone = player.id.split('-')[1] ?? '0'
  return <div data-player-id={player.id} className={`opponent-chip ${active ? 'active-opponent' : ''} ${player.left ? 'left-opponent' : ''}`}><span className={`avatar tone-${Number(tone) % 4}`}>{player.name.charAt(0).toUpperCase()}</span><span className="opponent-info"><b>{player.name}</b><small>{player.left ? 'LEFT' : player.eliminated ? 'OUT' : `${count} CARDS · ${player.total} PTS`}</small></span>{!player.eliminated && <span className="opponent-card-backs" aria-label={`${count} hidden cards`}>{Array.from({ length: Math.min(count, 3) }, (_, index) => <span key={index} className="playing-card card-back"><span className="back-pattern" /></span>)}</span>}{player.left && <span className="left-badge">LEFT</span>}{active && <span className="active-marker">UP</span>}</div>
}

function TurnHandoff({ player, onReady, first }: { player: Player; onReady: () => void; first: boolean }) {
  return <main className="handoff-screen"><div className="handoff-card"><div className="handoff-emblem"><Shield size={25} /></div><span className="eyebrow">{first ? 'ROUND STARTING' : 'PASS THE DEVICE'}</span><h1>{first ? `${player.name}, you lead.` : `Hand it to ${player.name}.`}</h1><p>Keep the cards hidden from the other players. When everyone else has looked away, {first ? 'start your turn' : 'reveal your hand'}.</p><div className="handoff-privacy"><span className="privacy-dot" /> PRIVATE HAND · {player.name.toUpperCase()}</div><button className="start-game-button" type="button" onClick={onReady}>{first ? 'START YOUR TURN' : 'I’M READY'} <ArrowRight size={17} /></button></div><div className="handoff-brand">LEAST COUNT <span>·</span> LOCAL PASS-AND-PLAY</div></main>
}

function RoundSummary({ game, onNext, onExit, exitLabel = 'EXIT TO LOBBY' }: { game: Game; onNext: () => void; onExit: () => void; exitLabel?: string }) {
  const winner = game.players.filter((player) => !player.eliminated).sort((a, b) => a.total - b.total)[0]
  const finished = !winner || game.players.filter((player) => !player.eliminated).length <= 1
  return <main className="summary-screen"><div className={`summary-card ${finished || game.roundResult?.successful ? 'summary-success' : 'summary-penalty'}`}><span className="eyebrow">{finished ? 'GAME OVER' : `ROUND ${game.round} COMPLETE`}</span><h1>{finished ? `${winner?.name ?? 'No one'} wins.` : 'Cards on the table.'}</h1><p className="summary-subtitle">{finished ? 'The last player standing takes the table.' : `${game.players.find((player) => player.id === game.roundResult?.declarer)?.name} called Least Count ${game.roundResult?.successful ? 'and got it right.' : 'but missed.'}`}</p><div className="result-table"><div className="result-head"><span>PLAYER</span><span>REVEALED CARDS</span><span>HAND PTS</span><span>ROUND PTS</span><span>TOTAL PTS</span></div>{game.players.map((player) => { const score = game.roundResult?.scores.find((item) => item.playerId === player.id); const revealedHand = game.hands[player.id] ?? []; const roundWinner = game.roundResult?.successful && game.roundResult.declarer === player.id; const finalWinner = finished && winner?.id === player.id; const penalized = Boolean(score && game.roundResult?.declarer === player.id && !game.roundResult.successful && score.roundPoints > 0); return <div className={`result-row ${player.eliminated ? 'eliminated-row' : ''} ${penalized ? 'round-penalty' : ''} ${roundWinner ? 'round-winner' : ''} ${finalWinner ? 'game-winner' : ''}`} key={player.id}><span data-label="PLAYER">{player.name}{player.left ? <small> LEFT</small> : player.eliminated && <small> ELIMINATED</small>}</span><span className="revealed-cards" data-label="CARDS">{revealedHand.map((card) => `${card.rank === 'JOKER' ? 'Joker' : card.rank}${card.suit}`).join(' · ') || 'Empty hand'}</span><span data-label="HAND PTS">{score?.handScore ?? '—'}</span><span data-label="ROUND PTS">{score?.roundPoints ?? '—'}</span><b data-label="TOTAL PTS">{player.total}</b>{(penalized || roundWinner) && <small className="round-result-badge">{finalWinner ? 'GAME WINNER' : roundWinner ? 'ROUND WINNER' : `PENALTY +${score?.roundPoints}`}</small>}</div> })}</div><p className="score-key" role="note"><span>J · Q · K <strong>10 each</strong></span><span>ACE <strong>1</strong></span><span>WILD / JOKER <strong>0</strong></span></p><p className="score-table-note">Hand points · this round&apos;s points · running total</p><div className="summary-actions"><button className="secondary-action" type="button" onClick={onExit}><ArrowLeft size={15} /> {exitLabel}</button><button className="start-game-button" type="button" onClick={onNext} disabled={finished}>NEXT ROUND <ArrowRight size={16} /></button></div></div></main>
}

function GameTable({ game, onGameChange, onEndRound, onEndGame, onExit, roomCode, error, viewerId, isHost, cardOrder = [], onCardOrderChange }: { game: Game; onGameChange: (game: Game, handoff: boolean) => void; onEndRound: (game: Game) => void; onEndGame?: () => void; onExit: () => void; roomCode?: string; error?: string; viewerId?: string | null; isHost?: boolean; cardOrder?: string[]; onCardOrderChange?: (order: string[]) => void }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [arrangingHand, setArrangingHand] = useState(false)
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null)
  const [dragTargetIndex, setDragTargetIndex] = useState<number | null>(null)
  const [dragOffset, setDragOffset] = useState(0)
  const dragStateRef = useRef<{ cardId: string; startIndex: number; startX: number; targetIndex: number; pointerId: number } | null>(null)
  const [notice, setNotice] = useState('Choose one card, or several cards of the same rank.')
  const [showConfirm, setShowConfirm] = useState(false)
  const [showEndConfirm, setShowEndConfirm] = useState(false)
  const [showTurnAlert, setShowTurnAlert] = useState(false)
  const tableRef = useRef<HTMLDivElement>(null)
  const lastDrawId = useRef(game.lastDraw?.id)
  const [drawAnimation, setDrawAnimation] = useState<{ id: string; source: 'open' | 'closed'; card?: Card; playerName: string; left: number; top: number; x: number; y: number } | null>(null)
  const turnPlayer = game.players.find((item) => item.id === game.currentPlayerId)!
  const player = game.players.find((item) => item.id === (viewerId ?? game.currentPlayerId)) ?? turnPlayer
  const isYourTurn = player.id === game.currentPlayerId
  const hand = game.hands[player.id] ?? []
  const handIds = hand.map((card) => card.id)
  const cardOrderRef = useRef<string[]>([])
  cardOrderRef.current = [...cardOrder.filter((id) => handIds.includes(id)), ...handIds.filter((id) => !cardOrder.includes(id))]
  const orderedHand = useMemo(() => {
    const cardsById = new Map(hand.map((card) => [card.id, card]))
    const ordered = cardOrder.flatMap((id) => {
      const card = cardsById.get(id)
      return card ? [card] : []
    })
    const orderedIds = new Set(ordered.map((card) => card.id))
    return [...ordered, ...hand.filter((card) => !orderedIds.has(card.id))]
  }, [hand, cardOrder])
  const selected = hand.filter((card) => selectedIds.includes(card.id))
  const score = handScore(hand, game.jokerRank)
  const openCard = game.discardPile.at(-1)
  const visibleOpponents = game.players.filter((item) => item.id !== player.id)
  const selectedRank = selected[0]?.rank

  useEffect(() => {
    if (!isYourTurn) {
      setShowTurnAlert(false)
      return
    }

    setShowTurnAlert(true)
    const timeoutId = window.setTimeout(() => setShowTurnAlert(false), 1500)
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([140, 70, 140])
    }

    return () => window.clearTimeout(timeoutId)
  }, [game.currentPlayerId, isYourTurn, player.id])

  useEffect(() => {
    const draw = game.lastDraw
    if (!roomCode || !draw || draw.id === lastDrawId.current) return
    lastDrawId.current = draw.id
    if (draw.playerId === viewerId) { setDrawAnimation(null); return }

    const table = tableRef.current
    const pile = table?.querySelector<HTMLElement>(draw.source === 'open' ? '.discard-card' : '.deck-top')
    const seat = Array.from(table?.querySelectorAll<HTMLElement>('[data-player-id]') ?? []).find((item) => item.dataset.playerId === draw.playerId)
    const opponent = game.players.find((item) => item.id === draw.playerId)
    if (!table || !pile || !seat || !opponent) return

    const tableRect = table.getBoundingClientRect()
    const pileRect = pile.getBoundingClientRect()
    const seatRect = seat.getBoundingClientRect()
    const left = pileRect.left - tableRect.left + pileRect.width / 2 - 32
    const top = pileRect.top - tableRect.top + pileRect.height / 2 - 44
    setDrawAnimation({ ...draw, playerName: opponent.name, left, top, x: seatRect.left + seatRect.width / 2 - (pileRect.left + pileRect.width / 2), y: seatRect.top + seatRect.height / 2 - (pileRect.top + pileRect.height / 2) })
    const timeoutId = window.setTimeout(() => setDrawAnimation(null), 2200)
    return () => window.clearTimeout(timeoutId)
  }, [game.lastDraw?.id, roomCode, viewerId])

  const handGroups = useMemo(() => {
    const map = new Map<string, number>()
    hand.forEach((card) => map.set(card.rank, (map.get(card.rank) ?? 0) + 1))
    return map
  }, [hand])

  function moveCard(cardId: string, targetId: string) {
    const order = [...cardOrderRef.current]
    const from = order.indexOf(cardId)
    const to = order.indexOf(targetId)
    if (from < 0 || to < 0 || from === to) return
    order.splice(from, 1)
    order.splice(to, 0, cardId)
    cardOrderRef.current = order
    onCardOrderChange?.(order)
  }

  function startCardDrag(event: React.PointerEvent<HTMLButtonElement>, cardId: string) {
    if (!arrangingHand || !event.isPrimary || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const startIndex = cardOrderRef.current.indexOf(cardId)
    dragStateRef.current = { cardId, startIndex, startX: event.clientX, targetIndex: startIndex, pointerId: event.pointerId }
    setDraggedCardId(cardId)
    setDragTargetIndex(startIndex)
    setDragOffset(0)
  }

  function dragCard(event: React.PointerEvent<HTMLButtonElement>) {
    const drag = dragStateRef.current
    if (!arrangingHand || !drag || drag.pointerId !== event.pointerId || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    const handElement = event.currentTarget.closest<HTMLElement>('.hand-fan')
    if (!handElement) return
    const step = Number.parseFloat(getComputedStyle(handElement).getPropertyValue('--hand-card-step')) || 80
    const lastIndex = cardOrderRef.current.length - 1
    const offset = Math.max(-drag.startIndex * step, Math.min((lastIndex - drag.startIndex) * step, event.clientX - drag.startX))
    const targetIndex = Math.max(0, Math.min(lastIndex, drag.startIndex + Math.round(offset / step)))
    drag.targetIndex = targetIndex
    setDragTargetIndex(targetIndex)
    setDragOffset(offset)
  }

  function finishCardDrag(commit: boolean) {
    const drag = dragStateRef.current
    if (!drag) return
    if (commit) {
      const order = [...cardOrderRef.current]
      const currentIndex = order.indexOf(drag.cardId)
      if (currentIndex >= 0 && currentIndex !== drag.targetIndex) {
        order.splice(currentIndex, 1)
        order.splice(drag.targetIndex, 0, drag.cardId)
        cardOrderRef.current = order
        onCardOrderChange?.(order)
      }
    }
    dragStateRef.current = null
    setDraggedCardId(null)
    setDragTargetIndex(null)
    setDragOffset(0)
    setSelectedIds([])
    window.getSelection()?.removeAllRanges()
  }

  function visualCardIndex(cardId: string, index: number) {
    if (dragTargetIndex === null || !draggedCardId) return index
    const startIndex = orderedHand.findIndex((card) => card.id === draggedCardId)
    if (cardId === draggedCardId) return startIndex
    if (startIndex < dragTargetIndex && index > startIndex && index <= dragTargetIndex) return index - 1
    if (startIndex > dragTargetIndex && index >= dragTargetIndex && index < startIndex) return index + 1
    return index
  }

  function toggleCard(card: Card) {
    if (arrangingHand || !isYourTurn || game.awaitingDraw) return
    if (selectedIds.includes(card.id)) {
      setSelectedIds((current) => current.filter((id) => id !== card.id))
      setNotice(`${card.rank} deselected.`)
      return
    }
    if (selectedIds.some((id) => hand.find((item) => item.id === id)?.rank !== card.rank)) {
      setNotice('Play cards of one rank together. Deselect the other rank first.')
      return
    }
    setSelectedIds((current) => [...current, card.id])
    setNotice(handGroups.get(card.rank)! > 1 ? `You have ${handGroups.get(card.rank)} ${card.rank}s. Select matching cards together if you wish.` : `${card.rank} selected. Choose the open pile or closed deck.`)
  }

  function choosePile(source: 'open' | 'closed') {
    if (!isYourTurn) return
    if (!selected.length) { setNotice('Select at least one card from your hand first.'); return }
    if (source === 'closed' && openCard?.rank === selected[0].rank) { setNotice('That rank matches the open card. Click the open pile to play it without drawing.'); return }
    let updated = discardCards(game, player.id, selectedIds)
    if (updated === game) { setNotice('That play is not available. Select a valid set of matching cards.'); return }
    const matched = !updated.awaitingDraw
    if (updated.awaitingDraw) {
      const handSizeBeforeDraw = updated.hands[player.id].length
      updated = source === 'open' ? drawFromOpen(updated, player.id) : drawFromClosed(updated, player.id)
      if (roomCode && updated.hands[player.id].length > handSizeBeforeDraw) {
        updated = { ...updated, lastDraw: { id: crypto.randomUUID(), playerId: player.id, source, ...(source === 'open' && openCard ? { card: openCard } : {}) } }
      }
    }
    setSelectedIds([])
    setNotice(matched ? `${selected.length} matching ${selected[0].rank}${selected.length === 1 ? '' : 's'} played. No draw needed.` : source === 'open' ? `You took the previous open card (${openCard?.rank}${openCard?.suit}) into your hand.` : 'You discarded and drew the top card from the closed deck.')
    onGameChange(updated, !updated.awaitingDraw)
  }

  function declareLeastCount() {
    if (roomCode) {
      if (score > 5) { setNotice('Your hand must total 5 points or less before calling Least Count.'); setShowConfirm(false); return }
      setShowConfirm(false)
      onEndRound(game)
      return
    }
    const updated = scoreRound(game, player.id)
    if (!updated.roundResult) { setNotice('Your hand must total 5 points or less before calling Least Count.'); setShowConfirm(false); return }
    setShowConfirm(false)
    onEndRound(updated)
  }

  return <main className="game-shell">
    <header className="topbar"><a className="brand" href="#home" aria-label="Least Count home"><span className="brand-mark">L<span>♠</span></span><span>LEAST COUNT<small>{roomCode ? 'ONLINE TABLE' : 'LOCAL PASS-AND-PLAY'}</small></span></a><div className="room-meta"><span className="live-dot" /> {game.players.length} PLAYERS <b>·</b> <span>ROUND {String(game.round).padStart(2, '0')}</span><span className="room-code">{roomCode ? `ROOM ${roomCode}` : `TABLE ${String(game.startingPlayerIndex + 1).padStart(2, '0')}`}</span></div><button className="exit-game" type="button" onClick={onExit}><ArrowLeft size={14} /> LOBBY</button></header>
    {showTurnAlert && <div className="turn-alert-toast" role="status" aria-live="assertive" aria-atomic="true"><span className="turn-alert-icon"><BellRing size={19} aria-hidden="true" /></span><span className="turn-alert-copy"><strong>YOUR TURN</strong><span>{player.name}, you&apos;re up.</span></span></div>}
    <div className="game-layout"><section className="table-column" aria-label="Game table"><div className="round-strip"><span className="round-pill">ROUND {String(game.round).padStart(2, '0')}</span><span className="round-note">First to 101 is out <span>·</span> Last player standing wins</span><span className={`active-turn-label ${isYourTurn ? 'is-your-turn' : ''}`}><span className="pulse-dot" /> {isYourTurn ? 'YOUR TURN' : `${turnPlayer.name.toUpperCase()}’S TURN`}</span></div>
      <div className="felt-table" ref={tableRef}><div className="table-inner-line" />
        {drawAnimation && <><div key={drawAnimation.id} className="draw-flight" aria-hidden="true" style={{ left: drawAnimation.left, top: drawAnimation.top, '--draw-x': `${drawAnimation.x}px`, '--draw-y': `${drawAnimation.y}px` } as React.CSSProperties}>{drawAnimation.source === 'open' && drawAnimation.card ? <PlayingCard card={drawAnimation.card} /> : <span className="playing-card card-back"><span className="back-pattern" /></span>}</div><div className="draw-notice" role="status" aria-live="polite">{drawAnimation.playerName} took {drawAnimation.source === 'open' && drawAnimation.card ? `${drawAnimation.card.rank === 'JOKER' ? 'Joker' : drawAnimation.card.rank} ${drawAnimation.card.suit} from the open pile` : 'a card from the closed deck'}</div></>}
        <div className={`opponent-roster opponent-count-${visibleOpponents.length}`}>{visibleOpponents.map((other, index) => <PlayerToken key={other.id} player={other} active={other.id === game.currentPlayerId} count={game.hands[other.id]?.length ?? 0} />)}</div>
        <div className="table-center"><div className="table-caption" role={error ? 'alert' : 'status'}><span className="pulse-dot" /> {error || (isYourTurn ? notice : `${turnPlayer.name} is playing. Your hand is shown only to you.`)}</div><div className="play-area">
          <button type="button" className={`deck-stack pile-button ${selected.length ? 'pile-ready' : ''}`} aria-label={`Closed deck, ${game.drawPile.length} cards`} onClick={() => choosePile('closed')}><span className="deck-card deck-under" /><span className="deck-card deck-middle" /><span className="playing-card card-back deck-top"><span className="back-pattern" /></span><span className="pile-label">CLOSED DECK <b>{game.drawPile.length}</b></span></button>
          <button type="button" className={`discard-slot pile-button ${selected.length ? 'pile-ready' : ''}`} aria-label={`Open discard pile, ${game.discardPile.length} cards`} onClick={() => choosePile('open')}><PlayingCard card={openCard} className="discard-card" /><span className="pile-label">OPEN PILE <b>{game.discardPile.length}</b></span></button>
        </div><div className="joker-indicator"><span className="joker-label">WILD RANK</span><span className="joker-card">{game.jokerRank === 'JOKER' ? '★' : game.jokerRank}<span>♦</span></span><span className="joker-copy">All {game.jokerRank === 'JOKER' ? 'printed jokers' : `${game.jokerRank}s`} are <b>zero</b></span></div></div>
        <div className={`current-seat ${isYourTurn ? 'is-your-turn' : ''}`}><div className="your-tag"><span className="your-live" /> {player.name.toUpperCase()} · {score} POINTS</div><div className="player-heading"><span className="avatar tone-0">{player.name.charAt(0).toUpperCase()}</span><span className="player-name">{player.name} <small>PLAYING</small></span><span className="score-badge">{player.total} total</span></div><div className="hand-tools"><button type="button" className={`hand-arrange-toggle ${arrangingHand ? 'is-active' : ''}`} aria-pressed={arrangingHand} onClick={() => { dragStateRef.current = null; setArrangingHand((current) => !current); setDraggedCardId(null); setDragTargetIndex(null); setDragOffset(0); setSelectedIds([]) }}>{arrangingHand ? 'DONE ARRANGING' : 'ARRANGE HAND'}</button>{arrangingHand && <span>Drag to reorder · ← / →</span>}</div><div className={`hand-fan ${arrangingHand ? 'is-arranging' : ''}`} aria-label={`${player.name}'s hand, ${hand.length} cards`} aria-roledescription="card hand">{orderedHand.map((card, index) => { const arrangedIndex = visualCardIndex(card.id, index); return <PlayingCard key={card.id} card={card} index={arrangingHand ? arrangedIndex : index - (orderedHand.length - 1) / 2 + 3} dragOffset={draggedCardId === card.id ? dragOffset : 0} selected={selectedIds.includes(card.id)} draggable={arrangingHand} className={draggedCardId === card.id ? 'is-dragging' : ''} onClick={() => toggleCard(card)} onPointerDown={(event) => startCardDrag(event, card.id)} onPointerMove={dragCard} onPointerUp={() => finishCardDrag(true)} onPointerCancel={() => finishCardDrag(false)} onKeyDown={(event) => { if (!arrangingHand || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return; event.preventDefault(); const currentIndex = orderedHand.findIndex((item) => item.id === card.id); const target = orderedHand[currentIndex + (event.key === 'ArrowLeft' ? -1 : 1)]; if (target) moveCard(card.id, target.id); setSelectedIds([]) }} /> })}</div></div>
      </div>
      <div className="action-row"><div className="turn-timer"><span className="timer-icon">◷</span><span>YOUR HAND <b>{score} PTS</b>{selected.length > 0 && <em> · {selected.length} SELECTED{selectedRank ? ` · ${selectedRank}` : ''}</em>}</span></div><div className="action-buttons"><button className="least-button" type="button" onClick={() => setShowConfirm(true)} disabled={!isYourTurn || score > 5 || game.awaitingDraw}><Crown size={16} /> LEAST COUNT <span className="score-chip">≤ 5</span></button></div></div>
    </section><aside className="score-panel"><div className="panel-heading"><div><span className="eyebrow">LIVE TABLE</span><h1>Scoreboard</h1></div><span className="players-total">{visibleOpponents.length + 1} SEATS</span></div><div className="players-head"><span>PLAYER</span><span>CARDS</span><span>TOTAL</span></div><div className="score-list">{game.players.map((item) => <div className={`score-row ${item.id === player.id ? 'is-you' : ''} ${item.eliminated ? 'eliminated-row' : ''} ${item.left ? 'left-score-row' : ''}`} key={item.id}><span className={`avatar tone-${Number(item.id.split('-')[1] ?? 0) % 4}`}>{item.name.charAt(0).toUpperCase()}</span><span className="score-name">{item.name}{item.left ? <small className="left-badge">LEFT</small> : item.id === game.currentPlayerId && <small>UP NOW</small>}</span><span className="round-score">{item.left ? 'LEFT' : game.hands[item.id]?.length ?? 'OUT'}</span><strong>{item.total}</strong></div>)}</div><div className="activity"><div className="activity-title">TURN ORDER <span>ROUND {game.round}</span></div>{game.players.filter((item) => !item.eliminated || item.left).map((item, index) => <p key={item.id}><i className={`activity-dot ${item.id === game.currentPlayerId ? 'green' : index === 0 && !item.left ? 'gold' : 'gray'}`} /> <b>{item.name}</b>{item.left ? <span className="left-turn-label">LEFT</span> : item.id === player.id ? ' is playing now' : ` · ${game.hands[item.id]?.length ?? 0} cards`}</p>)}</div><div className="table-footer"><span>{game.drawPile.length} CARDS LEFT IN DECK</span><span>·</span><button type="button" onClick={roomCode && isHost && onEndGame ? () => setShowEndConfirm(true) : onExit}>{roomCode && !isHost ? 'LEAVE GAME' : 'END GAME'} <span>↗</span></button></div></aside></div>
    {showConfirm && <div className="modal-backdrop" role="presentation"><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="least-title"><button className="dialog-close" type="button" onClick={() => setShowConfirm(false)} aria-label="Close"><X size={17} /></button><span className="eyebrow">CALL YOUR HAND</span><h2 id="least-title">Declare Least Count?</h2><p>Your hand is worth <strong>{score} points</strong>. Everyone&apos;s cards will be revealed and scored.</p><div className="dialog-actions"><button className="secondary-action" type="button" onClick={() => setShowConfirm(false)}>KEEP PLAYING</button><button className="start-game-button" type="button" onClick={declareLeastCount}>CONFIRM <Check size={15} /></button></div></section></div>}
    {showEndConfirm && <div className="modal-backdrop" role="presentation"><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="end-game-title"><button className="dialog-close" type="button" onClick={() => setShowEndConfirm(false)} aria-label="Close end game confirmation"><X size={17} /></button><span className="eyebrow">HOST ACTION</span><h2 id="end-game-title">End game for everyone?</h2><p>Every player will leave the active game, and no one will be able to continue this room.</p><div className="dialog-actions"><button className="secondary-action" type="button" onClick={() => setShowEndConfirm(false)}>KEEP PLAYING</button><button className="start-game-button" type="button" onClick={() => { setShowEndConfirm(false); onEndGame?.() }}>END GAME</button></div></section></div>}
  </main>
}

function LocalLeastCountGame({ onMultiplayer }: { onMultiplayer?: () => void }) {
  const [screen, setScreen] = useState<Screen>('setup')
  const [game, setGame] = useState<Game | null>(null)
  const [handOrders, setHandOrders] = useState<Record<string, string[]>>({})
  const [firstHandoff, setFirstHandoff] = useState(true)
  const activePlayer = game?.players.find((player) => player.id === game.currentPlayerId)

  function start(names: string[]) {
    setGame(beginGame(names))
    setFirstHandoff(true)
    setScreen('handoff')
  }
  function updateGame(next: Game, handoff: boolean) {
    setGame(next)
    setFirstHandoff(false)
    setScreen(handoff ? 'handoff' : 'table')
  }
  function closeRound(next: Game) { setGame(next); setScreen('round') }
  function beginNextRound() {
    if (!game) return
    const next = nextRound(game)
    if (!next) { setScreen('winner'); return }
    setGame(next)
    setFirstHandoff(true)
    setScreen('handoff')
  }
  function returnToSetup() { setGame(null); setScreen('setup'); setFirstHandoff(true) }

  if (screen === 'setup' || !game) return <PlayerSetup onStart={start} onMultiplayer={onMultiplayer} />
  if ((screen === 'handoff' || screen === 'winner') && activePlayer && !game.roundResult) return <TurnHandoff player={activePlayer} first={firstHandoff} onReady={() => { setFirstHandoff(false); setScreen('table') }} />
  if (screen === 'round' || screen === 'winner' || game.roundResult) return <RoundSummary game={game} onNext={beginNextRound} onExit={returnToSetup} />
  if (screen === 'handoff' && activePlayer) return <TurnHandoff player={activePlayer} first={firstHandoff} onReady={() => { setFirstHandoff(false); setScreen('table') }} />
  return <GameTable game={game} cardOrder={handOrders[game.currentPlayerId] ?? []} onCardOrderChange={(order) => setHandOrders((current) => ({ ...current, [game.currentPlayerId]: order }))} onGameChange={updateGame} onEndRound={closeRound} onExit={returnToSetup} />
}

type RoomPlayer = { id: string; name: string; isHost: boolean }
type OnlineRoom = { roomCode: string; status: 'lobby' | 'playing' | 'ended'; players: RoomPlayer[]; revision: number; game: Game | null; viewerId: string | null; isHost: boolean }

function createPlayerCredentials() {
  const token = crypto.randomUUID()
  return { playerToken: token, playerId: `player-${crypto.randomUUID()}` }
}

function getRoomErrorMessage(reason: unknown, fallback: string) {
  if (!(reason instanceof Error)) return fallback
  return reason.message.match(/Uncaught Error:\s*(.*?)(?:\s+at handler|$)/)?.[1]?.trim() || reason.message
}

function OnlineSetup({
  initialRoomCode,
  initialName,
  onNameChange,
  onCreate,
  onJoin,
  onLocal,
  players,
  joiningStarted,
  codeEntryRequired,
  error,
}: {
  initialRoomCode: string
  initialName: string
  onNameChange: (name: string) => void
  onCreate: (name: string) => Promise<void>
  onJoin: (name: string, code: string) => Promise<void>
  onLocal: () => void
  players?: RoomPlayer[]
  joiningStarted?: boolean
  codeEntryRequired?: boolean
  error: string
}) {
  const [code, setCode] = useState(initialRoomCode)
  const [codeEntry, setCodeEntry] = useState(Boolean(codeEntryRequired))
  const [editingName, setEditingName] = useState(false)
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState('')
  async function submit(action: 'create' | 'join') {
    if (busy) return
    if (!initialName.trim()) { setLocalError('Enter your name first.'); return }
    if (action === 'join' && codeEntry && !code.trim()) { setLocalError('Enter a room code to continue.'); return }
    setLocalError('')
    setBusy(true)
    try {
      if (action === 'create') await onCreate(initialName.trim())
      else await onJoin(initialName.trim(), codeEntry ? code : initialRoomCode)
    } finally {
      setBusy(false)
    }
  }
  function continueToCode() {
    if (!initialName.trim()) { setLocalError('Enter your name first.'); return }
    setLocalError('')
    setCodeEntry(true)
  }
  const needsName = !codeEntry || editingName || joiningStarted || !initialName.trim()
  return <main className="setup-screen">
    <header className="setup-header"><a className="brand" href="#home"><span className="brand-mark">L<span>♠</span></span><span>LEAST COUNT<small>THE CARD TABLE</small></span></a><span className="setup-local"><span className="live-dot" /> ONLINE ROOMS</span></header>
    <section className="setup-content online-setup-content">
      <div className="setup-kicker"><span className="live-dot" /> PLAY TOGETHER · SHARE A ROOM LINK</div>
      <h1>Same table.<br /><em>Different places.</em></h1>
      <p className="setup-description">Create a private room or join one with your friend&apos;s code.</p>
      <div className="setup-card online-card">
        <span className="eyebrow">{joiningStarted ? 'JOIN YOUR FRIEND' : initialRoomCode ? 'ROOM INVITATION' : codeEntry ? 'JOIN AN EXISTING TABLE' : 'START A MULTIPLAYER TABLE'}</span>
        <h2>{joiningStarted ? 'You’re almost at the table.' : codeEntry ? 'Enter your room code.' : initialRoomCode ? `Room ${initialRoomCode}` : 'What should we call you?'}</h2>
        {needsName ? <><label className="online-field-label" htmlFor="online-name">YOUR NAME</label><input className="online-field" id="online-name" maxLength={20} value={initialName} onChange={(event) => onNameChange(event.target.value)} placeholder="Enter your name" autoComplete="nickname" /></> : <div className="joining-name"><span className="setup-avatar tone-0">{initialName.trim().charAt(0).toUpperCase() || '?'}</span><span className="joining-name-copy"><small>PLAYER NAME</small><strong>{initialName || 'Your name'}</strong></span><button className="edit-name-button" type="button" onClick={() => { setEditingName(true); setLocalError('') }}>Change</button></div>}
        {joiningStarted && <div className="room-player-preview" aria-live="polite">{players?.map((player) => <span key={player.id}>{player.name}{player.isHost ? ' · HOST' : ''}</span>)}</div>}
        {codeEntry && <><label className="online-field-label" htmlFor="room-code">ROOM CODE</label><input className="online-field room-id-field" id="room-code" maxLength={8} value={code} onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} autoCapitalize="characters" autoComplete="off" placeholder="Enter room code" /></>}
        {(error || localError) && <p className="setup-error" role="alert">{localError || error}</p>}
        {!joiningStarted && !initialRoomCode && !codeEntry && <div className="room-action-row"><button className="start-game-button online-primary-button" type="button" disabled={busy} onClick={() => void submit('create')}>CREATE ROOM <ArrowRight size={17} /></button><button className="secondary-action code-join-button" type="button" disabled={busy} onClick={continueToCode}>JOIN WITH CODE <ArrowRight size={15} /></button></div>}
        {(initialRoomCode || joiningStarted || codeEntry) && <button className="start-game-button online-primary-button" type="button" disabled={busy || Boolean(joiningStarted && players?.length === 8)} onClick={() => void submit('join')}>{busy ? 'JOINING…' : codeEntry ? 'JOIN WITH CODE' : 'JOIN ROOM'} <ArrowRight size={17} /></button>}
        {!joiningStarted && !initialRoomCode && !codeEntry && <div className="setup-footnote"><span><Shield size={13} /> No account needed</span><span>2–8 PLAYERS</span></div>}
      </div>
      {codeEntry && !initialRoomCode && <button type="button" className="local-mode-link" onClick={() => { setCodeEntry(false); setLocalError('') }}>Back to name</button>}
      {!codeEntry && <button type="button" className="local-mode-link" onClick={onLocal}>Or play on one device with pass-and-play</button>}
    </section>
  </main>
}

function RoomLobby({ room, inviteLink, onStart, onLeave, onCopy, error }: { room: OnlineRoom; inviteLink: string; onStart: () => void; onLeave: () => void; onCopy: () => void; error: string }) {
  return <main className="setup-screen"><header className="setup-header"><a className="brand" href="#home"><span className="brand-mark">L<span>♠</span></span><span>LEAST COUNT<small>ONLINE LOBBY</small></span></a><span className="setup-local"><span className="live-dot" /> ROOM OPEN</span></header>
    <section className="setup-content online-setup-content"><div className="setup-kicker"><span className="live-dot" /> ROOM {room.roomCode} · {room.players.length} / 8 PLAYERS</div><h1>Invite your<br /><em>tablemates.</em></h1><p className="setup-description">Send this link to your friend. Their seat will appear here as soon as they join.</p>
      <div className="setup-card online-card"><div className="setup-card-heading"><div><span className="eyebrow">ROOM {room.roomCode}</span><h2>{room.players.length === 1 ? 'Waiting for players' : 'Ready to deal?'}</h2></div><span className="player-count"><Users size={14} /> {room.players.length} / 8</span></div>
        <div className="lobby-player-list">{room.players.map((player, index) => <div className="lobby-player" key={player.id}><span className={`setup-avatar tone-${index % 4}`}>{player.name.charAt(0).toUpperCase()}</span><span>{player.name}<small>{player.isHost ? 'HOST' : 'JOINED'}</small></span><span className="lobby-connected"><i /> CONNECTED</span></div>)}</div>
        {error && <p className="setup-error" role="alert">{error}</p>}
        <label className="online-field-label" htmlFor="invite-url">INVITE LINK</label><div className="invite-link-row"><input id="invite-url" className="online-field" readOnly value={inviteLink} onFocus={(event) => event.currentTarget.select()} /><button className="copy-invite-button" type="button" onClick={onCopy}><Clipboard size={15} /> COPY</button></div>
        {room.isHost && <button className="start-game-button online-primary-button" type="button" onClick={onStart} disabled={room.players.length < 2}>DEAL THE CARDS <ArrowRight size={17} /></button>}
        {!room.isHost && <p className="waiting-copy" aria-live="polite">Waiting for {room.players.find((player) => player.isHost)?.name ?? 'the host'} to start the game…</p>}
        <button className="local-mode-link lobby-leave" type="button" onClick={onLeave}>Leave room</button>
      </div>
    </section></main>
}

function MultiplayerGame({ initialRoomCode, onPlayLocal }: { initialRoomCode: string; onPlayLocal: () => void }) {
  const [roomCode, setRoomCode] = useState(initialRoomCode.trim().toUpperCase())
  const [playerToken, setPlayerToken] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [origin, setOrigin] = useState('')
  const [playerName, setPlayerName] = useState('')
  const [handOrders, setHandOrders] = useState<Record<string, string[]>>({})
  const room = useQuery(api.rooms.getRoom, roomCode ? { roomCode, playerToken: playerToken ?? undefined } : 'skip') as OnlineRoom | null | undefined
  const createRoom = useMutation(api.rooms.createRoom)
  const joinRoom = useMutation(api.rooms.joinRoom)
  const startGame = useMutation(api.rooms.startGame)
  const updateGame = useMutation(api.rooms.updateGame)
  const endRound = useMutation(api.rooms.endRound)
  const endGame = useMutation(api.rooms.endGame)
  const leaveGame = useMutation(api.rooms.leaveGame)

  useEffect(() => {
    setOrigin(window.location.origin)
    if (!initialRoomCode) return
    const token = window.sessionStorage.getItem(`least-count:${initialRoomCode.toUpperCase()}`)
    if (token) setPlayerToken(token)
  }, [initialRoomCode])

  function savePlayer(code: string, token: string) {
    window.sessionStorage.setItem(`least-count:${code}`, token)
    setPlayerToken(token)
    setRoomCode(code)
    window.history.replaceState(null, '', `/?room=${encodeURIComponent(code)}`)
  }

  async function handleCreate(name: string) {
    setError('')
    const credentials = createPlayerCredentials()
    try {
      const code = await createRoom({ ...credentials, name })
      savePlayer(code, credentials.playerToken)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not create the room. Try again.') }
  }

  async function handleJoin(name: string, code: string) {
    setError('')
    if (!code.trim()) { setError('Enter a room ID or open your friend’s invite link.'); return }
    const normalizedCode = code.trim().toUpperCase()
    const credentials = createPlayerCredentials()
    try {
      await joinRoom({ ...credentials, name, roomCode: normalizedCode })
      savePlayer(normalizedCode, credentials.playerToken)
    } catch (reason) { setError(getRoomErrorMessage(reason, 'Could not join the room. Try again.')) }
  }

  async function handleEndGame() {
    if (!room || !playerToken) return
    setError('')
    try { await endGame({ roomCode: room.roomCode, playerToken }) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not end the game for everyone.') }
  }

  async function handleStart() {
    if (!room || !room.isHost || room.players.length < 2) return
    setError('')
    const game = startRound(room.players.map((player) => ({ id: player.id, name: player.name, total: 0, eliminated: false, roundPoints: 0 })), 1, 0)
    try { await startGame({ roomCode: room.roomCode, playerToken: playerToken!, game }) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not start the game.') }
  }

  async function commitGame(game: Game) {
    if (!room || !playerToken) return
    try { await updateGame({ roomCode: room.roomCode, playerToken, expectedRevision: room.revision, game }) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'The game did not sync. Try that move again.') }
  }

  function leaveRoom() {
    if (roomCode) window.sessionStorage.removeItem(`least-count:${roomCode}`)
    setRoomCode('')
    setPlayerToken(null)
    setPlayerName('')
    setError('')
    window.history.replaceState(null, '', '/')
  }

  async function handlePlayerLeave() {
    if (room?.status === 'playing' && playerToken) {
      try {
        await leaveGame({ roomCode: room.roomCode, playerToken })
      } catch (reason) {
        setError(getRoomErrorMessage(reason, 'Could not leave the game. Try again.'))
        return
      }
    }
    leaveRoom()
  }

  const setupProps = { initialName: playerName, onNameChange: setPlayerName }
  if (!roomCode) return <OnlineSetup {...setupProps} initialRoomCode="" onCreate={handleCreate} onJoin={handleJoin} onLocal={onPlayLocal} error={error} />
  if (room === undefined) return <main className="handoff-screen"><div className="handoff-card"><span className="eyebrow">CONNECTING TO ROOM</span><h1>Finding your table…</h1><p>Syncing room and player seats.</p></div></main>
  if (!room) return <OnlineSetup {...setupProps} initialRoomCode={roomCode} onCreate={handleCreate} onJoin={handleJoin} onLocal={onPlayLocal} codeEntryRequired error={error || 'Room not found. Check the room code and try again.'} />
  if (room.status === 'ended') return <main className="handoff-screen"><div className="handoff-card" role="status" aria-live="polite"><span className="eyebrow">ROOM CLOSED</span><h1>The host ended this game.</h1><p>This table is closed for every player. Start a new room to play again.</p><button className="secondary-action" type="button" onClick={leaveRoom}><ArrowLeft size={15} /> RETURN TO HOME</button></div></main>
  if (!room.viewerId) {
    if (room.status === 'playing') return <main className="handoff-screen"><div className="handoff-card"><span className="eyebrow">GAME IN PROGRESS</span><h1>This table is already playing.</h1><p>New seats can only join before the host deals the cards.</p><button className="secondary-action" type="button" onClick={leaveRoom}><ArrowLeft size={15} /> BACK TO LOBBY</button></div></main>
    return <OnlineSetup {...setupProps} initialRoomCode={room.roomCode} onCreate={handleCreate} onJoin={handleJoin} onLocal={onPlayLocal} players={room.players} joiningStarted error={error} />
  }
  if (room.status === 'lobby' || !room.game) return <RoomLobby room={room} inviteLink={`${origin}/?room=${room.roomCode}`}  onStart={handleStart} onLeave={leaveRoom} onCopy={() => { void navigator.clipboard.writeText(`${window.location.origin}/?room=${room.roomCode}`).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1600) }) }} error={copied ? 'Invite link copied.' : error} />

  const game = room.game
  const activePlayer = game.players.find((player) => player.id === game.currentPlayerId)
  if (!activePlayer) return <main className="handoff-screen"><div className="handoff-card"><span className="eyebrow">ROOM ERROR</span><h1>Couldn’t load this game.</h1><button className="secondary-action" type="button" onClick={leaveRoom}>RETURN TO LOBBY</button></div></main>
  if (game.roundResult) return <RoundSummary game={game} onNext={() => {
    const next = nextRound(game)
    if (next) void commitGame(next)
  }} onExit={() => { if (room.isHost) void handleEndGame(); else void handlePlayerLeave() }} exitLabel={room.isHost ? 'END GAME FOR EVERYONE' : 'LEAVE GAME'} />
  return <GameTable game={game} viewerId={room.viewerId} roomCode={room.roomCode} isHost={room.isHost} cardOrder={handOrders[room.viewerId] ?? []} onCardOrderChange={(order) => setHandOrders((current) => ({ ...current, [room.viewerId!]: order }))} onGameChange={(next) => void commitGame(next)} onEndRound={() => { void endRound({ roomCode: room.roomCode, playerToken: playerToken!, expectedRevision: room.revision }).catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not score the round.')) }} onEndGame={() => void handleEndGame()} onExit={handlePlayerLeave} error={error} />
}

export function LeastCountGame({ initialRoomCode = '' }: { initialRoomCode?: string }) {
  const convexAvailable = useConvexAvailability()
  const [playLocal, setPlayLocal] = useState(false)
  if (!convexAvailable || playLocal) return <LocalLeastCountGame onMultiplayer={convexAvailable ? () => setPlayLocal(false) : undefined} />
  return <MultiplayerGame initialRoomCode={initialRoomCode} onPlayLocal={() => setPlayLocal(true)} />
}
