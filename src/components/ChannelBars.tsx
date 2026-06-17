interface Props {
  trackNames: string[]
  velocities: number[]
}

const COLORS = ['#FFA500', '#FFB733', '#FFCA66', '#FFD700', '#FFC04D', '#FFB84D', '#FF9500', '#FF8C00']

export function ChannelBars({ trackNames, velocities }: Props) {
  return (
    <div className="channel-bars">
      {trackNames.map((name, i) => (
        <div key={i} className="channel-row">
          <span className="channel-name">{name.slice(0, 8).toUpperCase()}</span>
          <div className="channel-track">
            <div
              className="channel-fill"
              style={{
                width: `${(velocities[i] ?? 0) * 100}%`,
                backgroundColor: COLORS[i % COLORS.length],
                transition: 'width 80ms ease-out',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
