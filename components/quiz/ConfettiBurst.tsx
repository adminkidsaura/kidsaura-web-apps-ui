const colors = ['#e88d68', '#f7c95c', '#70a36c', '#7aaec0', '#dd7993', '#f0a94f', '#4f9d83']

export default function ConfettiBurst({ overlay = false }: { overlay?: boolean }) {
  return (
    <div className={overlay ? 'kids-confetti-overlay' : 'kids-confetti'} aria-hidden="true">
      {Array.from({ length: 110 }, (_, piece) => (
        <span
          key={piece}
          className="kids-confetti-piece"
          style={{
            '--piece-left': `${(piece * 37) % 100}%`,
            '--piece-drift': `${((piece * 29) % 180) - 90}px`,
            '--piece-delay': `${(piece % 14) * 0.07}s`,
            '--piece-duration': `${2.1 + (piece % 6) * 0.2}s`,
            '--piece-color': colors[piece % colors.length],
            '--piece-size': `${7 + (piece % 5) * 2}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  )
}
